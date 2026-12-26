import { imageIdFromUrl, openImage } from '@/lib/images';

export const dynamic = 'force-dynamic';

const notFound = () =>
  new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

/** Serves an admin-uploaded image from the database. An image never changes once it has an id. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = imageIdFromUrl(`/api/images/${(await params).id}`);
  if (!id) return notFound();

  const headers = {
    'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    ETag: `"${id}"`,
  };
  if (request.headers.get('if-none-match')?.includes(headers.ETag)) {
    return new Response(null, { status: 304, headers });
  }

  try {
    const image = await openImage(id);
    if (!image) return notFound();
    return new Response(image.body, {
      headers: {
        ...headers,
        'Content-Type': image.type,
        'Content-Length': String(image.size),
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Could not read an image from the database.', error);
    return new Response('Image unavailable', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
