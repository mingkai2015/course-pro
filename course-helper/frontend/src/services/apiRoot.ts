/**
 * - 生产 / preview：默认 `/api`，由同源或 Nginx 反代到 FastAPI。
 * - 开发 (npm run dev)：默认 `http://<当前页 hostname>:8000/api`，与页面同源主机，
 *   避免用手机/局域网 IP 打开助手时仍请求 127.0.0.1 导致连错机器。
 * - `VITE_API_BASE` 可覆盖；设为 `/api` 可强制走 Vite 代理。
 */
function computeApiRoot(): string {
  const fromEnv = ((import.meta.env.VITE_API_BASE as string | undefined) ?? "").trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (import.meta.env.DEV) {
    if (typeof window !== "undefined" && window.location?.hostname) {
      return `http://${window.location.hostname}:8000/api`;
    }
    return "http://127.0.0.1:8000/api";
  }
  return "/api";
}

export const API_ROOT = computeApiRoot();
