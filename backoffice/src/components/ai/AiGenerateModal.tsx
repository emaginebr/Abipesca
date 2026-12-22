import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Sparkles } from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { cn } from '../../lib/utils';
import { useNewsArticles } from '../../hooks/useNewsArticles';
import type { AiArticleResult, AiStatusInfo } from '../../types/news';
import { Button } from '../ui/Button';
import { checkboxClass, hintClass, inputClass, labelClass } from '../auth/FormControls';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from '../ui/Modal';
import { getAiErrorMessage } from './aiError';

export const AI_PROMPT_MIN = 3;
export const AI_PROMPT_MAX = 2000;

interface AiGenerateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Availability and remaining quotas (from useAiStatus). */
  status: AiStatusInfo;
  /** Called after every attempt (success or failure) so the quotas shown stay current. */
  onAttempted?: () => void;
  /** Receives the proposal; the modal closes itself afterwards. Nothing is saved by the backend. */
  onGenerated: (result: AiArticleResult) => void;
}

/**
 * Single AI entry point: one prompt → full article proposal (title, slug, summary, content,
 * category, tags) and, optionally, a cover image. Closing is blocked while generating.
 */
export function AiGenerateModal({ open, onOpenChange, status, onAttempted, onGenerated }: AiGenerateModalProps) {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { generateArticle } = useNewsArticles();
  const promptId = useId();
  const coverId = useId();

  const [prompt, setPrompt] = useState('');
  const [withCover, setWithCover] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPrompt('');
      setError(null);
    }
  }, [open]);

  const coverAvailable = status.imageEnabled && status.imageRemaining > 0;
  const trimmed = prompt.trim();
  const valid = trimmed.length >= AI_PROMPT_MIN && trimmed.length <= AI_PROMPT_MAX;

  const handleSubmit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await generateArticle(trimmed, withCover && coverAvailable);
      onGenerated(result);
      onOpenChange(false);
    } catch (err) {
      setError(getAiErrorMessage(err, t));
    } finally {
      setBusy(false);
      onAttempted?.();
    }
  };

  return (
    <Modal open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
      <ModalContent
        className="max-w-xl"
        onEscapeKeyDown={(e) => { if (busy) e.preventDefault(); }}
        onPointerDownOutside={(e) => { if (busy) e.preventDefault(); }}
      >
        <ModalHeader>
          <ModalTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-orange" aria-hidden="true" />
            {t('ai.generateArticleTitle')}
          </ModalTitle>
          <ModalDescription>{t('ai.generateArticleDescription')}</ModalDescription>
        </ModalHeader>

        <form
          onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
          className="space-y-4"
          aria-busy={busy || undefined}
        >
          <div>
            <label htmlFor={promptId} className={labelClass}>{t('ai.promptLabel')}</label>
            <textarea
              id={promptId}
              rows={6}
              value={prompt}
              maxLength={AI_PROMPT_MAX}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t('ai.generateArticlePlaceholder')}
              disabled={busy}
              autoFocus
              className={cn(inputClass, 'resize-y')}
            />
            <p className={cn(hintClass, 'mt-1.5 text-right')}>{prompt.length}/{AI_PROMPT_MAX}</p>
          </div>

          <div>
            <label
              htmlFor={coverId}
              className={cn(
                'flex items-center gap-3 text-base text-foreground',
                coverAvailable && !busy ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
              )}
            >
              <input
                id={coverId}
                type="checkbox"
                checked={withCover && coverAvailable}
                onChange={(e) => setWithCover(e.target.checked)}
                disabled={!coverAvailable || busy}
                className={checkboxClass}
              />
              {t('ai.withCover')}
            </label>
            {!coverAvailable && (
              <p className={cn(hintClass, 'mt-1.5 pl-8')}>{t('ai.withCoverDisabled')}</p>
            )}
          </div>

          <div className="rounded-lg border border-border bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
            <p>
              {t('ai.remainingText', { count: status.textRemaining })}
              {status.imageEnabled && <> · {t('ai.remainingImage', { count: status.imageRemaining })}</>}
            </p>
            <p className="mt-1">{t('ai.reviewWarning')}</p>
          </div>

          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <ModalFooter>
            <ModalClose asChild>
              <Button variant="secondary" disabled={busy}>
                {t('common.cancel')}
              </Button>
            </ModalClose>
            <Button type="submit" disabled={!valid} loading={busy} loadingText={t('ai.generating')}>
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              {t('ai.generate')}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
