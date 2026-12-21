import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import ReactQuill from 'react-quill-new';
import {
  ArrowLeft,
  FileEdit,
  FilePlus,
  Loader2,
  AlertCircle,
  ImagePlus,
  Trash2,
  X,
  Plus,
  Save,
  Send,
  CalendarClock,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { ApiError } from '../../Services/authService';
import { NewsApiError, type FieldErrors } from '../../Services/newsService';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StateBlock } from '../../components/ui/StateBlock';
import { PageHeader } from '../../components/PageHeader';
import {
  inputClass as baseInputClass,
  labelClass as baseLabelClass,
  hintClass,
} from '../../components/auth/FormControls';
import { useNewsArticles } from '../../hooks/useNewsArticles';
import { useNewsCategories } from '../../hooks/useNewsCategories';
import { useNewsTags } from '../../hooks/useNewsTags';
import { AiPromptModal } from '../../components/ai/AiPromptModal';
import { AiReviewModal } from '../../components/ai/AiReviewModal';
import { getAiErrorMessage } from '../../components/ai/aiError';
import { useAiStatus } from '../../components/ai/useAiStatus';
import {
  ArticleStatus,
  ContentType,
  type ArticleInfo,
  type AiReviewResult,
  type ArticleInsertInfo,
  type NewsImageResult,
  type NewsImageUsage,
  type RoleInfo,
  type TagInfo,
} from '../../types/news';

const MAX_TAGS = 10;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const SUMMARY_MAX = 400;
const TITLE_MAX = 200;
const TAG_SEARCH_MIN = 2;

/** Value for <input type="datetime-local"> in local time. */
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Quill leaves "<p><br></p>" for an empty editor. */
function isEmptyHtml(html: string): boolean {
  return html.replace(/<(.|\n)*?>/g, '').replace(/&nbsp;/g, ' ').trim() === '' && !/<img/i.test(html);
}

interface FormState {
  title: string;
  slug: string;
  summary: string;
  content: string;
  categoryId: number | null;
  coverImageKey: string | null;
  coverPreviewUrl: string | null;
  tags: string[];
  roles: string[];
  publishDate: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  slug: '',
  summary: '',
  content: '',
  categoryId: null,
  coverImageKey: null,
  coverPreviewUrl: null,
  tags: [],
  roles: [],
  publishDate: '',
};

function formFromArticle(article: ArticleInfo): FormState {
  return {
    title: article.title,
    slug: article.slug,
    summary: article.summary ?? '',
    content: article.content,
    categoryId: article.category?.categoryId ?? null,
    coverImageKey: article.coverImageKey,
    coverPreviewUrl: article.coverImageUrl,
    tags: article.tags.map((tag) => tag.title),
    roles: article.roles,
    publishDate:
      article.status === ArticleStatus.Scheduled && article.publishedAt
        ? toLocalInputValue(new Date(article.publishedAt))
        : '',
  };
}

export function ArticleEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { getArticle, createArticle, updateArticle, publishArticle, uploadImage, listRoles, generateImage, reviewArticle } =
    useNewsArticles();
  const { flatTree, loadCategories } = useNewsCategories();
  const { searchTags } = useNewsTags();

  const articleId = id ? Number(id) : null;
  const isEditMode = articleId !== null;

  const [article, setArticle] = useState<ArticleInfo | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loadingArticle, setLoadingArticle] = useState(isEditMode);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [coverUploading, setCoverUploading] = useState(false);

  const [tagInput, setTagInput] = useState('');
  const [tagSuggestions, setTagSuggestions] = useState<TagInfo[]>([]);
  const [tagMenuOpen, setTagMenuOpen] = useState(false);

  const quillRef = useRef<ReactQuill | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // AI (hidden when the backend reports it disabled)
  const { status: aiStatus, refresh: refreshAiStatus } = useAiStatus();
  const [aiImageUsage, setAiImageUsage] = useState<NewsImageUsage | null>(null);
  const [aiReviewOpen, setAiReviewOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProposal, setAiProposal] = useState<AiReviewResult | null>(null);
  const contentCursorRef = useRef<number | null>(null);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key !== 'coverPreviewUrl' && key !== 'publishDate') {
      setFieldErrors((prev) => {
        const errorKey = key as keyof FieldErrors;
        if (!prev[errorKey]) return prev;
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    }
  };

  // Categories and roles
  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    let cancelled = false;
    listRoles()
      .then((list) => { if (!cancelled) setRoles(list); })
      .catch(() => { if (!cancelled) toast.error(t('articles.rolesLoadFailed')); });
    return () => { cancelled = true; };
  }, [listRoles, t]);

  // Article (edit mode)
  const loadArticle = useCallback(async () => {
    if (articleId === null) return;
    setLoadingArticle(true);
    setLoadError(null);
    try {
      const loaded = await getArticle(articleId);
      setArticle(loaded);
      setForm(formFromArticle(loaded));
    } catch (err) {
      setLoadError(getApiErrorMessage(err, t, 'articles.failedToLoadArticle'));
    } finally {
      setLoadingArticle(false);
    }
  }, [articleId, getArticle, t]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

  // Tag autocomplete (debounced)
  useEffect(() => {
    const q = tagInput.trim();
    if (q.length < TAG_SEARCH_MIN) {
      setTagSuggestions([]);
      return;
    }
    let cancelled = false;
    const handle = setTimeout(() => {
      searchTags({ q, page: 1, pageSize: 8 })
        .then((result) => { if (!cancelled) setTagSuggestions(result.items); })
        .catch(() => { if (!cancelled) setTagSuggestions([]); });
    }, 250);
    return () => { cancelled = true; clearTimeout(handle); };
  }, [tagInput, searchTags]);

  // --- Images ---

  const handleUploadError = useCallback((err: unknown) => {
    if (err instanceof ApiError && err.status === 503) {
      toast.error(t('articles.storageUnavailable'), { duration: 8000 });
      return;
    }
    toast.error(getApiErrorMessage(err, t, 'articles.imageUploadFailed'));
  }, [t]);

  const doUpload = useCallback(async (file: File, usage: NewsImageUsage): Promise<NewsImageResult | null> => {
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(t('articles.imageTooLarge'));
      return null;
    }
    try {
      return await uploadImage(file, usage);
    } catch (err) {
      handleUploadError(err);
      return null;
    }
  }, [uploadImage, handleUploadError, t]);

  const handleCoverSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverUploading(true);
    const result = await doUpload(file, 'cover');
    setCoverUploading(false);
    if (result) {
      setField('coverImageKey', result.key);
      setField('coverPreviewUrl', result.url);
      toast.success(t('articles.imageUploaded'));
    }
  };

  const removeCover = () => {
    setField('coverImageKey', null);
    setField('coverPreviewUrl', null);
  };

  /** Quill toolbar image handler: uploads with usage=content and inserts the returned URL. */
  const imageHandler = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp,image/gif';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const toastId = toast.loading(t('articles.imageUploading'));
      const result = await doUpload(file, 'content');
      toast.dismiss(toastId);
      if (!result) return;
      const editor = quillRef.current?.getEditor();
      if (!editor) return;
      const range = editor.getSelection(true);
      const index = range ? range.index : editor.getLength();
      editor.insertEmbed(index, 'image', result.url, 'user');
      editor.setSelection(index + 1, 0, 'silent');
    };
    input.click();
  }, [doUpload, t]);

  const openContentImageAi = () => {
    const editor = quillRef.current?.getEditor();
    contentCursorRef.current = editor?.getSelection()?.index ?? null;
    setAiImageUsage('content');
  };

  const handleGenerateImage = async (prompt: string) => {
    if (!aiImageUsage) return;
    setAiBusy(true);
    try {
      const result = await generateImage(prompt, aiImageUsage);
      if (aiImageUsage === 'cover') {
        setField('coverImageKey', result.key);
        setField('coverPreviewUrl', result.url);
      } else {
        const editor = quillRef.current?.getEditor();
        if (editor) {
          const index = contentCursorRef.current ?? Math.max(0, editor.getLength() - 1);
          editor.insertEmbed(index, 'image', result.url, 'user');
          editor.setSelection(index + 1, 0, 'silent');
        }
      }
      toast.success(t('ai.imageGenerated'));
      setAiImageUsage(null);
    } catch (err) {
      toast.error(getAiErrorMessage(err, t));
    } finally {
      setAiBusy(false);
      refreshAiStatus();
    }
  };

  const handleReview = async (instructions: string) => {
    if (articleId === null) return;
    setAiBusy(true);
    try {
      const proposal = await reviewArticle(articleId, instructions || undefined);
      setAiReviewOpen(false);
      setAiProposal(proposal);
    } catch (err) {
      toast.error(getAiErrorMessage(err, t));
    } finally {
      setAiBusy(false);
      refreshAiStatus();
    }
  };

  const acceptProposal = (proposal: AiReviewResult) => {
    setForm((prev) => ({
      ...prev,
      title: proposal.title.slice(0, TITLE_MAX),
      summary: proposal.summary.slice(0, SUMMARY_MAX),
      content: proposal.content,
    }));
    setAiProposal(null);
    toast.success(t('ai.accepted'));
  };

  /** The review works on the saved version: block it while the form has unsaved changes. */
  const hasUnsavedChanges = article !== null && JSON.stringify(formFromArticle(article)) !== JSON.stringify(form);

  const quillModules = useMemo(() => ({
    toolbar: {
      container: [
        [{ header: [2, 3, 4, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        ['blockquote', 'link', 'image'],
        ['clean'],
      ],
      handlers: { image: imageHandler },
    },
  }), [imageHandler]);

  // --- Tags ---

  const addTag = (raw: string) => {
    const title = raw.trim();
    if (!title) return;
    if (form.tags.length >= MAX_TAGS) {
      toast.warning(t('articles.tagsMax', { max: MAX_TAGS }));
      return;
    }
    if (!form.tags.some((tag) => tag.toLowerCase() === title.toLowerCase())) {
      setField('tags', [...form.tags, title]);
    }
    setTagInput('');
    setTagSuggestions([]);
  };

  const removeTag = (title: string) => setField('tags', form.tags.filter((tag) => tag !== title));

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && tagInput === '' && form.tags.length > 0) {
      const last = form.tags[form.tags.length - 1];
      if (last !== undefined) removeTag(last);
    }
  };

  const visibleSuggestions = tagSuggestions.filter(
    (s) => !form.tags.some((tag) => tag.toLowerCase() === s.title.toLowerCase())
  );
  const exactMatch = tagSuggestions.some((s) => s.title.toLowerCase() === tagInput.trim().toLowerCase())
    || form.tags.some((tag) => tag.toLowerCase() === tagInput.trim().toLowerCase());

  // --- Roles ---

  const toggleRole = (slug: string) =>
    setField('roles', form.roles.includes(slug) ? form.roles.filter((r) => r !== slug) : [...form.roles, slug]);

  // --- Save ---

  const canPublish =
    !article ||
    article.status === ArticleStatus.Draft ||
    article.status === ArticleStatus.Review ||
    article.status === ArticleStatus.Scheduled;

  const publishDateValue = form.publishDate ? new Date(form.publishDate) : null;
  const isFutureDate = publishDateValue !== null && publishDateValue.getTime() > Date.now();

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!form.title.trim()) errors.title = [t('articles.titleRequired')];
    if (isEmptyHtml(form.content)) errors.content = [t('articles.contentRequired')];
    if (form.categoryId === null) errors.categoryId = [t('articles.categoryRequired')];
    return errors;
  };

  const handleSave = async (publish: boolean) => {
    const localErrors = validate();
    if (publish && form.publishDate && !isFutureDate) {
      localErrors.general = [t('articles.scheduleDateFuture')];
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      toast.error(t('articles.fixErrors'));
      return;
    }

    const payload: ArticleInsertInfo = {
      title: form.title.trim(),
      slug: form.slug.trim() || null,
      summary: form.summary.trim() || null,
      content: form.content,
      contentType: ContentType.Html,
      categoryId: form.categoryId as number,
      coverImageKey: form.coverImageKey,
      tags: form.tags,
      roles: form.roles,
    };

    setSaving(true);
    setFieldErrors({});
    try {
      let saved = isEditMode && articleId !== null
        ? await updateArticle(articleId, payload)
        : await createArticle(payload);

      if (publish) {
        saved = await publishArticle(saved.articleId, isFutureDate && publishDateValue ? publishDateValue.toISOString() : null);
        toast.success(
          saved.status === ArticleStatus.Scheduled
            ? t('articles.scheduledSuccess', { date: publishDateValue?.toLocaleString() ?? '' })
            : t('articles.publishedSuccess')
        );
      } else {
        toast.success(isEditMode ? t('articles.updatedSuccess') : t('articles.createdSuccess'));
      }

      if (isEditMode) {
        setArticle(saved);
        setForm(formFromArticle(saved));
      } else {
        navigate(ROUTES.ARTICLES_EDIT(String(saved.articleId)), { replace: true });
      }
    } catch (err) {
      if (err instanceof NewsApiError && err.status === 400) {
        setFieldErrors(err.fieldErrors);
        toast.error(err.message || t('articles.fixErrors'));
      } else {
        toast.error(getApiErrorMessage(err, t, 'articles.failedToSave'));
      }
    } finally {
      setSaving(false);
    }
  };

  // --- Render helpers ---

  const inputClass = (hasError: boolean) =>
    cn(
      baseInputClass,
      hasError && 'border-destructive focus:border-destructive focus:ring-destructive/15'
    );

  const labelClass = baseLabelClass;

  const FieldError = ({ field }: { field: keyof FieldErrors }) => {
    const messages = fieldErrors[field];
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

  const statusLabels: Record<number, string> = {
    [ArticleStatus.Draft]: t('articles.statusDraft'),
    [ArticleStatus.Review]: t('articles.statusReview'),
    [ArticleStatus.Scheduled]: t('articles.statusScheduled'),
    [ArticleStatus.Published]: t('articles.statusPublished'),
    [ArticleStatus.Archived]: t('articles.statusArchived'),
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        breadcrumb={
          <button
            type="button"
            onClick={() => navigate(ROUTES.ARTICLES)}
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-base font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            {t('articles.backToArticles')}
          </button>
        }
        title={isEditMode ? t('articles.editTitle') : t('articles.newArticle')}
        description={t('articles.editPageDescription')}
        icon={isEditMode ? <FileEdit /> : <FilePlus />}
        actions={
          article ? (
            <span className="inline-flex items-center gap-2 text-base text-muted-foreground">
              {t('articles.currentStatus')}:
              <span className="font-semibold text-foreground">
                {statusLabels[article.status] ?? t('articles.statusUnknown')}
              </span>
            </span>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="p-5 md:p-8">
          {loadingArticle && (
            <StateBlock icon={<Loader2 className="animate-spin" />} title={t('articles.loadingArticle')} />
          )}

          {loadError && !loadingArticle && (
            <StateBlock
              tone="error"
              icon={<AlertCircle />}
              title={t('articles.errorLoadingArticle')}
              description={loadError}
              action={<Button onClick={loadArticle}>{t('common.tryAgain')}</Button>}
            />
          )}

          {!loadingArticle && !loadError && (
            <form
              onSubmit={(e) => { e.preventDefault(); handleSave(false); }}
              className="space-y-6"
            >
              {fieldErrors.general && fieldErrors.general.length > 0 && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4" role="alert">
                  {fieldErrors.general.map((m) => (
                    <p key={m} className="text-base text-destructive">{m}</p>
                  ))}
                </div>
              )}

              {/* Title */}
              <div>
                <label htmlFor="article-title" className={labelClass}>{t('articles.fieldTitle')}</label>
                <input
                  id="article-title"
                  type="text"
                  value={form.title}
                  maxLength={TITLE_MAX}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder={t('articles.fieldTitlePlaceholder')}
                  className={inputClass(Boolean(fieldErrors.title))}
                />
                <FieldError field="title" />
              </div>

              {/* Slug */}
              <div>
                <label htmlFor="article-slug" className={labelClass}>{t('articles.fieldSlug')}</label>
                <input
                  id="article-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => setField('slug', e.target.value)}
                  placeholder={t('articles.fieldSlugPlaceholder')}
                  className={cn(inputClass(Boolean(fieldErrors.slug)), 'font-mono')}
                />
                <p className={cn(hintClass, 'mt-1.5')}>{t('articles.fieldSlugHint')}</p>
                <FieldError field="slug" />
              </div>

              {/* Summary */}
              <div>
                <label htmlFor="article-summary" className={labelClass}>{t('articles.fieldSummary')}</label>
                <textarea
                  id="article-summary"
                  rows={3}
                  value={form.summary}
                  maxLength={SUMMARY_MAX}
                  onChange={(e) => setField('summary', e.target.value)}
                  placeholder={t('articles.fieldSummaryPlaceholder')}
                  className={inputClass(Boolean(fieldErrors.summary))}
                />
                <p className={cn(hintClass, 'mt-1.5 text-right')}>{form.summary.length}/{SUMMARY_MAX}</p>
                <FieldError field="summary" />
              </div>

              {/* Cover */}
              <div>
                <span className={labelClass}>{t('articles.fieldCover')}</span>
                <div className="flex flex-col items-start gap-4 sm:flex-row">
                  {form.coverPreviewUrl ? (
                    <img
                      src={form.coverPreviewUrl}
                      alt={t('articles.fieldCover')}
                      className="h-28 w-44 rounded-lg border border-border object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-28 w-44 items-center justify-center rounded-lg border-2 border-dashed border-input bg-muted"
                      aria-hidden="true"
                    >
                      <ImagePlus className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={handleCoverSelected}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => coverInputRef.current?.click()}
                      loading={coverUploading}
                    >
                      {!coverUploading && <ImagePlus className="h-5 w-5" aria-hidden="true" />}
                      {form.coverImageKey ? t('articles.coverReplace') : t('articles.coverUpload')}
                    </Button>
                    {aiStatus.imageEnabled && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setAiImageUsage('cover')}
                        disabled={coverUploading || aiStatus.imageRemaining <= 0}
                        title={t('ai.remaining', { count: aiStatus.imageRemaining })}
                      >
                        <Sparkles className="h-5 w-5" aria-hidden="true" />
                        {t('ai.generateImage')}
                      </Button>
                    )}
                    {form.coverImageKey && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={removeCover}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                        {t('articles.coverRemove')}
                      </Button>
                    )}
                    <p className={hintClass}>{t('articles.coverHint')}</p>
                  </div>
                </div>
                <FieldError field="coverImageKey" />
              </div>

              {/* Content */}
              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className={cn(labelClass, 'mb-0')}>{t('articles.fieldContent')}</span>
                  <div className="flex flex-wrap gap-2">
                    {aiStatus.imageEnabled && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={openContentImageAi}
                        disabled={aiStatus.imageRemaining <= 0}
                        title={t('ai.remaining', { count: aiStatus.imageRemaining })}
                      >
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        {t('ai.generateImage')}
                      </Button>
                    )}
                    {aiStatus.textEnabled && isEditMode && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          if (hasUnsavedChanges) toast.warning(t('ai.reviewUnsaved'));
                          else setAiReviewOpen(true);
                        }}
                        disabled={aiStatus.textRemaining <= 0}
                        title={t('ai.remaining', { count: aiStatus.textRemaining })}
                      >
                        <Wand2 className="h-4 w-4" aria-hidden="true" />
                        {t('ai.review')}
                      </Button>
                    )}
                  </div>
                </div>
                <div
                  className={cn(
                    'rounded-lg bg-card [&_.ql-container]:min-h-[320px]',
                    fieldErrors.content && 'rounded-lg ring-2 ring-destructive'
                  )}
                >
                  <ReactQuill
                    ref={quillRef}
                    theme="snow"
                    value={form.content}
                    onChange={(value) => setField('content', value)}
                    modules={quillModules}
                  />
                </div>
                <FieldError field="content" />
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Category */}
                <div>
                  <label htmlFor="article-category" className={labelClass}>{t('articles.fieldCategory')}</label>
                  <select
                    id="article-category"
                    value={form.categoryId ?? ''}
                    onChange={(e) => setField('categoryId', e.target.value ? Number(e.target.value) : null)}
                    className={inputClass(Boolean(fieldErrors.categoryId))}
                  >
                    <option value="">{t('articles.fieldCategoryPlaceholder')}</option>
                    {flatTree.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>
                        {`${'\u00A0\u00A0'.repeat(c.depth)}${c.depth > 0 ? '└ ' : ''}${c.title}`}
                      </option>
                    ))}
                  </select>
                  <FieldError field="categoryId" />
                </div>

                {/* Publish date */}
                {canPublish && (
                  <div>
                    <label htmlFor="article-publish-date" className={labelClass}>{t('articles.fieldPublishDate')}</label>
                    <input
                      id="article-publish-date"
                      type="datetime-local"
                      value={form.publishDate}
                      min={toLocalInputValue(new Date())}
                      onChange={(e) => setField('publishDate', e.target.value)}
                      className={inputClass(false)}
                    />
                    <p className={cn(hintClass, 'mt-1.5')}>{t('articles.publishDateHint')}</p>
                  </div>
                )}
              </div>

              {/* Tags */}
              <div>
                <label htmlFor="article-tags" className={labelClass}>{t('articles.fieldTags')}</label>
                <div className="relative">
                  <div
                    className={cn(
                      'flex min-h-12 flex-wrap items-center gap-2 rounded-md border-[1.5px] bg-card px-3 py-2 transition-colors',
                      fieldErrors.tags
                        ? 'border-destructive'
                        : 'border-input focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15'
                    )}
                  >
                    {form.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-accent-soft py-1 pl-3 pr-1 text-sm font-medium text-foreground"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          aria-label={t('articles.tagsRemove', { name: tag })}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-primary/15 hover:text-primary"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                    <input
                      id="article-tags"
                      type="text"
                      value={tagInput}
                      onChange={(e) => { setTagInput(e.target.value); setTagMenuOpen(true); }}
                      onKeyDown={handleTagKeyDown}
                      onFocus={() => setTagMenuOpen(true)}
                      onBlur={() => setTimeout(() => setTagMenuOpen(false), 150)}
                      placeholder={form.tags.length < MAX_TAGS ? t('articles.tagsPlaceholder') : t('articles.tagsMax', { max: MAX_TAGS })}
                      disabled={form.tags.length >= MAX_TAGS}
                      className="min-w-[12rem] flex-1 border-0 bg-transparent p-1 text-base text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:ring-0"
                    />
                  </div>
                  {tagMenuOpen && tagInput.trim().length > 0 && (visibleSuggestions.length > 0 || !exactMatch) && (
                    <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-brand-2">
                      {visibleSuggestions.map((s) => (
                        <li key={s.tagId}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => addTag(s.title)}
                            className="flex min-h-11 w-full items-center justify-between rounded-md px-3 py-2 text-left text-base text-foreground hover:bg-accent-soft"
                          >
                            <span>{s.title}</span>
                            <span className="text-xs text-muted-foreground">{s.articleCount}</span>
                          </button>
                        </li>
                      ))}
                      {!exactMatch && (
                        <li>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => addTag(tagInput)}
                            className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-base font-medium text-primary hover:bg-accent-soft"
                          >
                            <Plus className="h-5 w-5" aria-hidden="true" />
                            {t('articles.tagsCreate', { name: tagInput.trim() })}
                          </button>
                        </li>
                      )}
                    </ul>
                  )}
                </div>
                <FieldError field="tags" />
              </div>

              {/* Roles */}
              <div>
                <span className={labelClass}>{t('articles.fieldRoles')}</span>
                <div className="flex flex-wrap gap-2">
                  {roles.map((role) => {
                    const selected = form.roles.includes(role.slug);
                    return (
                      <button
                        key={role.roleId}
                        type="button"
                        onClick={() => toggleRole(role.slug)}
                        aria-pressed={selected}
                        className={cn(
                          'min-h-10 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                          selected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-input bg-card text-foreground hover:bg-muted'
                        )}
                      >
                        {role.name}
                      </button>
                    );
                  })}
                  {/* Roles kept on the article but no longer listed */}
                  {form.roles
                    .filter((slug) => !roles.some((r) => r.slug === slug))
                    .map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => toggleRole(slug)}
                        aria-pressed={true}
                        className="min-h-10 rounded-full border border-primary bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground"
                      >
                        {slug}
                      </button>
                    ))}
                </div>
                <p className={cn(hintClass, 'mt-1.5')}>{t('articles.rolesHint')}</p>
                <FieldError field="roles" />
              </div>

              {/* Actions */}
              <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-col-reverse gap-3 rounded-b-xl border-t border-border bg-card/95 px-5 py-4 backdrop-blur sm:flex-row sm:justify-end md:-mx-8 md:-mb-8 md:px-8">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate(ROUTES.ARTICLES)}
                  disabled={saving}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  variant={canPublish ? 'secondary' : 'primary'}
                  disabled={saving || coverUploading}
                >
                  {saving ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-5 w-5" aria-hidden="true" />
                  )}
                  {t('articles.saveDraft')}
                </Button>
                {canPublish && (
                  <Button
                    type="button"
                    onClick={() => handleSave(true)}
                    disabled={saving || coverUploading}
                  >
                    {saving ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : isFutureDate ? (
                      <CalendarClock className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Send className="h-5 w-5" aria-hidden="true" />
                    )}
                    {isFutureDate ? t('articles.saveAndSchedule') : t('articles.saveAndPublish')}
                  </Button>
                )}
              </div>
            </form>
          )}

          <AiPromptModal
            open={aiImageUsage !== null}
            onOpenChange={(open) => { if (!open) setAiImageUsage(null); }}
            title={t('ai.generateImageTitle')}
            description={aiImageUsage === 'cover' ? t('ai.generateCoverDescription') : t('ai.generateContentImageDescription')}
            placeholder={t('ai.generateImagePlaceholder')}
            submitLabel={t('ai.generate')}
            remaining={aiStatus.imageRemaining}
            busy={aiBusy}
            onSubmit={handleGenerateImage}
          />
          <AiPromptModal
            open={aiReviewOpen}
            onOpenChange={setAiReviewOpen}
            title={t('ai.reviewTitle')}
            description={t('ai.reviewDescription')}
            placeholder={t('ai.reviewPlaceholder')}
            submitLabel={t('ai.review')}
            remaining={aiStatus.textRemaining}
            busy={aiBusy}
            optional
            onSubmit={handleReview}
          />
          <AiReviewModal proposal={aiProposal} onDiscard={() => setAiProposal(null)} onAccept={acceptProposal} />
        </CardContent>
      </Card>
    </div>
  );
}
