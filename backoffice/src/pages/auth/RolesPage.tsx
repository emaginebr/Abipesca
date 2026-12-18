import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { authService } from '../../Services/authService';
import type { RoleInfo } from '../../types/auth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { getApiErrorMessage } from '../../lib/apiError';
import { Card, CardContent } from '../../components/ui/Card';
import { Modal, ModalClose, ModalContent, ModalHeader, ModalTitle } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { ActionButton, PageSpinner, TextField } from '../../components/auth/FormControls';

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
    <div className="container mx-auto px-4">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brand-navy dark:text-white">{t('roles.title')}</h1>
          <p className="mt-2 text-gray-600 dark:text-slate-400">{t('roles.description')}</p>
        </div>
        <ActionButton onClick={openCreate}>
          <Plus className="w-4 h-4" />
          {t('roles.createNew')}
        </ActionButton>
      </div>

      <Card className="pt-5 dark:bg-slate-900 dark:border-slate-800">
        <CardContent>
          {loading ? (
            <PageSpinner />
          ) : roles.length === 0 ? (
            <div className="py-12 text-center text-gray-500 dark:text-slate-400">
              <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-gray-300 dark:text-slate-600" />
              {t('roles.noRoles')}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-slate-800">
              {roles.map((role) => (
                <li key={role.roleId} className="flex items-center justify-between gap-4 py-3">
                  <button
                    type="button"
                    onClick={() => openEdit(role)}
                    className="flex items-center gap-3 text-left min-w-0 group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-brand-blue/10 text-brand-blue flex items-center justify-center flex-shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-navy dark:text-slate-100 group-hover:text-brand-blue truncate">
                        {role.name}
                      </p>
                      <p className="font-mono text-xs text-gray-500 dark:text-slate-400 truncate">{role.slug}</p>
                    </div>
                  </button>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(role)}
                      className="p-2 rounded-md text-gray-500 hover:text-brand-blue hover:bg-brand-blue/10 dark:text-slate-400"
                      aria-label={t('roles.editRole')}
                      title={t('roles.editRole')}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleToDelete(role)}
                      className="p-2 rounded-md text-gray-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:bg-red-900/20"
                      aria-label={t('common.delete')}
                      title={t('common.delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Modal open={modalMode !== null} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <ModalContent className="max-w-lg">
          <ModalHeader className="flex flex-row items-center justify-between">
            <ModalTitle>{modalMode === 'create' ? t('roles.createNew') : t('roles.editRole')}</ModalTitle>
            <ModalClose asChild>
              <button className="text-gray-500 hover:text-gray-700 transition-colors" aria-label={t('common.cancel')}>
                <X className="w-5 h-5" />
              </button>
            </ModalClose>
          </ModalHeader>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
            <div className="flex justify-end gap-2 pt-2">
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
