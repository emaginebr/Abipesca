/** URL of a file in app/public (served under the /app/ base). */
export const asset = (path: string): string => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

/** Illustrations of the prototype, used as covers when an article has no image. */
export const ILLUSTRATIONS = [
  'illustrations/illust-legislation.webp',
  'illustrations/illust-cold-chain.webp',
  'illustrations/illust-fisherman.webp',
  'illustrations/illust-fish-farm.webp',
  'illustrations/illust-industry.webp',
  'illustrations/illust-net.webp',
  'illustrations/illust-aquaculture.webp',
  'illustrations/illust-sardines.webp',
] as const;

/** Stable illustration for a key (slug/id), so the same article always gets the same picture. */
export const illustrationFor = (key: string | number): string => {
  const text = String(key);
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return asset(ILLUSTRATIONS[hash % ILLUSTRATIONS.length] ?? ILLUSTRATIONS[0]);
};

export const LOGO_COLOR = 'logos/logo-color.png';
export const LOGO_NEGATIVE = 'logos/logo-negative.png';
