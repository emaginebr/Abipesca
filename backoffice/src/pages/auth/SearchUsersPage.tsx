import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Pencil, Search, Users } from 'lucide-react';
import { authService } from '../../Services/authService';
import type { PagedResult, UserInfo } from '../../types/auth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/apiError';
import { ActionButton, inputClass } from '../../components/auth/FormControls';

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

  const thClass = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg bg-brand-navy/10 dark:bg-slate-800 flex items-center justify-center">
          <Users className="w-6 h-6 text-brand-navy dark:text-slate-100" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-brand-navy dark:text-white">{t('searchUsers.title')}</h1>
          <p className="text-gray-600 dark:text-slate-400">{t('searchUsers.description')}</p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="search"
            className={`${inputClass} pl-10`}
            placeholder={t('searchUsers.searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label={t('searchUsers.search')}
          />
        </div>
        <ActionButton type="submit">{t('searchUsers.search')}</ActionButton>
      </form>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading && !result ? (
          <div className="p-12 text-center text-gray-500 dark:text-slate-400">{t('searchUsers.loading')}</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-slate-400">{t('searchUsers.noUsers')}</div>
        ) : (
          <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-800/50">
                <tr>
                  <th className={thClass}>{t('searchUsers.colName')}</th>
                  <th className={thClass}>{t('searchUsers.colEmail')}</th>
                  <th className={thClass}>{t('searchUsers.colProfile')}</th>
                  <th className={thClass}>{t('searchUsers.colStatus')}</th>
                  <th className={`${thClass} text-right`}>{t('searchUsers.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {users.map((user) => (
                  <tr
                    key={user.userId}
                    className="hover:bg-brand-blue/5 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                    onClick={() => handleEdit(user)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-navy text-white flex items-center justify-center text-sm font-semibold flex-shrink-0">
                          {(user.name || user.email).charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-brand-navy dark:text-slate-100">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-slate-300 break-all">{user.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          user.isAdmin ? 'bg-brand-orange/10 text-brand-orange' : 'bg-brand-blue/10 text-brand-blue'
                        }`}
                      >
                        {user.isAdmin ? t('auth.admin') : t('auth.user')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          user.isActive
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {user.isActive ? t('auth.active') : t('auth.inactive')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(user);
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-brand-blue hover:bg-brand-blue/10"
                        title={t('searchUsers.edit')}
                      >
                        <Pencil className="w-4 h-4" />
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
          <div className="flex items-center justify-between gap-4 border-t border-gray-200 dark:border-slate-800 px-4 py-3">
            <span className="text-sm text-gray-600 dark:text-slate-400">
              {t('searchUsers.pageOf', { page: result.page, totalPages, total: result.total })}
            </span>
            <div className="flex gap-2">
              <ActionButton
                variant="secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                aria-label={t('common.previous')}
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">{t('common.previous')}</span>
              </ActionButton>
              <ActionButton
                variant="secondary"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || loading}
                aria-label={t('common.next')}
              >
                <span className="hidden sm:inline">{t('common.next')}</span>
                <ChevronRight className="w-4 h-4" />
              </ActionButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
