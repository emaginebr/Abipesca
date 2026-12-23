import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowLeft,
  BellPlus,
  BellRing,
  ExternalLink,
  FileText,
  Info,
  Link2,
  Loader2,
  Lock,
  MessageSquareText,
  Save,
  Search,
  X,
} from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { useLanguage } from '../../Contexts/LanguageContext';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { DEFAULT_ALERT_COLOR, DEFAULT_ALERT_ICON } from '../../lib/alertVisuals';
import { sanitizeAlertMessage, validateAlert } from '../../lib/alertValidation';
import { AlertApiError, type AlertFieldErrors } from '../../Services/alertService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StateBlock } from '../../components/ui/StateBlock';
import { PageHeader } from '../../components/PageHeader';
import { hintClass, inputClass as baseInputClass, labelClass } from '../../components/auth/FormControls';
import { AlertIconColorPicker } from '../../components/alerts/AlertIconColorPicker';
import { useAlerts } from '../../hooks/useAlerts';
import { useNewsCategories } from '../../hooks/useNewsCategories';
import {
  ALERT_MESSAGE_MAX,
  ALERT_URL_MAX,
  AlertKind,
  AlertSource,
  AlertStatus,
  type AlertInfo,
  type AlertInsertInfo,
  type AlertKindValue,
} from '../../types/alerts';
import type { ArticleSummaryInfo } from '../../types/news';

const ARTICLE_SEARCH_DEBOUNCE_MS = 300;

interface FormState {
  kind: AlertKindValue;
  message: string;
  icon: string;
  color: string;
  articleId: number | null;
  articleTitle: string | null;
  externalUrl: string;
  /** News category; null = "Sem categoria" (feature 014) */
  categoryId: number | null;
}

const EMPTY_FORM: FormState = {
  kind: AlertKind.Standalone,
  message: '',
  icon: DEFAULT_ALERT_ICON,
  color: DEFAULT_ALERT_COLOR,
  articleId: null,
  articleTitle: null,
  externalUrl: '',
  categoryId: null,
};

const formFromAlert = (alert: AlertInfo): FormState => ({
  kind: alert.kind,
  message: alert.message,
  icon: alert.icon,
  color: alert.color,
  articleId: alert.articleId,
  articleTitle: alert.articleTitle,
  externalUrl: alert.externalUrl ?? '',
  categoryId: alert.category?.categoryId ?? null,
});

const KIND_OPTIONS: Array<{ kind: AlertKindValue; icon: typeof MessageSquareText; labelKey: string; hintKey: string }> = [
  { kind: AlertKind.Standalone, icon: MessageSquareText, labelKey: 'alerts.kindStandalone', hintKey: 'alerts.kindStandaloneHint' },
  { kind: AlertKind.Article, icon: FileText, labelKey: 'alerts.kindArticle', hintKey: 'alerts.kindArticleHint' },
  { kind: AlertKind.External, icon: ExternalLink, labelKey: 'alerts.kindExternal', hintKey: 'alerts.kindExternalHint' },
];

/** Create / edit an alert for members (kind, message, icon/color, linked article or external URL). */
export function AlertEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { language } = useLanguage();
  const { getAlert, createAlert, updateAlert, searchPublishedArticles } = useAlerts();
  const { flatTree, loadCategories } = useNewsCategories();
  const kindGroupId = useId();
  /** The editor picked the category by hand: choosing an article no longer suggests its category. */
  const categoryTouchedRef = useRef(false);

  const alertId = id ? Number(id) : null;
  const isEditMode = alertId !== null;

  const [alert, setAlert] = useState<AlertInfo | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loadingAlert, setLoadingAlert] = useState(isEditMode);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<AlertFieldErrors>({});

  // Article picker (published articles only)
  const [articleQuery, setArticleQuery] = useState('');
  const [articleResults, setArticleResults] = useState<ArticleSummaryInfo[]>([]);
  const [articleSearching, setArticleSearching] = useState(false);
  const [articleSearchError, setArticleSearchError] = useState(false);

  /** Alerts created by an article keep kind and article (backend ignores changes to them). */
  const lockedToArticle = alert?.source === AlertSource.Article;
  const isPublished = alert?.status === AlertStatus.Published;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    const errorKey = key === 'articleTitle' ? 'articleId' : key;
    setErrors((prev) => {
      if (!(errorKey in prev)) return prev;
      const next = { ...prev };
      delete next[errorKey as keyof AlertFieldErrors];
      return next;
    });
  };

  const loadAlert = useCallback(async () => {
    if (alertId === null) return;
    setLoadingAlert(true);
    setLoadError(null);
    try {
      const loaded = await getAlert(alertId);
      setAlert(loaded);
      setForm(formFromAlert(loaded));
      // An existing alert already has its category decided: keep it when the article changes
      categoryTouchedRef.current = loaded.category !== null;
    } catch (err) {
      setLoadError(getApiErrorMessage(err, t, 'alerts.failedToLoad'));
    } finally {
      setLoadingAlert(false);
    }
  }, [alertId, getAlert, t]);

  useEffect(() => {
    loadAlert();
  }, [loadAlert]);

  useEffect(() => {
    loadCategories().catch(() => toast.error(t('alerts.categoriesLoadFailed')));
  }, [loadCategories, t]);

  const categoryTitle = (categoryId: number | null): string | null => {
    if (categoryId === null) return null;
    const found = flatTree.find((c) => c.categoryId === categoryId);
    if (found) return found.title;
    return alert?.category?.categoryId === categoryId ? alert.category.title : null;
  };

  const changeCategory = (value: string) => {
    categoryTouchedRef.current = true;
    setField('categoryId', value ? Number(value) : null);
  };

  // Debounced search of published articles while the kind is "Notícia" and none is chosen
  const showArticleSearch = form.kind === AlertKind.Article && form.articleId === null && !lockedToArticle;
  useEffect(() => {
    if (!showArticleSearch) return;
    let cancelled = false;
    const handle = window.setTimeout(() => {
      setArticleSearching(true);
      setArticleSearchError(false);
      searchPublishedArticles(articleQuery)
        .then((items) => { if (!cancelled) setArticleResults(items); })
        .catch(() => { if (!cancelled) { setArticleResults([]); setArticleSearchError(true); } })
        .finally(() => { if (!cancelled) setArticleSearching(false); });
    }, ARTICLE_SEARCH_DEBOUNCE_MS);
    return () => { cancelled = true; window.clearTimeout(handle); };
  }, [articleQuery, showArticleSearch, searchPublishedArticles]);

  const selectArticle = (article: ArticleSummaryInfo) => {
    setForm((prev) => ({
      ...prev,
      articleId: article.articleId,
      articleTitle: article.title,
      // Suggest the title as the message when the editor has not written one yet
      message: prev.message.trim() ? prev.message : sanitizeAlertMessage(article.title).trim().slice(0, ALERT_MESSAGE_MAX),
      // Suggest the article's category while the editor has not chosen one by hand
      categoryId: categoryTouchedRef.current ? prev.categoryId : article.category?.categoryId ?? null,
    }));
    setErrors((prev) => ({ ...prev, articleId: undefined, message: undefined, categoryId: undefined }));
  };

  const clearArticle = () => {
    setForm((prev) => ({ ...prev, articleId: null, articleTitle: null }));
    setArticleQuery('');
  };

  const handleSave = async () => {
    const localErrors = validateAlert(form, t);
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      toast.error(t('alerts.fixErrors'));
      return;
    }

    const payload: AlertInsertInfo = {
      kind: form.kind,
      message: form.message.trim(),
      icon: form.icon,
      color: form.color,
      articleId: form.kind === AlertKind.Article ? form.articleId : null,
      externalUrl: form.kind === AlertKind.External ? form.externalUrl.trim() : null,
      categoryId: form.categoryId,
    };

    setSaving(true);
    setErrors({});
    try {
      if (isEditMode && alertId !== null) {
        const saved = await updateAlert(alertId, payload);
        setAlert(saved);
        setForm(formFromAlert(saved));
        toast.success(t('alerts.updatedSuccess'));
      } else {
        await createAlert(payload);
        toast.success(t('alerts.createdSuccess'));
        navigate(ROUTES.ALERTS);
      }
    } catch (err) {
      if (err instanceof AlertApiError && (err.status === 400 || err.status === 409)) {
        setErrors(err.fieldErrors);
        toast.error(err.message || t('alerts.fixErrors'));
      } else {
        toast.error(getApiErrorMessage(err, t, 'alerts.failedToSave'));
      }
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (hasError: boolean) =>
    cn(baseInputClass, hasError && 'border-destructive focus:border-destructive focus:ring-destructive/15');

  const FieldError = ({ field }: { field: keyof AlertFieldErrors }) => {
    const messages = errors[field];
    if (!messages || messages.length === 0) return null;
    return (
      <div className="mt-1.5 space-y-0.5" role="alert">
        {messages.map((m) => (
          <p key={m} className="flex items-center gap-1.5 text-xs font-medium text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {m}
          </p>
        ))}
      </div>
    );
  };

  const formatDate = (date: string | null) =>
    date
      ? new Date(date).toLocaleString(language === 'pt' ? 'pt-BR' : 'en-US', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        })
      : '—';

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        breadcrumb={
          <button
            type="button"
            onClick={() => navigate(ROUTES.ALERTS)}
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-base font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            {t('alerts.backToAlerts')}
          </button>
        }
        title={isEditMode ? t('alerts.editTitle') : t('alerts.newAlert')}
        description={t('alerts.editPageDescription')}
        icon={isEditMode ? <BellRing /> : <BellPlus />}
        actions={
          alert ? (
            <span className="inline-flex items-center gap-2 text-base text-muted-foreground">
              {t('alerts.tableStatus')}:
              <span className={cn('badge-status', isPublished ? 'badge-published' : 'badge-scheduled')}>
                <span className="badge-dot" aria-hidden="true" />
                {isPublished ? t('alerts.statusPublished') : t('alerts.statusPending')}
              </span>
            </span>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="p-5 md:p-8">
          {loadingAlert && <StateBlock icon={<Loader2 className="animate-spin" />} title={t('alerts.loadingAlert')} />}

          {loadError && !loadingAlert && (
            <StateBlock
              tone="error"
              icon={<AlertCircle />}
              title={t('alerts.errorLoadingAlert')}
              description={loadError}
              action={<Button onClick={loadAlert}>{t('common.tryAgain')}</Button>}
            />
          )}

          {!loadingAlert && !loadError && (
            <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-7" noValidate>
              {isPublished && (
                <div className="flex items-start gap-3 rounded-lg border border-brand-gold/40 bg-brand-gold-soft p-4 text-brand-gold-ink" role="note">
                  <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p className="text-base">
                    {t('alerts.publishedNote', { date: formatDate(alert?.publishedAt ?? null) })}
                  </p>
                </div>
              )}

              {lockedToArticle && (
                <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-4" role="note">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <p className="text-base text-muted-foreground">{t('alerts.lockedNote')}</p>
                </div>
              )}

              {errors.general && errors.general.length > 0 && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4" role="alert">
                  {errors.general.map((m) => <p key={m} className="text-base text-destructive">{m}</p>)}
                </div>
              )}

              {/* Kind */}
              <fieldset>
                <legend id={kindGroupId} className={labelClass}>{t('alerts.fieldKind')}</legend>
                <div role="radiogroup" aria-labelledby={kindGroupId} className="grid gap-3 sm:grid-cols-3">
                  {KIND_OPTIONS.map((option) => {
                    const selected = form.kind === option.kind;
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.kind}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={lockedToArticle && !selected}
                        onClick={() => setField('kind', option.kind)}
                        className={cn(
                          'flex min-h-11 flex-col items-start gap-1.5 rounded-lg border-[1.5px] p-4 text-left transition-colors',
                          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                          'disabled:cursor-not-allowed disabled:opacity-50',
                          selected
                            ? 'border-primary bg-accent-soft'
                            : 'border-input bg-card hover:border-primary/50',
                        )}
                      >
                        <span className={cn('flex items-center gap-2 font-semibold', selected ? 'text-primary' : 'text-foreground')}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                          {t(option.labelKey)}
                        </span>
                        <span className="text-sm text-muted-foreground">{t(option.hintKey)}</span>
                      </button>
                    );
                  })}
                </div>
                <FieldError field="kind" />
              </fieldset>

              {/* Message */}
              <div>
                <label htmlFor="alert-message" className={labelClass}>{t('alerts.fieldMessage')}</label>
                <textarea
                  id="alert-message"
                  rows={2}
                  value={form.message}
                  onChange={(e) => setField('message', sanitizeAlertMessage(e.target.value).slice(0, ALERT_MESSAGE_MAX))}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                  maxLength={ALERT_MESSAGE_MAX}
                  placeholder={t('alerts.messagePlaceholder')}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby="alert-message-count"
                  className={cn(inputClass(Boolean(errors.message)), 'resize-none')}
                />
                <div className="mt-1.5 flex items-start justify-between gap-3">
                  <p className={hintClass}>{t('alerts.messageHint')}</p>
                  <p
                    id="alert-message-count"
                    aria-live="polite"
                    className={cn(
                      hintClass,
                      'shrink-0 tabular-nums',
                      form.message.length >= ALERT_MESSAGE_MAX && 'font-semibold text-brand-gold-ink',
                    )}
                  >
                    {form.message.length}/{ALERT_MESSAGE_MAX}
                  </p>
                </div>
                <FieldError field="message" />
              </div>

              {/* Linked article (kind Notícia) */}
              {form.kind === AlertKind.Article && (
                <div>
                  <label htmlFor="alert-article-search" className={labelClass}>{t('alerts.fieldArticle')}</label>
                  {form.articleId !== null ? (
                    <div className="flex items-center gap-3 rounded-md border-[1.5px] border-input bg-card px-4 py-3">
                      <FileText className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                        {form.articleTitle ?? `#${form.articleId}`}
                      </span>
                      {!lockedToArticle && (
                        <Button type="button" variant="ghost" size="sm" onClick={clearArticle}>
                          <X className="h-4 w-4" aria-hidden="true" />
                          {t('alerts.changeArticle')}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <input
                          id="alert-article-search"
                          type="search"
                          value={articleQuery}
                          onChange={(e) => setArticleQuery(e.target.value)}
                          placeholder={t('alerts.articleSearchPlaceholder')}
                          aria-invalid={Boolean(errors.articleId)}
                          className={cn(inputClass(Boolean(errors.articleId)), 'pl-12')}
                        />
                      </div>
                      <div className="mt-2 overflow-hidden rounded-md border border-border bg-card" aria-busy={articleSearching}>
                        {articleSearching && articleResults.length === 0 ? (
                          <p className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            {t('alerts.articleSearching')}
                          </p>
                        ) : articleSearchError ? (
                          <p className="px-4 py-3 text-sm text-destructive">{t('alerts.articleSearchFailed')}</p>
                        ) : articleResults.length === 0 ? (
                          <p className="px-4 py-3 text-sm text-muted-foreground">{t('alerts.articleNoResults')}</p>
                        ) : (
                          <ul className={cn('divide-y divide-border', articleSearching && 'opacity-60')}>
                            {articleResults.map((a) => (
                              <li key={a.articleId}>
                                <button
                                  type="button"
                                  onClick={() => selectArticle(a)}
                                  className="flex min-h-11 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none"
                                >
                                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                                  <span className="min-w-0 flex-1 truncate text-base text-foreground">{a.title}</span>
                                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(a.publishedAt)}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <p className={cn(hintClass, 'mt-1.5')}>{t('alerts.articleHint')}</p>
                    </>
                  )}
                  <FieldError field="articleId" />
                </div>
              )}

              {/* External URL (kind Externo) */}
              {form.kind === AlertKind.External && (
                <div>
                  <label htmlFor="alert-url" className={labelClass}>{t('alerts.fieldUrl')}</label>
                  <div className="relative">
                    <Link2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input
                      id="alert-url"
                      type="url"
                      inputMode="url"
                      value={form.externalUrl}
                      onChange={(e) => setField('externalUrl', e.target.value)}
                      maxLength={ALERT_URL_MAX}
                      placeholder="https://"
                      aria-invalid={Boolean(errors.externalUrl)}
                      className={cn(inputClass(Boolean(errors.externalUrl)), 'pl-12 font-mono text-sm')}
                    />
                  </div>
                  <p className={cn(hintClass, 'mt-1.5')}>{t('alerts.urlHint')}</p>
                  <FieldError field="externalUrl" />
                </div>
              )}

              {/* Category (optional, news categories) */}
              <div>
                <label htmlFor="alert-category" className={labelClass}>{t('alerts.fieldCategory')}</label>
                <select
                  id="alert-category"
                  value={form.categoryId ?? ''}
                  onChange={(e) => changeCategory(e.target.value)}
                  aria-invalid={Boolean(errors.categoryId)}
                  aria-describedby="alert-category-hint"
                  className={inputClass(Boolean(errors.categoryId))}
                >
                  <option value="">{t('alerts.noCategory')}</option>
                  {flatTree.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {`${'\u00A0\u00A0'.repeat(c.depth)}${c.depth > 0 ? '└ ' : ''}${c.title}`}
                    </option>
                  ))}
                </select>
                <p id="alert-category-hint" className={cn(hintClass, 'mt-1.5')}>
                  {form.kind === AlertKind.Article ? t('alerts.categoryHintArticle') : t('alerts.categoryHint')}
                </p>
                <FieldError field="categoryId" />
              </div>

              {/* Icon + color + live preview */}
              <AlertIconColorPicker
                icon={form.icon}
                color={form.color}
                onIconChange={(value) => setField('icon', value)}
                onColorChange={(value) => setField('color', value)}
                message={form.message}
                kind={form.kind}
                categoryTitle={categoryTitle(form.categoryId)}
                iconError={errors.icon?.[0] ?? null}
                colorError={errors.color?.[0] ?? null}
              />

              {/* Actions */}
              <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-col-reverse gap-3 rounded-b-xl border-t border-border bg-card/95 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-end md:-mx-8 md:-mb-8 md:px-8">
                {!isEditMode && (
                  <p className={cn(hintClass, 'sm:mr-auto')}>{t('alerts.publishNowHint')}</p>
                )}
                <Button type="button" variant="secondary" onClick={() => navigate(ROUTES.ALERTS)} disabled={saving}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" loading={saving}>
                  {isEditMode ? <Save className="h-5 w-5" aria-hidden="true" /> : <BellPlus className="h-5 w-5" aria-hidden="true" />}
                  {isEditMode ? t('alerts.save') : t('alerts.publish')}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
