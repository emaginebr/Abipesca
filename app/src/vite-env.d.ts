/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />
/// <reference types="vite-plugin-pwa/info" />

interface ImportMetaEnv {
  /** Base URL of the Abipesca API (default /api/abipesca) */
  readonly VITE_API_URL?: string;
  /** App version (GitVersion); falls back to the git tag / package.json version */
  readonly VITE_APP_VERSION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** App version without the "v" (define from vite.config.ts / vitest.config.ts) */
declare const __APP_VERSION__: string;
