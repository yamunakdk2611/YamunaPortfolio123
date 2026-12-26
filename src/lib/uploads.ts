import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { uploadDir } from '@/lib/env';
import { HttpError } from '@/lib/http';
import { deleteImage, imageIdFromUrl } from '@/lib/images';
import { getDb, type Row } from '@/lib/db/mysql';
import { readJsonStore } from '@/lib/db/json-store';

const dir = () => resolve(process.cwd(), uploadDir());

async function store(buffer: Buffer, extension: string): Promise<string> {
  const filename = `${randomUUID()}${extension}`;
  await mkdir(dir(), { recursive: true });
  await writeFile(resolve(dir(), filename), buffer);
  return `/uploads/${filename}`;
}

export async function savePdfUpload(dataUrl: string): Promise<string> {
  const match = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new HttpError(400, 'Upload a PDF file only.');
  const buffer = Buffer.from(match[1], 'base64');
  if (!buffer.length || buffer.length > 10 * 1024 * 1024) {
    throw new HttpError(413, 'PDF must be smaller than 10 MB.');
  }
  if (buffer.toString('ascii', 0, 4) !== '%PDF') {
    throw new HttpError(400, 'The file contents do not match a valid PDF.');
  }
  return store(buffer, '.pdf');
}

/**
 * Removes an app-uploaded asset only after every portfolio record has stopped referencing it.
 * Older images in uploads/ are left alone: they ship with the repository, and another environment's
 * database may still point to them.
 */
export async function removeUploadIfUnused(url: string): Promise<void> {
  const imageId = imageIdFromUrl(url);
  const pdf = /^\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf)$/i.exec(url);
  if (!imageId && !pdf) return;

  try {
    const db = await getDb();
    if (db.kind === 'mysql') {
      const [projects] = await db.pool.query<Row[]>(
        'SELECT id FROM projects WHERE image = ? OR image_2 = ? OR image_3 = ? OR image_4 = ? LIMIT 1',
        [url, url, url, url],
      );
      const [profile] = await db.pool.query<Row[]>('SELECT id FROM profile WHERE image_url = ? LIMIT 1', [url]);
      const [certifications] = await db.pool.query<Row[]>(
        'SELECT id FROM certifications WHERE certificate_image = ? OR certificate_url = ? LIMIT 1',
        [url, url],
      );
      const [cv] = await db.pool.query<Row[]>(
        'SELECT setting_key FROM site_settings WHERE setting_key = ? AND setting_value = ? LIMIT 1',
        ['cv_url', url],
      );
      if (projects.length || profile.length || certifications.length || cv.length) return;
    } else {
      const store = await readJsonStore();
      const referenced = store.projects.some((project) =>
        project.image === url || project.images?.includes(url))
        || store.heroProfile?.imageUrl === url
        || store.achievements.some((achievement) => achievement.image === url || achievement.url === url)
        || store.siteSettings?.cvUrl === url;
      if (referenced) return;
    }
    if (imageId) await deleteImage(imageId);
    else if (pdf) await unlink(resolve(dir(), pdf[1]));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn('Could not remove an unreferenced portfolio upload.', error);
    }
  }
}

export const uploadsPath = dir;
