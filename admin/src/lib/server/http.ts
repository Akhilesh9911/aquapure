import 'server-only';
import { HttpError } from '@/lib/errors';

type Handler = (req: Request) => Promise<Response>;

/** Wraps a route handler: maps HttpError to `{ error }` responses and hides unexpected errors. */
export function apiRoute(handler: Handler): Handler {
  return async (req) => {
    try {
      return await handler(req);
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      console.error(`[api] ${req.method} ${new URL(req.url).pathname} failed`, error);
      return Response.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON');
  }
}
