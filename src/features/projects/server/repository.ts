import { randomUUID } from 'node:crypto';
import { revalidateTag, unstable_cache } from 'next/cache';
import { getDb, type Row } from '@/lib/db/mysql';
import { readJsonStore, writeJsonStore } from '@/lib/db/json-store';
import { HttpError } from '@/lib/http';
import { slugify } from '@/lib/utils';
import { removeUploadIfUnused } from '@/lib/uploads';
import type { Project, ProjectImages, ProjectInput } from '../types';

const notFound = () => new HttpError(404, 'Project not found.');
const makeSlug = (title: string, id: string) => `${slugify(title)}-${id.slice(0, 8)}`;

function parseTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

const fromRow = (row: Row): Project => {
  const images: ProjectImages = [
    row.image || '',
    row.image_2 || '',
    row.image_3 || '',
    row.image_4 || '',
  ];
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    image: images[0],
    images,
    tags: parseTags(row.technologies),
    demo: row.project_url || '',
    code: row.github_url || '',
    published: !!row.is_published,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
  };
};

const fromInput = (id: string, input: ProjectInput): Project => ({
  id,
  title: input.title,
  slug: makeSlug(input.title, id),
  description: input.description,
  image: input.images[0],
  images: input.images,
  tags: input.technologies,
  demo: input.project_url,
  code: input.github_url,
  published: input.published,
});

async function readProjects(options: { publishedOnly?: boolean } = {}): Promise<Project[]> {
  const db = await getDb();
  let projects: Project[];
  if (db.kind === 'mysql') {
    const [columns] = await db.pool.query<Row[]>('SHOW COLUMNS FROM projects');
    const hasCreatedAt = columns.some((column) => column.Field === 'created_at');
    const ordering = hasCreatedAt ? 'created_at DESC, id ASC' : 'id ASC';
    const [rows] = await db.pool.query<Row[]>(
      `SELECT * FROM projects ${options.publishedOnly ? 'WHERE is_published = 1' : ''} ORDER BY ${ordering}`,
    );
    projects = rows.map(fromRow);
  } else {
    projects = (await readJsonStore()).projects.map((project) => ({
      ...project,
      slug: project.slug || slugify(project.title),
      image: project.images?.[0] ?? project.image ?? '',
      images: [
        project.images?.[0] ?? project.image ?? '',
        project.images?.[1] ?? '',
        project.images?.[2] ?? '',
        project.images?.[3] ?? '',
      ],
      tags: Array.isArray(project.tags) ? project.tags : [],
    }));
    if (options.publishedOnly) projects = projects.filter((project) => project.published === true);
  }
  return projects;
}

const PORTFOLIO_CACHE_SECONDS = 2_592_000;
const PORTFOLIO_CACHE_TAG = 'portfolio-content';

const readPublishedProjects = unstable_cache(
  () => readProjects({ publishedOnly: true }),
  ['portfolio-published-projects'],
  { revalidate: PORTFOLIO_CACHE_SECONDS, tags: [PORTFOLIO_CACHE_TAG] },
);

export async function listProjects(options: { publishedOnly?: boolean } = {}): Promise<Project[]> {
  if (options.publishedOnly) return readPublishedProjects();
  return readProjects(options);
}

export async function getProjectById(id: string): Promise<Project | null> {
  return (await listProjects()).find((project) => project.id === id) ?? null;
}

const readPublishedProjectBySlug = unstable_cache(async (slug: string): Promise<Project | null> => {
  const db = await getDb();
  if (db.kind === 'mysql') {
    const [rows] = await db.pool.query<Row[]>(
      'SELECT * FROM projects WHERE slug = ? AND is_published = 1 LIMIT 1',
      [slug],
    );
    return rows.length ? fromRow(rows[0]) : null;
  }
  return (await listProjects({ publishedOnly: true })).find((project) => project.slug === slug) ?? null;
}, ['portfolio-published-project-by-slug'], {
  revalidate: PORTFOLIO_CACHE_SECONDS,
  tags: [PORTFOLIO_CACHE_TAG],
});

export async function getPublishedProjectBySlug(slug: string): Promise<Project | null> {
  return readPublishedProjectBySlug(slug);
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const project = { ...fromInput(randomUUID(), input), createdAt: new Date().toISOString() };
  const db = await getDb();
  if (db.kind === 'mysql') {
    await db.pool.query(
      `INSERT INTO projects (id, title, slug, description, image, image_2, image_3, image_4, technologies, project_url, github_url, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        project.id,
        project.title,
        project.slug,
        project.description,
        ...project.images,
        JSON.stringify(project.tags),
        project.demo,
        project.code,
        project.published ? 1 : 0,
      ],
    );
    revalidateTag(PORTFOLIO_CACHE_TAG);
    return project;
  }
  const store = await readJsonStore();
  store.projects.push(project);
  await writeJsonStore(store);
  revalidateTag(PORTFOLIO_CACHE_TAG);
  return project;
}

export async function updateProject(id: string, input: ProjectInput): Promise<Project> {
  const previous = await getProjectById(id);
  if (!previous) throw notFound();
  const project = fromInput(id, input);
  const db = await getDb();
  if (db.kind === 'mysql') {
    await db.pool.query(
      `UPDATE projects SET title = ?, slug = ?, description = ?, image = ?, image_2 = ?, image_3 = ?, image_4 = ?, technologies = ?,
       project_url = ?, github_url = ?, is_published = ? WHERE id = ?`,
      [
        project.title,
        project.slug,
        project.description,
        ...project.images,
        JSON.stringify(project.tags),
        project.demo,
        project.code,
        project.published ? 1 : 0,
        id,
      ],
    );
  } else {
    const store = await readJsonStore();
    const index = store.projects.findIndex((item) => item.id === id);
    if (index < 0) throw notFound();
    store.projects[index] = { ...store.projects[index], ...project };
    await writeJsonStore(store);
  }
  revalidateTag(PORTFOLIO_CACHE_TAG);
  const currentImages = new Set(project.images);
  for (const image of new Set(previous.images)) {
    if (image && !currentImages.has(image)) await removeUploadIfUnused(image);
  }
  return project;
}

export async function setProjectPublished(id: string, published: boolean): Promise<Project> {
  const db = await getDb();
  if (db.kind === 'mysql') {
    const [result] = await db.pool.query<import('mysql2').ResultSetHeader>(
      'UPDATE projects SET is_published = ? WHERE id = ?',
      [published ? 1 : 0, id],
    );
    if (!result.affectedRows && !(await getProjectById(id))) throw notFound();
  } else {
    const store = await readJsonStore();
    const project = store.projects.find((item) => item.id === id);
    if (!project) throw notFound();
    project.published = published;
    await writeJsonStore(store);
  }
  revalidateTag(PORTFOLIO_CACHE_TAG);
  const updated = await getProjectById(id);
  if (!updated) throw notFound();
  return updated;
}

export async function deleteProject(id: string): Promise<void> {
  const previous = await getProjectById(id);
  if (!previous) throw notFound();
  const db = await getDb();
  if (db.kind === 'mysql') {
    const [result] = await db.pool.query<import('mysql2').ResultSetHeader>(
      'DELETE FROM projects WHERE id = ?',
      [id],
    );
    if (!result.affectedRows) throw notFound();
  } else {
    const store = await readJsonStore();
    const before = store.projects.length;
    store.projects = store.projects.filter((item) => item.id !== id);
    if (store.projects.length === before) throw notFound();
    await writeJsonStore(store);
  }
  revalidateTag(PORTFOLIO_CACHE_TAG);
  for (const image of new Set(previous.images)) {
    if (image) await removeUploadIfUnused(image);
  }
}
