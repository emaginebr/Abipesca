import {
  Bell,
  Calendar,
  FileText,
  Fish,
  Flag,
  Info,
  Megaphone,
  Scale,
  Ship,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';

/**
 * Icon and color keys of the alerts (specs/013-member-alerts/research.md D6). The backend validates
 * the keys; each front maps them to a lucide icon and to a color. The hex values are the same as the
 * app Conecta (app/src/utils/alertVisuals.ts), so the preview in the backoffice matches what members see.
 * Unknown keys fall back to the neutral bell/gray so a key added later never breaks the list.
 */

/** The 12 icon keys, in the order shown by the picker */
export const ALERT_ICON_KEYS = [
  'trending-up',
  'trending-down',
  'flag',
  'scale',
  'calendar',
  'alert-triangle',
  'info',
  'fish',
  'ship',
  'file-text',
  'megaphone',
  'bell',
] as const;
export type AlertIconKey = (typeof ALERT_ICON_KEYS)[number];

/** The 6 color keys, in the order shown by the picker */
export const ALERT_COLOR_KEYS = ['green', 'red', 'navy', 'blue', 'yellow', 'gray'] as const;
export type AlertColorKey = (typeof ALERT_COLOR_KEYS)[number];

export const ALERT_ICONS: Readonly<Record<AlertIconKey, LucideIcon>> = {
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  flag: Flag,
  scale: Scale,
  calendar: Calendar,
  'alert-triangle': TriangleAlert,
  info: Info,
  fish: Fish,
  ship: Ship,
  'file-text': FileText,
  megaphone: Megaphone,
  bell: Bell,
};

/** Colors of the app Conecta palette; `fg` is the readable foreground on top of `hex` */
export const ALERT_COLORS: Readonly<Record<AlertColorKey, { hex: string; fg: string }>> = {
  green: { hex: '#009E7F', fg: '#FFFFFF' },
  red: { hex: '#D7263D', fg: '#FFFFFF' },
  navy: { hex: '#001D35', fg: '#FFFFFF' },
  blue: { hex: '#004E7C', fg: '#FFFFFF' },
  yellow: { hex: '#FFC72C', fg: '#001D35' },
  gray: { hex: '#6B7280', fg: '#FFFFFF' },
};

/** i18n key (admin namespace) of each icon / color label */
export const alertIconLabelKey = (key: string) => `alerts.icons.${key}`;
export const alertColorLabelKey = (key: string) => `alerts.colors.${key}`;

/** Defaults of a new alert */
export const DEFAULT_ALERT_ICON: AlertIconKey = 'bell';
export const DEFAULT_ALERT_COLOR: AlertColorKey = 'navy';

export const FALLBACK_ICON: LucideIcon = Bell;
export const FALLBACK_COLOR = { hex: '#6B7280', fg: '#FFFFFF' } as const;

export const isAlertIconKey = (key: string | null | undefined): key is AlertIconKey =>
  typeof key === 'string' && (ALERT_ICON_KEYS as readonly string[]).includes(key);

export const isAlertColorKey = (key: string | null | undefined): key is AlertColorKey =>
  typeof key === 'string' && (ALERT_COLOR_KEYS as readonly string[]).includes(key);

export interface AlertVisual {
  Icon: LucideIcon;
  hex: string;
  fg: string;
}

/** Icon + colors of an alert; unknown keys fall back to the neutral bell/gray */
export const alertVisual = (icon: string | null | undefined, color: string | null | undefined): AlertVisual => {
  const palette = isAlertColorKey(color) ? ALERT_COLORS[color] : FALLBACK_COLOR;
  return {
    Icon: isAlertIconKey(icon) ? ALERT_ICONS[icon] : FALLBACK_ICON,
    hex: palette.hex,
    fg: palette.fg,
  };
};
