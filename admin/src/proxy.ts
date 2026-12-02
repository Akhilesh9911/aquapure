import { NextResponse, type NextRequest } from 'next/server';

/**
 * Permissive CORS for /api/*. The native app doesn't need it, but Expo web does.
 * Auth is a Bearer token (no cookies), so a wildcard origin is safe.
 */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};

export function proxy(request: NextRequest) {
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
  }
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(CORS_HEADERS)) response.headers.set(key, value);
  return response;
}

export const config = {
  matcher: '/api/:path*',
};
