'use client';

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  FolderKanban,
  RefreshCw,
  ImagePlus,
  ExternalLink,
  Code2,
} from 'lucide-react';
import { toast } from 'sonner';

import { ArrowIcon } from '@/components/ui/Icons';
import AdminPageHeader from '@/features/admin/components/AdminPageHeader';
import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from '@/lib/image-upload';

import {
  createAdminProject,
  deleteAdminProject,
  getAdminProjects,
  setAdminProjectPublished,
  updateAdminProject,
  uploadImage,
} from '../api';

import type { Project, ProjectInput } from '../types';
import { formatPortfolioDate } from '@/lib/utils';

// shadcn components
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface ProjectFormState {
  title: string;
  description: string;
  technologies: string;
  github_url: string;
  project_url: string;
  images: [string, string, string, string];
  published: boolean;
}

const EMPTY_FORM: ProjectFormState = {
  title: '',
  description: '',
  technologies: '',
  github_url: '',
  project_url: '',
  images: ['', '', '', ''],
  published: false,
};

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const IMAGE_LABELS = [
  'Main Project Image (Image 1)',
  'Project Detail Image 1 (Image 2)',
  'Project Detail Image 2 (Image 3)',
  'Project Detail Image 3 (Image 4)',
] as const;

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function getProjectForm(project?: Project | null): ProjectFormState {
  if (!project) return { ...EMPTY_FORM };
  const images = project.images ?? [project.image ?? '', '', '', ''];

  return {
    title: project.title ?? '',
    description: project.description ?? '',
    technologies: project.tags?.join(', ') ?? '',
    github_url: project.code ?? '',
    project_url: project.demo ?? '',
    images: [images[0] ?? '', images[1] ?? '', images[2] ?? '', images[3] ?? ''],
    published: Boolean(project.published),
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

// --------------------------------------------------
// PROJECT FORM
// ADD + EDIT IN SAME DIALOG
// --------------------------------------------------

function ProjectFormDialog({
  open,
  project,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  project: Project | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<ProjectFormState>(() => getProjectForm(project));

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<[boolean, boolean, boolean, boolean]>([
    false,
    false,
    false,
    false,
  ]);

  const isEditing = Boolean(project);

  useEffect(() => {
    if (open) {
      setForm(getProjectForm(project));
    }
  }, [open, project]);

  const updateField = (name: keyof ProjectFormState, value: string | boolean) => {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const updateImage = (index: number, value: string) => {
    setForm((current) => {
      const images: [string, string, string, string] = [...current.images];
      images[index] = value;
      return { ...current, images };
    });
  };

  const setImageUploading = (index: number, value: boolean) => {
    setUploading((current) => {
      const next: [boolean, boolean, boolean, boolean] = [...current];
      next[index] = value;
      return next;
    });
  };

  const handleImageUpload = async (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file) return;

    if (!IMAGE_TYPES.has(file.type)) {
      toast.error('Invalid image format', {
        description: 'Please select JPG, PNG or WEBP.',
      });
      input.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('Image is too large', {
        description: `Maximum image size is ${MAX_IMAGE_MB} MB.`,
      });
      input.value = '';
      return;
    }

    setImageUploading(index, true);

    try {
      const result = await uploadImage(file);

      updateImage(index, result.url);

      toast.success(`Project Image ${index + 1} uploaded successfully.`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Image upload failed.'));
    } finally {
      setImageUploading(index, false);
      input.value = '';
    }
  };

  // SAVE PROJECT
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving || uploading.some(Boolean)) return;

    const title = form.title.trim();
    const description = form.description.trim();

    if (title.length < 2) {
      toast.error('Project title must contain at least 2 characters.');
      return;
    }

    if (description.length < 5) {
      toast.error('Project description must contain at least 5 characters.');
      return;
    }

    const images: [string, string, string, string] = [
      form.images[0].trim(),
      form.images[1].trim(),
      form.images[2].trim(),
      form.images[3].trim(),
    ];
    const payload: ProjectInput = {
      title,
      description,
      technologies: form.technologies
        .split(',')
        .map((technology) => technology.trim())
        .filter(Boolean),
      github_url: form.github_url.trim(),
      project_url: form.project_url.trim(),
      image: images[0],
      images,
      published: form.published,
    };

    setSaving(true);

    try {
      if (project) {
        await updateAdminProject(project.id, payload);
      } else {
        await createAdminProject(payload);
      }

      toast.success(
        project ? 'Project updated successfully.' : 'Project created successfully.',
      );

      onOpenChange(false);

      try {
        await onSaved();
      } catch {
        toast.error('Saved, but the project list could not refresh.');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not save project.'), {
        description: 'Please check your information and try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {isEditing ? 'Edit project' : 'Add new project'}
          </DialogTitle>

          <DialogDescription>
            {isEditing
              ? 'Update your project information.'
              : 'Add a new project to your portfolio.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* TITLE */}
          <div className="space-y-2">
            <label htmlFor="project-title" className="text-sm font-medium">
              Project title *
            </label>

            <Input
              id="project-title"
              required
              minLength={2}
              maxLength={200}
              placeholder="Enter project title"
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
            />
          </div>

          {/* DESCRIPTION */}
          <div className="space-y-2">
            <label htmlFor="project-description" className="text-sm font-medium">
              Description *
            </label>

            <Textarea
              id="project-description"
              required
              minLength={5}
              maxLength={10000}
              rows={5}
              placeholder="Write project description..."
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
            />
          </div>

          {/* TECHNOLOGIES */}
          <div className="space-y-2">
            <label htmlFor="project-technologies" className="text-sm font-medium">
              Technologies
            </label>

            <Input
              id="project-technologies"
              placeholder="React, Next.js, Node.js, MySQL"
              value={form.technologies}
              onChange={(event) => updateField('technologies', event.target.value)}
            />

            <p className="text-xs text-muted-foreground">
              Separate technologies using commas.
            </p>
          </div>

          <Separator />

          {/* PROJECT IMAGES */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Project images</h3>

            {form.images.map((image, index) => (
              <div className="space-y-3 rounded-lg border p-4" key={index}>
                <label
                  htmlFor={`project-image-${index + 1}`}
                  className="text-sm font-medium">
                  {IMAGE_LABELS[index]}
                </label>

                <div className="flex items-center gap-2">
                  <ImagePlus className="size-4 text-muted-foreground" />
                  <Input
                    id={`project-image-${index + 1}`}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={saving || uploading[index]}
                    onChange={(event) => handleImageUpload(index, event)}
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  JPG, PNG or WEBP. Maximum size {MAX_IMAGE_MB} MB.
                </p>

                {uploading[index] && (
                  <Badge variant="secondary">Uploading image...</Badge>
                )}

                {image ? (
                  <div className="space-y-2">
                    <div className="overflow-hidden rounded-lg border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image}
                        alt={`Project Image ${index + 1} preview`}
                        className="h-48 w-full object-cover"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving || uploading[index]}
                      onClick={() => updateImage(index, '')}>
                      Remove image
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No image selected.</p>
                )}
              </div>
            ))}
          </div>

          <Separator />

          {/* LINKS */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="github-url" className="text-sm font-medium">
                GitHub URL
              </label>

              <Input
                id="github-url"
                type="url"
                maxLength={255}
                placeholder="https://github.com/..."
                value={form.github_url}
                onChange={(event) => updateField('github_url', event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="project-url" className="text-sm font-medium">
                Live project URL
              </label>

              <Input
                id="project-url"
                type="url"
                maxLength={255}
                placeholder="https://example.com"
                value={form.project_url}
                onChange={(event) => updateField('project_url', event.target.value)}
              />
            </div>
          </div>

          {/* PUBLISH */}
          <div className="flex items-center justify-between gap-3 rounded-lg border p-4">
            <div>
              <p className="text-sm font-medium">Publish project</p>

              <p className="text-xs text-muted-foreground">
                Display this project on your public portfolio.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={form.published ? 'default' : 'secondary'}>
                {form.published ? 'Published' : 'Draft'}
              </Badge>

              <input
                type="checkbox"
                checked={form.published}
                onChange={(event) => updateField('published', event.target.checked)}
                className="size-4 cursor-pointer accent-primary"
                aria-label="Publish project"
              />
            </div>
          </div>

          {/* ACTIONS */}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving || uploading.some(Boolean)}
              onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            <Button type="submit" disabled={saving || uploading.some(Boolean)}>
              {saving ? 'Saving...' : isEditing ? 'Update project' : 'Create project'}

              {!saving && <ArrowIcon />}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --------------------------------------------------
// DELETE CONFIRMATION
// --------------------------------------------------

function DeleteProjectDialog({
  project,
  open,
  onOpenChange,
  onDeleted,
}: {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => Promise<void>;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!project || deleting) return;

    setDeleting(true);

    try {
      await deleteAdminProject(project.id);

      toast.success('Project deleted successfully.');

      onOpenChange(false);

      try {
        await onDeleted();
      } catch {
        toast.error('Project deleted, but the list could not refresh.');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete project.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete project?</AlertDialogTitle>

          <AlertDialogDescription>
            Are you sure you want to delete <strong>{project?.title}</strong>? This action
            cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>

          <AlertDialogAction
            disabled={deleting}
            onClick={(event) => {
              event.preventDefault();
              void handleDelete();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            {deleting ? 'Deleting...' : 'Delete project'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// --------------------------------------------------
// LOADING UI
// --------------------------------------------------

function ProjectLoading() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <Card key={item}>
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-5 p-5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-10 w-full" />

          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-14 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

// --------------------------------------------------
// MAIN ADMIN PROJECTS PAGE
// --------------------------------------------------

export default function AdminProjectsPage() {
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const [busyId, setBusyId] = useState('');

  // LOAD PROJECTS
  const reload = useCallback(async () => {
    try {
      const data = await getAdminProjects();

      setProjects(data);
      setError('');
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load projects.');

      setError(message);
      throw requestError;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await getAdminProjects();

        if (active) {
          setProjects(data);
          setError('');
        }
      } catch (requestError) {
        if (active) {
          const message = getErrorMessage(requestError, 'Unable to load projects.');

          setError(message);

          toast.error('Could not load projects', {
            description: message,
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  // OPEN ADD
  const handleAdd = () => {
    setSelectedProject(null);
    setFormOpen(true);
  };

  // OPEN DELETE
  const handleDeleteOpen = (project: Project) => {
    setProjectToDelete(project);
    setDeleteOpen(true);
  };

  // PUBLISH / UNPUBLISH
  const handleTogglePublish = async (project: Project) => {
    if (busyId) return;

    setBusyId(project.id);

    try {
      await setAdminProjectPublished(project.id, !project.published);

      await reload();

      toast.success(
        project.published
          ? 'Project moved to drafts.'
          : 'Project published successfully.',
      );

      router.refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Could not update project status.'));
    } finally {
      setBusyId('');
    }
  };

  // AFTER SAVE
  const handleSaved = async () => {
    await reload();
    router.refresh();
  };

  // AFTER DELETE
  const handleDeleted = async () => {
    await reload();
    router.refresh();
  };

  // FILTER PROJECTS
  const visibleProjects = projects.filter((project) => {
    const matchesSearch = `${project.title} ${project.tags.join(' ')}`
      .toLowerCase()
      .includes(query.toLowerCase());

    const matchesStatus =
      status === 'all' ||
      (status === 'published' && project.published) ||
      (status === 'draft' && !project.published);

    return matchesSearch && matchesStatus;
  });

  const publishedCount = projects.filter((project) => project.published).length;

  const draftCount = projects.length - publishedCount;

  return (
    <>
      <div className="space-y-6">
        <section className="relative isolate overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/10 p-5 shadow-sm sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 -z-10 size-64 rounded-full bg-primary/10 blur-3xl"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                <FolderKanban className="size-4" />
                Portfolio content
              </p>
              <AdminPageHeader
                title="Project management"
                description="Manage project details and what appears on your public portfolio."
              />
            </div>
            <Button className="w-full gap-2 sm:w-auto" onClick={handleAdd}>
              <Plus className="size-4" />
              Add project
            </Button>
          </div>
        </section>

        {/* LOADING */}
        {loading ? (
          <ProjectLoading />
        ) : error && projects.length === 0 ? (
          /* ERROR STATE */
          <Card className="border-destructive/40">
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <FolderKanban className="size-10 text-muted-foreground" />

              <h2 className="font-semibold">Unable to load projects</h2>

              <p className="max-w-md text-sm text-muted-foreground">{error}</p>

              <Button
                variant="outline"
                onClick={async () => {
                  setLoading(true);

                  try {
                    await reload();
                  } catch {
                    // Error is already stored in state.
                  } finally {
                    setLoading(false);
                  }
                }}>
                <RefreshCw className="mr-2 size-4" />
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* SUMMARY CARDS */}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Card className="relative border-border/80 bg-card shadow-sm">
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Total projects
                    </p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                      {projects.length}
                    </h2>
                  </div>
                  <div className="grid size-11 place-items-center rounded-xl border border-primary/15 bg-primary/10">
                    <FolderKanban className="size-6 text-primary" />
                  </div>
                </CardContent>
              </Card>

              <Card className="relative border-border/80 bg-card shadow-sm">
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Published</p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                      {publishedCount}
                    </h2>
                  </div>
                  <Badge className="h-fit gap-1.5 rounded-full px-3">
                    <Eye className="size-3.5" />
                    Live
                  </Badge>
                </CardContent>
              </Card>

              <Card className="relative border-border/80 bg-card shadow-sm sm:col-span-2 xl:col-span-1">
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Draft projects
                    </p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                      {draftCount}
                    </h2>
                  </div>
                  <Badge variant="secondary" className="h-fit gap-1.5 rounded-full px-3">
                    <EyeOff className="size-3.5" />
                    Draft
                  </Badge>
                </CardContent>
              </Card>
            </div>

            {/* PROJECT TABLE */}
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">All projects</CardTitle>

                  <CardDescription className="mt-1">
                    Create, edit and manage your portfolio projects.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="rounded-full px-3 py-1">
                  {projects.length} {projects.length === 1 ? 'project' : 'projects'}
                </Badge>
              </CardHeader>

              <Separator />

              <CardContent className="space-y-5 p-5">
                {/* SEARCH AND FILTER */}
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                      type="search"
                      placeholder="Search projects or technologies..."
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      className="pl-9"
                    />
                  </div>

                  <Select
                    value={status}
                    onValueChange={(value) => setStatus(value ?? 'all')}>
                    <SelectTrigger className="w-full sm:w-44">
                      <SelectValue placeholder="Filter status" />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value="all">All projects</SelectItem>

                      <SelectItem value="published">Published</SelectItem>

                      <SelectItem value="draft">Drafts</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* MOBILE PROJECT CARDS */}
                {visibleProjects.length > 0 && (
                  <div className="grid gap-3 lg:hidden">
                    {visibleProjects.map((project) => (
                      <article
                        key={project.id}
                        className="rounded-xl border border-border bg-background/70 p-4 shadow-sm">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="grid size-14 flex-none place-items-center overflow-hidden rounded-lg border border-border bg-muted">
                            {project.image ? (
                              <img
                                src={project.image}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : (
                              <FolderKanban className="size-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="min-w-0 break-words font-semibold leading-snug">
                                {project.title || 'Untitled project'}
                              </h3>
                              <Badge
                                variant={project.published ? 'default' : 'secondary'}
                                className="rounded-full">
                                {project.published ? 'Published' : 'Draft'}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {project.createdAt
                                ? formatPortfolioDate(project.createdAt)
                                : 'Date unavailable'}
                            </p>
                          </div>
                        </div>

                        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                          {project.tags.join(', ') || 'No technologies listed'}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                          <span className="font-mono text-xs text-muted-foreground">
                            {project.id.slice(0, 8)}
                          </span>
                          <div className="flex items-center gap-1">
                            <Link
                              className={buttonVariants({
                                variant: 'ghost',
                                size: 'icon',
                              })}
                              title="Edit project"
                              aria-label={`Edit ${project.title}`}
                              aria-disabled={Boolean(busyId)}
                              href={`/admin/projects/${project.id}`}>
                              <Pencil className="size-4" />
                            </Link>
                            <Button
                              size="icon"
                              variant="ghost"
                              title={project.published ? 'Unpublish' : 'Publish'}
                              aria-label={
                                project.published
                                  ? `Unpublish ${project.title}`
                                  : `Publish ${project.title}`
                              }
                              disabled={Boolean(busyId)}
                              onClick={() => void handleTogglePublish(project)}>
                              {busyId === project.id ? (
                                <RefreshCw className="size-4 animate-spin" />
                              ) : project.published ? (
                                <EyeOff className="size-4" />
                              ) : (
                                <Eye className="size-4" />
                              )}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Delete project"
                              aria-label={`Delete ${project.title}`}
                              disabled={Boolean(busyId)}
                              onClick={() => handleDeleteOpen(project)}
                              className="text-destructive hover:text-destructive">
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {/* DESKTOP PROJECT TABLE */}
                <div
                  className={`overflow-x-auto rounded-xl border border-border ${visibleProjects.length > 0 ? 'hidden lg:block' : ''}`}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Project</TableHead>
                        <TableHead>Technologies</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {visibleProjects.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="h-36 text-center">
                            <div className="flex flex-col items-center gap-2">
                              <FolderKanban className="size-8 text-muted-foreground" />

                              <p className="font-medium">
                                {projects.length === 0
                                  ? 'No projects yet'
                                  : 'No matching projects'}
                              </p>

                              <p className="text-sm text-muted-foreground">
                                {projects.length === 0
                                  ? 'Add your first project to get started.'
                                  : 'Try changing your search or filter.'}
                              </p>

                              {projects.length === 0 && (
                                <Button size="sm" onClick={handleAdd}>
                                  <Plus className="mr-2 size-4" />
                                  Add project
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        visibleProjects.map((project) => (
                          <TableRow key={project.id}>
                            {/* PROJECT */}
                            <TableCell>
                              <div className="flex min-w-48 items-center gap-3">
                                {project.image ? (
                                  <img
                                    src={project.image}
                                    alt=""
                                    className="size-12 rounded-md border object-cover"
                                  />
                                ) : (
                                  <div className="flex size-12 items-center justify-center rounded-md bg-muted">
                                    <FolderKanban className="size-5 text-muted-foreground" />
                                  </div>
                                )}

                                <div className="min-w-0">
                                  <p className="truncate font-medium">
                                    {project.title || 'Untitled project'}
                                  </p>

                                  <p className="text-xs text-muted-foreground">
                                    {project.id.slice(0, 8)}
                                  </p>
                                </div>
                              </div>
                            </TableCell>

                            {/* TECHNOLOGIES */}
                            <TableCell>
                              <p className="line-clamp-2 max-w-52 text-sm text-muted-foreground">
                                {project.tags.join(', ') || '—'}
                              </p>
                            </TableCell>

                            {/* STATUS */}
                            <TableCell>
                              <Badge
                                variant={project.published ? 'default' : 'secondary'}>
                                {project.published ? 'Published' : 'Draft'}
                              </Badge>
                            </TableCell>

                            {/* DATE */}
                            <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                              {project.createdAt
                                ? formatPortfolioDate(project.createdAt)
                                : '—'}
                            </TableCell>

                            {/* ACTIONS */}
                            <TableCell>
                              <div className="flex justify-end gap-1">
                                <Link
                                  className={buttonVariants({
                                    variant: 'ghost',
                                    size: 'icon',
                                  })}
                                  title="Edit project"
                                  aria-label={`Edit ${project.title}`}
                                  aria-disabled={Boolean(busyId)}
                                  href={`/admin/projects/${project.id}`}>
                                  <Pencil className="size-4" />
                                </Link>

                                <Button
                                  size="icon"
                                  variant="ghost"
                                  title={project.published ? 'Unpublish' : 'Publish'}
                                  disabled={Boolean(busyId)}
                                  onClick={() => void handleTogglePublish(project)}>
                                  {busyId === project.id ? (
                                    <RefreshCw className="size-4 animate-spin" />
                                  ) : project.published ? (
                                    <EyeOff className="size-4" />
                                  ) : (
                                    <Eye className="size-4" />
                                  )}
                                </Button>

                                <Button
                                  size="icon"
                                  variant="ghost"
                                  title="Delete project"
                                  disabled={Boolean(busyId)}
                                  onClick={() => handleDeleteOpen(project)}
                                  className="text-destructive hover:text-destructive">
                                  <Trash2 className="size-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* FOOTER */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    Showing {visibleProjects.length} of {projects.length} projects
                  </p>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={Boolean(busyId)}
                    onClick={() => {
                      void reload().catch(() => {
                        toast.error('Could not refresh projects.');
                      });
                    }}>
                    <RefreshCw className="mr-2 size-3.5" />
                    Refresh
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* ADD / EDIT DIALOG */}
      <ProjectFormDialog
        open={formOpen}
        project={selectedProject}
        onOpenChange={setFormOpen}
        onSaved={handleSaved}
      />

      {/* DELETE DIALOG */}
      <DeleteProjectDialog
        project={projectToDelete}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={handleDeleted}
      />
    </>
  );
}

// --------------------------------------------------
// DYNAMIC PROJECT DETAILS EXPORT
// PRESERVES YOUR EXISTING ROUTE USAGE
// --------------------------------------------------

export function AdminProjectDetails({ id }: { id: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);

  const loadProject = useCallback(async () => {
    const items = await getAdminProjects();

    const found = items.find((item) => item.id === id);

    if (!found) {
      setProject(null);
      setError('Project not found.');
      return;
    }

    setProject(found);
    setError('');
  }, [id]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const items = await getAdminProjects();

        if (!active) return;

        const found = items.find((item) => item.id === id);

        setProject(found ?? null);

        if (!found) {
          setError('Project not found.');
        }
      } catch (requestError) {
        if (active) {
          const message = getErrorMessage(requestError, 'Could not load this project.');

          setError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <>
      <AdminPageHeader
        title="Edit project"
        description="Manage and update your portfolio project."
      />

      {loading ? (
        <Card>
          <CardContent className="space-y-4 p-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      ) : error || !project ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <FolderKanban className="size-10 text-muted-foreground" />

            <h2 className="font-semibold">{error || 'Project not found'}</h2>

            <Button
              variant="outline"
              onClick={async () => {
                setLoading(true);
                setError('');

                try {
                  await loadProject();
                } catch (requestError) {
                  setError(getErrorMessage(requestError, 'Could not load this project.'));
                } finally {
                  setLoading(false);
                }
              }}>
              <RefreshCw className="mr-2 size-4" />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>{project.title}</CardTitle>
                <CardDescription className="mt-2">
                  {project.published ? 'Published project' : 'Draft project'}
                </CardDescription>
              </div>

              <Badge variant={project.published ? 'default' : 'secondary'}>
                {project.published ? 'Published' : 'Draft'}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {project.image && (
              <img
                src={project.image}
                alt={project.title}
                className="max-h-72 w-full rounded-lg border object-cover"
              />
            )}

            <p className="text-sm text-muted-foreground">{project.description}</p>

            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {project.code && (
                <a
                  className={buttonVariants({ variant: 'outline' })}
                  href={project.code}
                  target="_blank"
                  rel="noreferrer">
                  <Code2 className="mr-2 size-4" />
                  GitHub
                  <ExternalLink className="ml-2 size-3" />
                </a>
              )}

              {project.demo && (
                <a
                  className={buttonVariants({ variant: 'outline' })}
                  href={project.demo}
                  target="_blank"
                  rel="noreferrer">
                  Live project
                  <ExternalLink className="ml-2 size-3" />
                </a>
              )}
            </div>

            <Button onClick={() => setFormOpen(true)}>
              <Pencil className="mr-2 size-4" />
              Edit project
            </Button>
          </CardContent>
        </Card>
      )}

      <ProjectFormDialog
        open={formOpen}
        project={project}
        onOpenChange={setFormOpen}
        onSaved={async () => {
          await loadProject();
        }}
      />
    </>
  );
}
