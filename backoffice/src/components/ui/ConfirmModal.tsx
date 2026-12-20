import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
  ModalClose,
} from "./Modal";
import { Button, type ButtonVariant } from "./Button";
import { cn } from "../../lib/utils";

type ConfirmVariant = "danger" | "warning" | "default";

interface ConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  loading?: boolean;
}

const confirmButtonVariant: Record<ConfirmVariant, ButtonVariant> = {
  danger: "danger",
  warning: "primary",
  default: "primary",
};

const iconTileClass: Record<Exclude<ConfirmVariant, "default">, string> = {
  danger: "bg-destructive/10 text-destructive",
  warning: "bg-brand-gold-soft text-brand-gold-ink",
};

export function ConfirmModal({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "default",
  loading = false,
}: ConfirmModalProps) {
  const { t } = useTranslation(ADMIN_NAMESPACE);

  const resolvedConfirmLabel = confirmLabel ?? t('common.confirm');
  const resolvedCancelLabel = cancelLabel ?? t('common.cancel');

  const handleConfirm = async () => {
    await onConfirm();
    onOpenChange(false);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-md">
        <div className="flex items-start gap-4">
          {variant !== "default" && (
            <span
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
                iconTileClass[variant]
              )}
              aria-hidden="true"
            >
              <AlertTriangle className="h-6 w-6" />
            </span>
          )}
          <ModalHeader className="mb-0 min-w-0">
            <ModalTitle>{title}</ModalTitle>
            {description && (
              <ModalDescription className="break-words">{description}</ModalDescription>
            )}
          </ModalHeader>
        </div>
        <ModalFooter>
          <ModalClose asChild>
            <Button variant="secondary" disabled={loading}>
              {resolvedCancelLabel}
            </Button>
          </ModalClose>
          <Button
            variant={confirmButtonVariant[variant]}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? t('common.loading') : resolvedConfirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
