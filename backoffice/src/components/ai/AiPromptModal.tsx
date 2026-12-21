import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Sparkles } from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from '../ui/Modal';

export const AI_PROMPT_MIN = 3;
export const AI_PROMPT_MAX = 2000;

interface AiPromptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  placeholder: string;
  submitLabel: string;
  remaining: number;
  busy: boolean;
  /** Empty prompt allowed (e.g. review instructions are optional). */
  optional?: boolean;
  onSubmit: (prompt: string) => void | Promise<void>;
  children?: ReactNode;
}

/** Prompt dialog shared by the AI actions (article, image, review). Closing is blocked while busy. */
export function AiPromptModal({
  open,
  onOpenChange,
  title,
  description,
  placeholder,
  submitLabel,
  remaining,
  busy,
  optional = false,
  onSubmit,
  children,
}: AiPromptModalProps) {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [prompt, setPrompt] = useState('');

  useEffect(() => {
    if (open) setPrompt('');
  }, [open]);

  const trimmed = prompt.trim();
  const valid = optional ? trimmed.length <= AI_PROMPT_MAX : trimmed.length >= AI_PROMPT_MIN && trimmed.length <= AI_PROMPT_MAX;

  return (
    <Modal open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
      <ModalContent className="max-w-lg">
        <ModalHeader>
          <ModalTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-orange" />
            {title}
          </ModalTitle>
          <ModalDescription>{description}</ModalDescription>
        </ModalHeader>
        <form
          onSubmit={(e) => { e.preventDefault(); if (valid && !busy) onSubmit(trimmed); }}
          className="space-y-3"
        >
          <textarea
            rows={5}
            value={prompt}
            maxLength={AI_PROMPT_MAX}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={placeholder}
            disabled={busy}
            autoFocus
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue disabled:opacity-60"
          />
          {children}
          <p className="text-xs text-gray-500">
            {t('ai.remaining', { count: remaining })} · {t('ai.reviewWarning')}
          </p>
          <ModalFooter>
            <ModalClose asChild>
              <button
                type="button"
                disabled={busy}
                className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50 transition-colors"
              >
                {t('common.cancel')}
              </button>
            </ModalClose>
            <button
              type="submit"
              disabled={!valid || busy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {busy ? t('ai.generating') : submitLabel}
            </button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
