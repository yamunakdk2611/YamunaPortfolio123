'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowIcon } from '@/components/ui/Icons';
import { saveAdminExperience } from '@/features/admin/experience/api';
import { saveAdminEducation } from '@/features/admin/education/api';
import { saveAdminAchievements, uploadAdminCertificate } from '@/features/admin/achievements/api';
import type { TimelineEntry, Achievement } from '@/features/portfolio/types';
import { uploadImage } from '@/features/projects/api';
import { fileToDataUrl } from '@/lib/api/client';
import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from '@/lib/image-upload';
import { safeUrl } from '@/lib/utils';

type Item = { id: string; published: boolean; [key: string]: string | boolean };
type FieldDef = { key: string; label: string; textarea?: boolean; required?: boolean; inputType?: 'text' | 'url' };

const FIELDS: Record<'experience' | 'education' | 'achievements', { fields: FieldDef[]; imageLabel?: string; certificateLabel?: string }> = {
  experience: {
    fields: [
      { key: 'when', label: 'When' },
      { key: 'title', label: 'Title', required: true },
      { key: 'org', label: 'Organization' },
      { key: 'note', label: 'Note', textarea: true },
    ],
  },
  education: {
    fields: [
      { key: 'when', label: 'When' },
      { key: 'title', label: 'Title', required: true },
      { key: 'org', label: 'Organization' },
      { key: 'note', label: 'Note', textarea: true },
    ],
  },
  achievements: {
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'issuer', label: 'Issuer' },
      { key: 'when', label: 'Date' },
      { key: 'description', label: 'Description', textarea: true },
    ],
    imageLabel: 'Certificate image',
    certificateLabel: 'Certificate PDF',
  },
};

type Props = {
  type: keyof typeof FIELDS;
  title: string;
  description: string;
  items: { id: string; published: boolean }[];
};

const emptyItem = (type: Props['type']): Item => ({
  id: '',
  published: true,
  ...Object.fromEntries(FIELDS[type].fields.map((field) => [field.key, ''])),
  ...(FIELDS[type].imageLabel ? { image: '' } : {}),
  ...(FIELDS[type].certificateLabel ? { url: '' } : {}),
});

export default function AdminCollectionEditor({ type, title, description, items: initial }: Props) {
  const router = useRouter();
  const config = FIELDS[type];
  const [items, setItems] = useState<Item[]>(() => initial.map((entry) => ({ ...entry })));
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState<Item>(emptyItem(type));
  const [error, setError] = useState('');
  const [requestError, setRequestError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const visibleItems = items.filter((item) => Object.values(item).some((value) => String(value).toLowerCase().includes(search.trim().toLowerCase())));

  const resetForm = () => {
    setEditingId('');
    setForm(emptyItem(type));
    setError('');
  };

  const persist = async (next: Item[]) => {
    setBusy(true);
    setNotice('');
    setError('');
    setRequestError('');
    try {
      const saved = type === 'experience'
        ? await saveAdminExperience(next as unknown as TimelineEntry[])
        : type === 'education'
          ? await saveAdminEducation(next as unknown as TimelineEntry[])
          : await saveAdminAchievements(next as unknown as Achievement[]);
      setItems(saved as unknown as Item[]);
      setNotice(`${title} updated successfully.`);
      router.refresh();
      return true;
    } catch (requestError) {
      setRequestError(requestError instanceof Error ? requestError.message : `Could not update ${title}.`);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const edit = (item: Item) => {
    setEditingId(item.id);
    setForm({ ...item });
    setError('');
    window.setTimeout(() => {
      document.getElementById(`admin-editor-${type}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 0);
  };

  const onImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Upload a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`Image must be ${MAX_IMAGE_MB} MB or smaller.`);
      return;
    }
    setUploading(true);
    setError('');
    try {
      const result = await uploadImage(file);
      setForm((value) => ({ ...value, image: result.url || '' }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not upload the image.');
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const onCertificate = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Upload a PDF certificate.');
      input.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('PDF must be smaller than 10 MB.');
      input.value = '';
      return;
    }
    setUploading(true);
    setError('');
    try {
      const result = await uploadAdminCertificate(await fileToDataUrl(file));
      setForm((value) => ({ ...value, url: result.url }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not upload the certificate.');
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const missing = config.fields.find((field) => field.required && !String(form[field.key] ?? '').trim());
    if (missing) {
      setError(`${missing.label} is required.`);
      return;
    }
    const next: Item = { ...form };
    config.fields.forEach((field) => {
      next[field.key] = String(form[field.key] ?? '').trim();
    });
    const nextItems = editingId
      ? items.map((item) => (item.id === editingId ? { ...item, ...next, id: editingId } : item))
      : [...items, next];
    if (await persist(nextItems)) resetForm();
  };

  const remove = async (item: Item) => {
    if (!window.confirm(`Delete "${String(item.title)}"?`)) return;
    if (await persist(items.filter((entry) => entry.id !== item.id)) && editingId === item.id) resetForm();
  };

  return (
    <>
      <section className="my-5 rounded-lg border border-border bg-card p-6 text-card-foreground max-sm:p-4">
        {requestError ? <p className="text-sm text-destructive" role="alert">{requestError}</p> : null}
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-sm text-muted-foreground">Content</span>
            <h2 className="mt-1 text-xl font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <strong>{items.length}</strong>
        </div>

        <form id={`admin-editor-${type}`} className="my-6 grid max-w-[680px] gap-4 [&>label:not(.flex)]:grid [&>label:not(.flex)]:gap-2 [&>label:not(.flex)]:text-sm [&_input:not([type=checkbox]):not([type=file])]:w-full [&_input:not([type=checkbox]):not([type=file])]:rounded-md [&_input:not([type=checkbox]):not([type=file])]:border [&_input:not([type=checkbox]):not([type=file])]:border-input [&_input:not([type=checkbox]):not([type=file])]:bg-background [&_input:not([type=checkbox]):not([type=file])]:px-3 [&_input:not([type=checkbox]):not([type=file])]:py-2 [&_textarea]:min-h-28 [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-md [&_textarea]:border [&_textarea]:border-input [&_textarea]:bg-background [&_textarea]:p-3 [&_select]:w-full [&_select]:rounded-md [&_select]:border [&_select]:border-input [&_select]:bg-background [&_select]:px-3 [&_select]:py-2" onSubmit={save}>
          <h3 className="text-lg font-semibold">{editingId ? `Edit ${title}` : `Add ${title}`}</h3>

          {config.fields.map((field) => (
            <label key={field.key}>
              {field.label}
              {field.textarea ? (
                <textarea
                  rows={5}
                  required={field.required}
                  value={String(form[field.key] ?? '')}
                  onChange={(event) => setForm((value) => ({ ...value, [field.key]: event.target.value }))}
                />
              ) : (
                <input
                  required={field.required}
                  type={field.inputType || 'text'}
                  value={String(form[field.key] ?? '')}
                  onChange={(event) => setForm((value) => ({ ...value, [field.key]: event.target.value }))}
                />
              )}
            </label>
          ))}

          {config.imageLabel ? (
            <div className="grid gap-2">
              <label className="grid gap-2 text-sm" htmlFor={`image-${type}`}>
                {config.imageLabel}
                <input
                  id={`image-${type}`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={onImage}
                  disabled={uploading}
                />
              </label>
              {uploading ? <small className="text-muted-foreground">Uploading image...</small> : null}
              {form.image ? (
                <>
                  <span className="block h-[150px] w-full max-w-[260px] overflow-hidden rounded-xl border border-border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element -- runtime-uploaded sources */}
                    <img className="size-full object-cover" src={String(form.image)} alt="Uploaded image preview" />
                  </span>
                  <button
                    className="rounded-md border border-border px-3 py-1.5 text-sm text-destructive hover:bg-muted"
                    type="button"
                    onClick={() => setForm((value) => ({ ...value, image: '' }))}
                    disabled={uploading || busy}>
                    Remove image
                  </button>
                </>
              ) : null}
            </div>
          ) : null}

          {config.certificateLabel ? (
            <div className="grid gap-2">
              <label className="grid gap-2 text-sm" htmlFor={`certificate-${type}`}>
                {config.certificateLabel}
                <input
                  id={`certificate-${type}`}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={onCertificate}
                  disabled={uploading}
                />
              </label>
              {uploading ? <small className="text-muted-foreground">Uploading PDF...</small> : null}
              {form.url ? (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <a className="text-primary underline-offset-4 hover:underline" href={safeUrl(String(form.url))} target="_blank" rel="noopener noreferrer">
                    View current certificate
                  </a>
                  <button
                    className="rounded-md border border-border px-3 py-1.5 text-destructive hover:bg-muted"
                    type="button"
                    onClick={() => setForm((value) => ({ ...value, url: '' }))}
                    disabled={uploading || busy}>
                    Remove certificate
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(event) => setForm((value) => ({ ...value, published: event.target.checked }))}
            />
            Published
          </label>

          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0" type="submit" disabled={busy || uploading}>
              {busy ? 'Saving…' : editingId ? 'Save changes' : `Add ${title}`} <ArrowIcon />
            </button>
            {editingId ? (
              <button className="inline-flex min-h-10 items-center justify-center rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50" type="button" onClick={resetForm} disabled={busy}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>

        <div className="mt-5 grid gap-3">
          {items.length ? <label className="mb-3 grid max-w-[420px] gap-1.5 text-sm font-semibold">Search {title.toLowerCase()}<input className="min-h-10 rounded-md border border-input bg-background px-3 py-2 font-normal" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}...`} /></label> : null}
          {visibleItems.length ? (
            visibleItems.map((item) => (
              <article className="flex items-start justify-between gap-4 border-t border-border py-4 max-sm:flex-col" key={item.id}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <strong>{String(item.title)}</strong>
                    <span className={`inline-flex rounded-full border border-border bg-muted px-2 py-0.5 text-xs ${item.published ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {item.published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  {item.description || item.note ? <p className="[overflow-wrap:anywhere] text-muted-foreground">{String(item.description || item.note)}</p> : null}
                  {type === 'achievements' && item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- runtime-uploaded sources
                    <img className="mt-3 block h-[120px] max-w-[220px] rounded-lg object-cover" src={String(item.image)} alt="" />
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50" type="button" disabled={busy} onClick={() => edit(item)}>
                    Edit
                  </button>
                  <button className="rounded-md border border-border px-3 py-1.5 text-sm text-destructive hover:bg-muted disabled:opacity-50" type="button" disabled={busy} onClick={() => remove(item)}>
                    Delete
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p>{items.length ? `No ${title.toLowerCase()} match your search.` : `No ${title.toLowerCase()} added yet.`}</p>
          )}
        </div>
      </section>
      {notice ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400" role="status">
          {notice}
        </p>
      ) : null}
    </>
  );
}
