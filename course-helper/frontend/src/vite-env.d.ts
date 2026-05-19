/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Comma-separated allowed parent origins for shop → widget postMessage (embed) */
  readonly VITE_EMBED_PARENT_ORIGINS?: string;
  /** 直连 Helper 后端 API 前缀，如 http://127.0.0.1:8000/api（不设置则用相对路径 /api 走 Vite 代理） */
  readonly VITE_API_BASE?: string;
}
