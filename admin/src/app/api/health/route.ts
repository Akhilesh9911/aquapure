import { connection } from 'next/server';
import { integrationStatus } from '@/lib/server/env';

export async function GET() {
  await connection(); // evaluate env at request time, never at build time
  return Response.json({ ok: true, configured: integrationStatus() });
}
