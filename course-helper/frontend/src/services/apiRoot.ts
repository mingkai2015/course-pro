/**
 * API base URL resolution:
 * - Production/preview: default `/api` (same origin or reverse proxy).
 * - Dev: default `http://<page hostname>:8000/api` for LAN/mobile testing.
 * - `VITE_API_BASE` overrides; use `/api` to force the Vite proxy.
 */
export function resolveApiBase(): string {
  const env = import.meta.env.VITE_API_BASE?.trim();
  if (env) return env.replace(/\/$/, "");

  if (import.meta.env.PROD) {
    return "/api";
  }

  const host = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
  return `http://${host}:8000/api`;
}
