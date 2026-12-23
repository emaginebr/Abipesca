import { useId, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { cn } from '../../lib/utils';
import {
  ALERT_COLOR_KEYS,
  ALERT_COLORS,
  ALERT_ICON_KEYS,
  ALERT_ICONS,
  alertColorLabelKey,
  alertIconLabelKey,
  alertVisual,
} from '../../lib/alertVisuals';
import { AlertKind, type AlertKindValue } from '../../types/alerts';
import { AlertPreview } from './AlertPreview';

interface AlertIconColorPickerProps {
  icon: string;
  color: string;
  onIconChange: (icon: string) => void;
  onColorChange: (color: string) => void;
  /** Message and kind used by the live preview */
  message: string;
  kind?: AlertKindValue;
  /** Category title shown on the preview (feature 014); null/omitted = no category */
  categoryTitle?: string | null;
  disabled?: boolean;
  iconError?: string | null;
  colorError?: string | null;
  /** Hides the preview (when the parent renders it elsewhere) */
  showPreview?: boolean;
}

/** Arrow-key navigation inside a radiogroup (roving focus). */
function handleRadioKeys(event: KeyboardEvent<HTMLDivElement>, keys: readonly string[], current: string, select: (k: string) => void, columns: number) {
  const index = Math.max(0, keys.indexOf(current));
  const delta: Record<string, number> = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ArrowDown: columns,
    ArrowUp: -columns,
  };
  let next: number | null = null;
  if (event.key in delta) next = (index + (delta[event.key] ?? 0) + keys.length) % keys.length;
  if (event.key === 'Home') next = 0;
  if (event.key === 'End') next = keys.length - 1;
  if (next === null) return;
  event.preventDefault();
  const key = keys[next];
  if (key === undefined) return;
  select(key);
  const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]');
  buttons[next]?.focus();
}

/**
 * Picker of the alert icon (grid of the 12 icons) and color (6 swatches) with a live preview of
 * how the alert looks in the app Conecta. Keys are the fixed catalog of research D6.
 */
export function AlertIconColorPicker({
  icon,
  color,
  onIconChange,
  onColorChange,
  message,
  kind = AlertKind.Standalone,
  categoryTitle = null,
  disabled = false,
  iconError,
  colorError,
  showPreview = true,
}: AlertIconColorPickerProps) {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const iconLabelId = useId();
  const colorLabelId = useId();
  const { hex: selectedHex } = alertVisual(icon, color);

  return (
    <div className={cn('grid gap-6', showPreview && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]')}>
      <div className="space-y-5">
        {/* Icons */}
        <div>
          <p id={iconLabelId} className="mb-2 block text-base font-medium text-foreground">
            {t('alerts.fieldIcon')}
          </p>
          <div
            role="radiogroup"
            aria-labelledby={iconLabelId}
            aria-invalid={iconError ? true : undefined}
            className="grid grid-cols-6 gap-2"
            onKeyDown={(e) => !disabled && handleRadioKeys(e, ALERT_ICON_KEYS, icon, onIconChange, 6)}
          >
            {ALERT_ICON_KEYS.map((key) => {
              const Icon = ALERT_ICONS[key];
              const selected = key === icon;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={t(alertIconLabelKey(key))}
                  title={t(alertIconLabelKey(key))}
                  tabIndex={selected || (!ALERT_ICON_KEYS.some((k) => k === icon) && key === ALERT_ICON_KEYS[0]) ? 0 : -1}
                  disabled={disabled}
                  onClick={() => onIconChange(key)}
                  className={cn(
                    'group relative flex aspect-square min-h-11 items-center justify-center rounded-lg border-[1.5px] transition-all',
                    'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                    selected
                      ? 'border-transparent shadow-sm'
                      : 'border-input bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground',
                  )}
                  style={selected ? { backgroundColor: `${selectedHex}1F`, boxShadow: `inset 0 0 0 2px ${selectedHex}`, color: selectedHex } : undefined}
                >
                  <Icon className="h-5 w-5" strokeWidth={selected ? 2.2 : 1.8} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {iconError && <p className="mt-1.5 text-sm text-destructive" role="alert">{iconError}</p>}
        </div>

        {/* Colors */}
        <div>
          <p id={colorLabelId} className="mb-2 block text-base font-medium text-foreground">
            {t('alerts.fieldColor')}
          </p>
          <div
            role="radiogroup"
            aria-labelledby={colorLabelId}
            aria-invalid={colorError ? true : undefined}
            className="flex flex-wrap gap-3"
            onKeyDown={(e) => !disabled && handleRadioKeys(e, ALERT_COLOR_KEYS, color, onColorChange, 1)}
          >
            {ALERT_COLOR_KEYS.map((key) => {
              const { hex, fg } = ALERT_COLORS[key];
              const selected = key === color;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={t(alertColorLabelKey(key))}
                  title={t(alertColorLabelKey(key))}
                  tabIndex={selected || (!ALERT_COLOR_KEYS.some((k) => k === color) && key === ALERT_COLOR_KEYS[0]) ? 0 : -1}
                  disabled={disabled}
                  onClick={() => onColorChange(key)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg p-1 transition-transform',
                    'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                    !selected && !disabled && 'hover:-translate-y-0.5',
                  )}
                >
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: hex,
                      boxShadow: selected
                        ? `0 0 0 3px hsl(var(--card)), 0 0 0 5px ${hex}`
                        : 'inset 0 0 0 1px rgba(0,0,0,0.08)',
                    }}
                    aria-hidden="true"
                  >
                    {selected && <Check className="h-5 w-5" style={{ color: fg }} strokeWidth={3} />}
                  </span>
                  <span className={cn('text-xs', selected ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                    {t(alertColorLabelKey(key))}
                  </span>
                </button>
              );
            })}
          </div>
          {colorError && <p className="mt-1.5 text-sm text-destructive" role="alert">{colorError}</p>}
        </div>
      </div>

      {showPreview && <AlertPreview kind={kind} message={message} icon={icon} color={color} categoryTitle={categoryTitle} />}
    </div>
  );
}
