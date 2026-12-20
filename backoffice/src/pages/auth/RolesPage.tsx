import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Loader2, Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { authService } from '../../Services/authService';
import type { RoleInfo } from '../../types/auth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { getApiErrorMessage } from '../../lib/apiError';
import { cn } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { Modal, ModalClose, ModalContent, ModalHeader, ModalTitle } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { buttonVariants } from '../../components/ui/Button';
import { StateBlock } from '../../components/ui/StateBlock';
import { PageHeader } from '../../components/PageHeader';
import { ActionButton, TextField } from '../../components/auth/FormControls';

type ModalMode = 'create' | 'edit' | null;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export default function RolesPage() {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selectedRole, setSelectedRole] = useState<RoleInfo | null>(null);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [formErrors, setFormErrors] = useState<{ slug?: string; name?: string }>({});
  const [saving, setSaving] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<RoleInfo | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authService.listRoles();
      setRoles([...data].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const openCreate = () => {
    setSelectedRole(null);
    setSlug('');
    setName('');
    setFormErrors({});
    setModalMode('create');
  };

  const openEdit = (role: RoleInfo) => {
    setSelectedRole(role);
    setSlug(role.slug);
    setName(role.name);
    setFormErrors({});
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setSelectedRole(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const s = slug.trim();
    const n = name.trim();
    const found: { slug?: string; name?: string } = {};
    if (!SLUG_REGEX.test(s)) found.slug = t('roles.slugInvalid');
    if (!n) found.name = t('roles.nameRequired');
    setFormErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      if (modalMode === 'edit' && selectedRole) {
        const saved = await authService.updateRole(selectedRole.roleId, { slug: s, name: n });
        toast.success(t('roles.updatedSuccess', { name: saved.name }));
      } else {
        const saved = await authService.createRole({ slug: s, name: n });
        toast.success(t('roles.createdSuccess', { name: saved.name }));
      }
      closeModal();
      await loadRoles();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!roleToDelete) return;
    setDeleting(true);
    try {
      await authService.deleteRole(roleToDelete.roleId);
      toast.success(t('roles.deletedSuccess'));
      setRoles((prev) => prev.filter((r) => r.roleId !== roleToDelete.roleId));
      setRoleToDelete(null);
    } catch (err) {
      toast.error(t('roles.deleteError', { message: getApiErrorMessage(err, t) }));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t('roles.title')}
        description={t('roles.description')}
        icon={<ShieldCheck />}
        actions={
          <ActionButton onClick={openCreate}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            {t('roles.createNew')}
          </ActionButton>
        }
      />

      <Card className="overflow-hidden">
        {loading ? (
          <StateBlock icon={<Loader2 className="animate-spin" />} title={t('common.loading')} />
        ) : roles.length === 0 ? (
          <StateBlock icon={<ShieldCheck />} title={t('roles.noRoles')} />
        ) : (
          <ul className="divide-y divide-border">
            {roles.map((role) => (
              <li
                key={role.roleId}
                className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-accent-soft/60"
              >
                <button
                  type="button"
                  onClick={() => openEdit(role)}
                  className="group flex min-w-0 items-center gap-3 rounded-md text-left"
                >
                  <div
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary"
                    aria-hidden="true"
                  >
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-foreground group-hover:text-primary">
                      {role.name}
                    </p>
                    <p className="truncate font-mono text-sm text-muted-foreground">{role.slug}</p>
                  </div>
                </button>
                <div className="flex flex-shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(role)}
                    className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                    aria-label={`${t('roles.editRole')}: ${role.name}`}
                    title={t('roles.editRole')}
                  >
                    <Pencil className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoleToDelete(role)}
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'icon' }),
                      'text-destructive hover:bg-destructive/10 hover:text-destructive'
                    )}
                    aria-label={`${t('common.delete')}: ${role.name}`}
                    title={t('common.delete')}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={modalMode !== null} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <ModalContent className="max-w-lg">
          <ModalHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
            <ModalTitle>{modalMode === 'create' ? t('roles.createNew') : t('roles.editRole')}</ModalTitle>
            <ModalClose asChild>
              <button
                type="button"
                className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), '-mr-2 -mt-2')}
                aria-label={t('common.cancel')}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </ModalClose>
          </ModalHeader>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <TextField
              label={t('roles.name')}
              placeholder={t('roles.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={formErrors.name}
              autoFocus
            />
            <TextField
              label={t('roles.slug')}
              placeholder={t('roles.slugPlaceholder')}
              hint={t('roles.slugHint')}
              className="font-mono"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              error={formErrors.slug}
            />
            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <ActionButton variant="secondary" onClick={closeModal} disabled={saving}>
                {t('common.cancel')}
              </ActionButton>
              <ActionButton type="submit" loading={saving} loadingText={t('common.loading')}>
                {modalMode === 'create' ? t('common.create') : t('common.save')}
              </ActionButton>
            </div>
          </form>
        </ModalContent>
      </Modal>

      <ConfirmModal
        open={roleToDelete !== null}
        onOpenChange={(open) => { if (!open) setRoleToDelete(null); }}
        onConfirm={handleDelete}
        title={t('roles.deleteTitle')}
        description={t('roles.deleteDescription', { name: roleToDelete?.name ?? '' })}
        confirmLabel={t('common.delete')}
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
