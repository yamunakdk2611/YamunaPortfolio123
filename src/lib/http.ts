import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
};

export type ApiFailure = {
  success: false;
  message: string;
  data: null;
};

function messageFrom(value: unknown, fallback: string): string {
  if (!value || typeof value !== 'object') return fallback;
  const record = value as Record<string, unknown>;
  for (const key of ['message', 'error']) {
    if (typeof record[key] === 'string' && record[key]) return record[key] as string;
  }
  return fallback;
}

/** All route handlers use the same response envelope so clients can handle data and errors uniformly. */
export const json = <T>(data: T, status = 200, message?: string) => {
  if (status >= 400) {
    const body: ApiFailure = {
      success: false,
      message: message || messageFrom(data, 'Unable to process request.'),
      data: null,
    };
    return NextResponse.json(body, { status });
  }

  const body: ApiSuccess<T> = {
    success: true,
    message: message || 'Request completed successfully.',
    data,
  };
  return NextResponse.json(body, { status });
};

type RouteContext = { params: Promise<Record<string, string | string[]>> };
type Handler<C> = (request: Request, context: C) => Promise<Response>;

export function handle<C = RouteContext>(fn: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      return await fn(request, context);
    } catch (error) {
      if (error instanceof HttpError) return json(null, error.status, error.message);
      console.error(error);
      return json(
        null,
        500,
        'The request could not be completed. Please try again later.',
      );
    }
  };
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, 'Request body must contain valid JSON.');
  }
}
