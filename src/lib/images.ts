import { randomUUID } from 'node:crypto';
import type { ResultSetHeader } from 'mysql2/promise';
import { getDb, type Row } from '@/lib/db/mysql';
import { HttpError } from '@/lib/http';
import {
  IMAGE_CHUNK_BYTES,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MB,
} from '@/lib/image-upload';

const IMAGE_URL = /^\/api\/images\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

export const imageIdFromUrl = (url: string) => IMAGE_URL.exec(url)?.[1] ?? null;

async function getPool() {
  const db = await getDb();
  if (db.kind !== 'mysql') throw new HttpError(503, 'Image storage needs the database.');
  return db.pool;
}

function matchesType(data: Buffer, type: string): boolean {
  if (type === 'image/jpeg') return data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (type === 'image/png') {
    return data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  return data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP';
}

async function deleteImageRows(ids: string[]) {
  if (!ids.length) return;
  const connection = await (await getPool()).getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('DELETE FROM portfolio_image_chunks WHERE image_id IN (?)', [ids]);
    await connection.query('DELETE FROM portfolio_images WHERE id IN (?)', [ids]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export const deleteImage = (id: string) => deleteImageRows([id]);

/** Uploads that were interrupted never become visible; clear them out after a day. */
async function removeAbandonedUploads() {
  const [rows] = await (await getPool()).query<Row[]>(
    `SELECT id FROM portfolio_images
     WHERE is_complete = 0 AND created_at < NOW() - INTERVAL 1 DAY LIMIT 20`,
  );
  await deleteImageRows(rows.map((row) => String(row.id)));
}

export async function beginImageUpload(input: {
  filename: string;
  type: string;
  size: number;
}): Promise<string> {
  if (!IMAGE_TYPES.includes(input.type)) {
    throw new HttpError(400, 'Upload JPG, PNG, or WEBP images only.');
  }
  if (!Number.isInteger(input.size) || input.size <= 0) {
    throw new HttpError(400, 'The selected image is empty.');
  }
  if (input.size > MAX_IMAGE_BYTES) {
    throw new HttpError(413, `Image must be ${MAX_IMAGE_MB} MB or smaller.`);
  }

  const pool = await getPool();
  await removeAbandonedUploads().catch((error) =>
    console.warn('Could not clear abandoned image uploads.', error),
  );
  const id = randomUUID();
  await pool.query(
    `INSERT INTO portfolio_images (id, filename, mime_type, byte_size, chunk_count)
     VALUES (?, ?, ?, ?, ?)`,
    [
      id,
      input.filename.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 255) || 'image',
      input.type,
      input.size,
      Math.ceil(input.size / IMAGE_CHUNK_BYTES),
    ],
  );
  return id;
}

async function readPendingImage(id: string): Promise<Row> {
  const [rows] = await (await getPool()).query<Row[]>(
    `SELECT mime_type, byte_size, chunk_count FROM portfolio_images
     WHERE id = ? AND is_complete = 0`,
    [id],
  );
  if (!rows.length) throw new HttpError(404, 'Image upload not found. Please upload it again.');
  return rows[0];
}

export async function saveImageChunk(id: string, index: number, data: Buffer): Promise<void> {
  const image = await readPendingImage(id);
  const size = Number(image.byte_size);
  if (!Number.isInteger(index) || index < 0 || index >= Number(image.chunk_count)) {
    throw new HttpError(400, 'Invalid image part.');
  }
  if (data.length !== Math.min(IMAGE_CHUNK_BYTES, size - index * IMAGE_CHUNK_BYTES)) {
    throw new HttpError(400, 'The image was not received completely. Please try again.');
  }
  if (index === 0 && !matchesType(data, String(image.mime_type))) {
    await deleteImage(id);
    throw new HttpError(400, 'The file contents do not match a supported image format.');
  }
  await (await getPool()).query(
    `INSERT INTO portfolio_image_chunks (image_id, chunk_index, data) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE data = VALUES(data)`,
    [id, index, data],
  );
}

/** Makes an image available only once every byte is confirmed to be in the database. */
export async function completeImageUpload(id: string): Promise<string> {
  const image = await readPendingImage(id);
  const pool = await getPool();
  const [[stored]] = await pool.query<Row[]>(
    `SELECT COUNT(*) AS chunks, COALESCE(SUM(LENGTH(data)), 0) AS bytes
     FROM portfolio_image_chunks WHERE image_id = ?`,
    [id],
  );
  if (
    Number(stored.chunks) !== Number(image.chunk_count) ||
    Number(stored.bytes) !== Number(image.byte_size)
  ) {
    throw new HttpError(400, 'The image was not received completely. Please try again.');
  }
  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE portfolio_images SET is_complete = 1 WHERE id = ?',
    [id],
  );
  if (!result.affectedRows) throw new HttpError(404, 'Image upload not found.');
  return `/api/images/${id}`;
}

/** Streams an image, holding at most one stored piece in memory at a time. */
export async function openImage(
  id: string,
): Promise<{ type: string; size: number; body: ReadableStream<Uint8Array> } | null> {
  const pool = await getPool();
  const [rows] = await pool.query<Row[]>(
    `SELECT i.mime_type, i.byte_size, i.chunk_count, c.data
     FROM portfolio_images i
     JOIN portfolio_image_chunks c ON c.image_id = i.id AND c.chunk_index = 0
     WHERE i.id = ? AND i.is_complete = 1`,
    [id],
  );
  if (!rows.length) return null;
  const [image] = rows;
  const chunkCount = Number(image.chunk_count);
  let first: Buffer | null = image.data as Buffer;
  let index = 0;

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      let data = first;
      first = null;
      if (!data) {
        const [chunks] = await pool.query<Row[]>(
          'SELECT data FROM portfolio_image_chunks WHERE image_id = ? AND chunk_index = ?',
          [id, index],
        );
        if (!chunks.length) throw new Error(`Image ${id} is missing part ${index}.`);
        data = chunks[0].data as Buffer;
      }
      controller.enqueue(new Uint8Array(data));
      index += 1;
      if (index >= chunkCount) controller.close();
    },
  });
  return { type: String(image.mime_type), size: Number(image.byte_size), body };
}
