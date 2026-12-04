import { getAuth } from '@/modules/auth/server';
import { allowedAuthRoute } from '@/modules/auth/policy';
import { toNextJsHandler } from 'better-auth/next-js';

export function GET(request: Request) {
  if (!allowedAuthRoute('GET', new URL(request.url).pathname)) return new Response(null, { status: 404 });
  return toNextJsHandler(getAuth()).GET(request);
}

export function POST(request: Request) {
  if (!allowedAuthRoute('POST', new URL(request.url).pathname)) return new Response(null, { status: 404 });
  return toNextJsHandler(getAuth()).POST(request);
}
