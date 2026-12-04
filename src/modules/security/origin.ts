/** Check the browser against the configured public origin, including behind a proxy. */
export function sameOrigin(request: Request, publicUrl = process.env.BETTER_AUTH_URL): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;

  try {
    return origin === new URL(publicUrl || request.url).origin;
  } catch {
    return false;
  }
}
