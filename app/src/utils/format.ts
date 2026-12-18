import type { AppLanguage } from '../i18n';

const locale = (lang: AppLanguage): string => (lang === 'en' ? 'en-US' : 'pt-BR');

/** "14 mai 2026" / "May 14, 2026" */
export const formatDate = (iso: string | null, lang: AppLanguage): string => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

/** Eyebrow of today: "quinta-feira · 14 de maio" / "Thursday · May 14" */
export const formatToday = (lang: AppLanguage, now: Date = new Date()): string => {
  const weekday = new Intl.DateTimeFormat(locale(lang), { weekday: 'long' }).format(now);
  const day = new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'long' }).format(now);
  return `${weekday} · ${day}`;
};

/** Estimated reading time (minutes, min. 1) at ~200 words/min */
export const readingMinutes = (htmlOrText: string): number => {
  const words = htmlOrText.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
};

/** Initials for the avatar: "Jairo Gund" → "JG" */
export const initials = (name: string | null | undefined): string => {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
};

/** First name: "Jairo Gund" → "Jairo" */
export const firstName = (name: string | null | undefined): string => (name ?? '').trim().split(/\s+/)[0] ?? '';
