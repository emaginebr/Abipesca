import { useState, useRef, useEffect, useId, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useLanguage, LANGUAGES } from '../Contexts/LanguageContext';
import { ADMIN_NAMESPACE } from '../i18n';
import { cn } from '../lib/utils';

export function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const languageLabels: Record<string, string> = {
    pt: t('language.portuguese'),
    en: t('language.english'),
  };

  const focusItem = (index: number) => {
    const nodes = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]');
    if (!nodes || nodes.length === 0) return;
    nodes[(index + nodes.length) % nodes.length]?.focus();
  };

  const handleButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      window.requestAnimationFrame(() => focusItem(0));
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
    const current = nodes.findIndex((node) => node === document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(current + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusItem(current - 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        onKeyDown={handleButtonKeyDown}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-label={languageLabels[currentLang.code]}
        className="flex min-h-11 items-center gap-1.5 rounded-md px-3 text-base font-medium text-foreground/80 transition-colors hover:bg-accent-soft hover:text-primary"
      >
        <Globe className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline" aria-hidden="true">{currentLang.flag}</span>
        <ChevronDown
          className={cn('h-4 w-4 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 z-50 mt-2 w-52 rounded-lg border border-border bg-popover p-1.5 shadow-brand-2"
        >
          {LANGUAGES.map((lang) => {
            const selected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setLanguage(lang.code);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full min-h-11 items-center gap-3 rounded-md px-3 text-base transition-colors',
                  selected
                    ? 'bg-accent-soft font-medium text-primary'
                    : 'text-popover-foreground hover:bg-accent-soft hover:text-primary'
                )}
              >
                <span className="text-lg" aria-hidden="true">{lang.flag}</span>
                <span>{languageLabels[lang.code]}</span>
                {selected && <Check className="ml-auto h-5 w-5" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
