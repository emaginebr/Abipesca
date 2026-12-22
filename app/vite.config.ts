/**
 * ABIPESCA Conecta — standalone PWA project (app/), served at /app.
 * The backoffice (backoffice/, served at /backoffice) is an independent project.
 *
 * Output: app/dist/ with index.html, manifest.webmanifest, sw.js.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import { VitePWA } from 'vite-plugin-pwa';

const BASE = '/app/';
/** Project root (app/), independent of the directory the command runs from */
const ROOT = fileURLToPath(new URL('.', import.meta.url));

/** System bars color (prototype surface: bege-claro) */
const THEME_COLOR = '#F3F1E6';
/** Splash color (prototype splash: verde ABIPESCA) */
const BACKGROUND_COLOR = '#009E7F';

/** `version` from package.json: last resort when there is no VITE_APP_VERSION nor git tag */
const readPackageVersion = (): string => {
  try {
    const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version?: string };
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
};

/** GitVersion tag (vX.Y.Z): nearest to HEAD or, without one, the highest in the repo. Null without git. */
const readGitTagVersion = (): string | null => {
  const run = (command: string): string => {
    try {
      return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      return '';
    }
  };
  const nearest = run('git describe --tags --abbrev=0 --match "v[0-9]*"');
  if (nearest) return nearest;
  return run('git tag --list "v[0-9]*" --sort=-v:refname').split(/\r?\n/)[0] || null;
};

export default defineConfig(({ mode }) => {
  // loadEnv also reads process.env (CI/Docker pass VITE_APP_VERSION)
  const env = loadEnv(mode, ROOT, 'VITE_');
  const appVersion = (env.VITE_APP_VERSION || readGitTagVersion() || readPackageVersion()).trim().replace(/^v/i, '');

  return {
    root: ROOT,
    base: BASE,
    // Fonts, illustrations, logos and icons (app/public, served at /app/...)
    publicDir: fileURLToPath(new URL('./public', import.meta.url)),
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    css: {
      postcss: {
        plugins: [tailwindcss({ config: fileURLToPath(new URL('./tailwind.config.js', import.meta.url)) }), autoprefixer],
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      outDir: fileURLToPath(new URL('./dist', import.meta.url)),
      emptyOutDir: true,
      sourcemap: false,
    },
    plugins: [
      react(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        strategies: 'generateSW',
        devOptions: { enabled: false },
        // PNG icons from publicDir enter through globPatterns (avoids duplicated precache entries)
        includeManifestIcons: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2,ttf}'],
          globIgnores: ['**/node_modules/**/*', 'OFL*.txt'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          navigateFallback: `${BASE}index.html`,
          // Only app navigations are answered by the SW; backend, backoffice and legacy /admin never are
          navigateFallbackAllowlist: [/^\/app(\/|$)/],
          navigateFallbackDenylist: [/^\/api\//, /^\/backoffice(\/|$)/, /^\/admin(\/|$)/, /^\/health/, /^\/healthz/, /^\/swagger/],
          cleanupOutdatedCaches: true,
          // Web Push handlers (push + notificationclick), resolved next to sw.js → /app/push-sw.js
          // (specs/013-member-alerts research D7). The API is still never cached by the SW.
          importScripts: ['push-sw.js'],
        },
        manifest: {
          id: BASE,
          name: 'ABIPESCA Conecta',
          short_name: 'Conecta',
          description: 'Notícias do setor pesqueiro para associados da ABIPESCA.',
          lang: 'pt-BR',
          dir: 'ltr',
          start_url: BASE,
          scope: BASE,
          display: 'standalone',
          display_override: ['standalone'],
          orientation: 'portrait',
          theme_color: THEME_COLOR,
          background_color: BACKGROUND_COLOR,
          categories: ['news', 'business'],
          icons: [
            { src: `${BASE}icons/icon-any-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${BASE}icons/icon-any-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: `${BASE}icons/icon-maskable-192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: `${BASE}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
    ],
  };
});
