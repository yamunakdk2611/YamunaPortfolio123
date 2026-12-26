import { handle, json, readJson } from '@/lib/http';
import { assertAdmin } from '@/features/auth/server/session';
import { beginImageUpload } from '@/lib/images';

/** Starts an image upload. Its parts then go to /api/admin/uploads/[id]. */
export const POST = handle(async (request) => {
  await assertAdmin();
  const body = (await readJson(request)) as { filename?: unknown; type?: unknown; size?: unknown } | null;
  const id = await beginImageUpload({
    filename: String(body?.filename || ''),
    type: String(body?.type || ''),
    size: Number(body?.size),
  });
  return json({ id }, 201);
});
