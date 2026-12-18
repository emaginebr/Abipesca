/** App version from the build (vite.app.config.ts → __APP_VERSION__), without the "v" */
export const APP_VERSION: string =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '0.0.0';

/** Version formatted for display: "v1.4.2" */
export const APP_VERSION_LABEL = `v${APP_VERSION}`;
