import { useTranslation } from 'react-i18next';
import ReactQuill from 'react-quill-new';
import { Check, Sparkles } from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import type { AiReviewResult } from '../../types/news';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from '../ui/Modal';

interface AiReviewModalProps {
  proposal: AiReviewResult | null;
  onDiscard: () => void;
  onAccept: (proposal: AiReviewResult) => void;
}

/** Shows the AI review proposal (sanitized by the backend). Accepting only fills the form; saving stays manual. */
export function AiReviewModal({ proposal, onDiscard, onAccept }: AiReviewModalProps) {
  const { t } = useTranslation(ADMIN_NAMESPACE);

  return (
    <Modal open={proposal !== null} onOpenChange={(open) => { if (!open) onDiscard(); }}>
      <ModalContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <ModalHeader>
          <ModalTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-orange" />
            {t('ai.reviewProposalTitle')}
          </ModalTitle>
          <ModalDescription>{t('ai.reviewProposalDescription')}</ModalDescription>
        </ModalHeader>
        {proposal && (
          <div className="space-y-4">
            <div>
              <span className="mb-1 block text-xs font-semibold uppercase text-gray-500">{t('articles.fieldTitle')}</span>
              <p className="text-sm font-medium text-gray-900">{proposal.title}</p>
            </div>
            {proposal.summary && (
              <div>
                <span className="mb-1 block text-xs font-semibold uppercase text-gray-500">{t('articles.fieldSummary')}</span>
                <p className="text-sm text-gray-700">{proposal.summary}</p>
              </div>
            )}
            <div>
              <span className="mb-1 block text-xs font-semibold uppercase text-gray-500">{t('articles.fieldContent')}</span>
              <div className="rounded-lg border border-gray-200 [&_.ql-container]:border-0 [&_.ql-editor]:max-h-[40vh]">
                <ReactQuill theme="snow" value={proposal.content} readOnly modules={{ toolbar: false }} />
              </div>
            </div>
          </div>
        )}
        <ModalFooter>
          <ModalClose asChild>
            <button
              type="button"
              className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors"
            >
              {t('ai.discard')}
            </button>
          </ModalClose>
          <button
            type="button"
            onClick={() => proposal && onAccept(proposal)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 transition-colors"
          >
            <Check className="h-4 w-4" />
            {t('ai.accept')}
          </button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
