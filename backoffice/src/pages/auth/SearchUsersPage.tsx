import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Inbox, Loader2, Pencil, Search, Users } from 'lucide-react';
import { authService } from '../../Services/authService';
import type { PagedResult, UserInfo } from '../../types/auth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { ActionButton, inputClass } from '../../components/auth/FormControls';
import { buttonVariants } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StateBlock } from '../../components/ui/StateBlock';
import { PageHeader } from '../../components/PageHeader';

const PAGE_SIZE = 20;

export default function SearchUsersPage() {
  const navigate = useNavigate();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PagedResult<UserInfo> | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authService.searchUsers({ search, page, pageSize: PAGE_SIZE });
      setResult(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [search, page, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleEdit = (user: UserInfo) => {
    navigate(`${ROUTES.USER_EDIT}?userId=${user.userId}`);
  };

  const totalPages = result ? Math.max(1, Math.ceil(result.total / (result.pageSize || PAGE_SIZE))) : 1;
  const users = result?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={t('searchUsers.title')}
        description={t('searchUsers.description')}
        icon={<Users />}
      />

      <Card className="overflow-hidden">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row md:p-6">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              className={cn(inputClass, 'pl-11')}
              placeholder={t('searchUsers.searchPlaceholder')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label={t('searchUsers.search')}
            />
          </div>
          <ActionButton type="submit" className="min-h-12">
            {t('searchUsers.search')}
          </ActionButton>
        </form>

        {loading && !result ? (
          <StateBlock icon={<Loader2 className="animate-spin" />} title={t('searchUsers.loading')} />
        ) : users.length === 0 ? (
          <StateBlock icon={<Inbox />} title={t('searchUsers.noUsers')} />
        ) : (
          <div className={cn('overflow-x-auto transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t('searchUsers.colName')}</th>
                  <th scope="col" className="hidden md:table-cell">{t('searchUsers.colEmail')}</th>
                  <th scope="col">{t('searchUsers.colProfile')}</th>
                  <th scope="col">{t('searchUsers.colStatus')}</th>
                  <th scope="col" className="text-right">{t('searchUsers.colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.userId} className="cursor-pointer" onClick={() => handleEdit(user)}>
                    <td className="min-w-[14rem]">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-navy text-base font-semibold text-white"
                          aria-hidden="true"
                        >
                          {(user.name || user.email).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <span className="block break-words text-base font-medium text-foreground">{user.name}</span>
                          <span className="block break-all text-xs text-muted-foreground md:hidden">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="hidden break-all text-muted-foreground md:table-cell">{user.email}</td>
                    <td>
                      <span
                        className={cn(
                          'badge-status',
                          user.isAdmin
                            ? 'bg-brand-gold-soft text-brand-gold-ink dark:bg-brand-gold/10 dark:text-brand-gold'
                            : 'bg-accent-soft text-primary'
                        )}
                      >
                        {user.isAdmin ? t('auth.admin') : t('auth.user')}
                      </span>
                    </td>
                    <td>
                      <span className={cn('badge-status', user.isActive ? 'badge-published' : 'badge-draft')}>
                        <span className="badge-dot" aria-hidden="true" />
                        {user.isActive ? t('auth.active') : t('auth.inactive')}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(user);
                        }}
                        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                        title={t('searchUsers.edit')}
                        aria-label={`${t('searchUsers.edit')}: ${user.name}`}
                      >
                        <Pencil className="h-5 w-5" aria-hidden="true" />
                        <span className="hidden sm:inline">{t('searchUsers.edit')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result && result.total > 0 && (
          <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted-foreground">
              {t('searchUsers.pageOf', { page: result.page, totalPages, total: result.total })}
            </span>
            <div className="flex gap-2">
              <ActionButton
                variant="secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                aria-label={t('common.previous')}
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                <span className="hidden sm:inline">{t('common.previous')}</span>
              </ActionButton>
              <ActionButton
                variant="secondary"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || loading}
                aria-label={t('common.next')}
              >
                <span className="hidden sm:inline">{t('common.next')}</span>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </ActionButton>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
