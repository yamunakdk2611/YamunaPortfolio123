import { handle, HttpError, json } from '@/lib/http';
import { assertAdmin } from '@/features/auth/server/session';
import { IMAGE_CHUNK_BYTES } from '@/lib/image-upload';
import { completeImageUpload, saveImageChunk } from '@/lib/images';

type Context = { params: Promise<{ id: string }> };

/** Stores one binary part of an image. */
export const PUT = handle<Context>(async (request, { params }) => {
  await assertAdmin();
  if (Number(request.headers.get('content-length')) > IMAGE_CHUNK_BYTES) {
    throw new HttpError(413, 'Image part is too large.');
  }
  const index = Number(new URL(request.url).searchParams.get('part') ?? NaN);
  await saveImageChunk((await params).id, index, Buffer.from(await request.arrayBuffer()));
  return json({ ok: true });
});

/** Verifies that all parts are stored and returns the public image URL. */
export const POST = handle<Context>(async (_request, { params }) => {
  await assertAdmin();
  return json({ url: await completeImageUpload((await params).id) }, 201);
});
