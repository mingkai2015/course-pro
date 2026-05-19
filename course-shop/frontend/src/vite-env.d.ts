/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Helper iframe origin (must serve /widget). In dev defaults to protocol+hostname+:5174 of the storefront */
  readonly VITE_HELPER_ORIGIN?: string;
}
