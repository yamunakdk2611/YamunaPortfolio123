import { handle } from '@/lib/http';
import { createCvResponse } from '@/features/portfolio/server/cv-response';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = handle((request) => createCvResponse(request, 'attachment'));
