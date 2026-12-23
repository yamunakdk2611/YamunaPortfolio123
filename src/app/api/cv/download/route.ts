import { handle, HttpError } from '@/lib/http';
import { readCvUrl } from '@/features/portfolio/server/repository';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const LOCAL_PDF_PATH = /^\/uploads\/[a-f0-9-]+\.pdf$/i;
const IMAGEKIT_HOST = /(^|\.)imagekit\.io$/i;

export const GET = handle(async (request) => {
  const cvUrl = await readCvUrl();

  if (!cvUrl) throw new HttpError(404, 'No CV is currently available.');

  if (LOCAL_PDF_PATH.test(cvUrl)) {
    const downloadUrl = new URL(cvUrl, request.url);
    downloadUrl.searchParams.set('download', '1');
    return new Response(null, {
      status: 307,
      headers: {
        Location: downloadUrl.toString(),
        'Cache-Control': 'private, no-store',
      },
    });
  }

  let source: URL;
  try {
    source = new URL(cvUrl);
  } catch {
    throw new HttpError(400, 'The configured CV URL is invalid.');
  }

  if (
    source.protocol !== 'https:' ||
    source.username ||
    source.password ||
    source.port ||
    !IMAGEKIT_HOST.test(source.hostname)
  ) {
    throw new HttpError(400, 'The configured CV URL is not supported.');
  }

  const response = await fetch(source, { cache: 'no-store', redirect: 'error' });

  if (!response.ok || !response.body) {
    throw new HttpError(502, 'The CV file could not be retrieved.');
  }

  const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType && !['application/pdf', 'application/octet-stream'].includes(contentType)) {
    throw new HttpError(502, 'The configured CV URL did not return a PDF.');
  }

  return new Response(response.body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
