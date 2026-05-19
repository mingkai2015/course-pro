/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  /** Direct helper API prefix, e.g. http://127.0.0.1:8000/api */
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
