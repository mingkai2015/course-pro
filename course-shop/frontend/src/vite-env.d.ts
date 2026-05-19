/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 助手 iframe 的 origin（须能打开 /widget）。不设时开发环境会用「当前访问商城的协议+主机名+:5174」 */
  readonly VITE_HELPER_ORIGIN?: string;
}
