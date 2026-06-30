/**
 * In-memory access token store.
 *
 * The token MUST NOT be stored in localStorage or sessionStorage — both are
 * accessible to any JS running on the page and are therefore XSS attack
 * surfaces. Keeping it in a module-level variable means it is scoped to the
 * current page lifetime and is inaccessible to external scripts.
 *
 * The HttpOnly refresh cookie (managed entirely by the backend) provides
 * persistence across page reloads via the silent-refresh flow in
 * AuthProvider.
 */

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}

export function hasAccessToken(): boolean {
  return accessToken !== null;
}
