// Only the credential and session endpoints used by this application are exposed.
const routes: Record<string, readonly string[]> = {
  GET: ['get-session','list-sessions','verify-email'],
  POST: ['sign-in/email','sign-up/email','sign-out','change-password','revoke-session','revoke-other-sessions','revoke-sessions','forget-password','request-password-reset','reset-password','send-verification-email'],
};
export function allowedAuthRoute(method: string, pathname: string): boolean {
  const prefix = '/api/auth/';
  if(method==='GET' && /^\/api\/auth\/reset-password\/[A-Za-z0-9_-]{16,256}$/.test(pathname))return true;
  return pathname.startsWith(prefix) && (routes[method]?.includes(pathname.slice(prefix.length)) ?? false);
}
