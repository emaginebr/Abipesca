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
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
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
      'w-full rounded-lg border bg-white px-4 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1',
      hasError
        ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
        : 'border-gray-300 focus:border-brand-blue focus:ring-brand-blue'
    );

  const labelClass = 'mb-1 block text-sm font-medium text-gray-700';

  const FieldError = ({ field }: { field: keyof FieldErrors }) => {
    const messages = fieldErrors[field];
    if (!messages || messages.length === 0) return null;
    return (
      <div className="mt-1 space-y-0.5">
        {messages.map((m) => (
          <p key={m} className="text-xs text-red-600">{m}</p>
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
    <div className="max-w-5xl mx-auto">
      <button
        onClick={() => navigate(ROUTES.ARTICLES)}
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-brand-navy transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('articles.backToArticles')}
      </button>

      <Card>
        <CardHeader className="p-6 pb-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {isEditMode ? (
                <FileEdit className="h-8 w-8 text-brand-blue" />
              ) : (
                <FilePlus className="h-8 w-8 text-brand-blue" />
              )}
              <CardTitle>{isEditMode ? t('articles.editTitle') : t('articles.newArticle')}</CardTitle>
            </div>
            {article && (
              <span className="text-sm text-gray-500">
                {t('articles.currentStatus')}:{' '}
                <span className="font-medium text-brand-navy">{statusLabels[article.status] ?? t('articles.statusUnknown')}</span>
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {loadingArticle && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-brand-blue" />
              <span className="ml-3 text-gray-600">{t('articles.loadingArticle')}</span>
            </div>
          )}

          {loadError && !loadingArticle && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mb-3" />
              <p className="text-red-600 font-medium">{t('articles.errorLoadingArticle')}</p>
              <p className="text-sm text-gray-500 mt-1">{loadError}</p>
              <button
                onClick={loadArticle}
                className="mt-4 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 transition-colors"
              >
                {t('common.tryAgain')}
              </button>
            </div>
          )}

          {!loadingArticle && !loadError && (
            <form
              onSubmit={(e) => { e.preventDefault(); handleSave(false); }}
              className="space-y-6"
            >
              {fieldErrors.general && fieldErrors.general.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                  {fieldErrors.general.map((m) => (
                    <p key={m} className="text-sm text-red-700">{m}</p>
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
                <p className="mt-1 text-xs text-gray-500">{t('articles.fieldSlugHint')}</p>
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
                <p className="mt-1 text-right text-xs text-gray-400">{form.summary.length}/{SUMMARY_MAX}</p>
                <FieldError field="summary" />
              </div>

              {/* Cover */}
              <div>
                <span className={labelClass}>{t('articles.fieldCover')}</span>
                <div className="flex items-start gap-4">
                  {form.coverPreviewUrl ? (
                    <img
                      src={form.coverPreviewUrl}
                      alt={t('articles.fieldCover')}
                      className="h-28 w-44 rounded-lg border border-gray-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-28 w-44 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50">
                      <ImagePlus className="h-8 w-8 text-gray-300" />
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
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={coverUploading}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                    >
                      {coverUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                      {form.coverImageKey ? t('articles.coverReplace') : t('articles.coverUpload')}
                    </button>
                    {aiStatus.imageEnabled && (
                      <button
                        type="button"
                        onClick={() => setAiImageUsage('cover')}
                        disabled={coverUploading || aiStatus.imageRemaining <= 0}
                        title={t('ai.remaining', { count: aiStatus.imageRemaining })}
                        className="inline-flex items-center gap-2 rounded-lg border border-brand-orange px-3 py-2 text-sm font-medium text-brand-orange hover:bg-orange-50 disabled:opacity-50 transition-colors"
                      >
                        <Sparkles className="h-4 w-4" />
                        {t('ai.generateImage')}
                      </button>
                    )}
                    {form.coverImageKey && (
                      <button
                        type="button"
                        onClick={removeCover}
                        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                        {t('articles.coverRemove')}
                      </button>
                    )}
                    <p className="text-xs text-gray-500">{t('articles.coverHint')}</p>
                  </div>
                </div>
                <FieldError field="coverImageKey" />
              </div>

              {/* Content */}
              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="block text-sm font-medium text-gray-700">{t('articles.fieldContent')}</span>
                  <div className="flex flex-wrap gap-2">
                    {aiStatus.imageEnabled && (
                      <button
                        type="button"
                        onClick={openContentImageAi}
                        disabled={aiStatus.imageRemaining <= 0}
                        title={t('ai.remaining', { count: aiStatus.imageRemaining })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-orange px-2.5 py-1 text-xs font-medium text-brand-orange hover:bg-orange-50 disabled:opacity-50 transition-colors"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {t('ai.generateImage')}
                      </button>
                    )}
                    {aiStatus.textEnabled && isEditMode && (
                      <button
                        type="button"
                        onClick={() => {
                          if (hasUnsavedChanges) toast.warning(t('ai.reviewUnsaved'));
                          else setAiReviewOpen(true);
                        }}
                        disabled={aiStatus.textRemaining <= 0}
                        title={t('ai.remaining', { count: aiStatus.textRemaining })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-orange px-2.5 py-1 text-xs font-medium text-brand-orange hover:bg-orange-50 disabled:opacity-50 transition-colors"
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        {t('ai.review')}
                      </button>
                    )}
                  </div>
                </div>
                <div
                  className={cn(
                    'rounded-lg bg-white [&_.ql-container]:min-h-[320px] [&_.ql-container]:text-base',
                    fieldErrors.content && 'ring-1 ring-red-400 rounded-lg'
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
                    <p className="mt-1 text-xs text-gray-500">{t('articles.publishDateHint')}</p>
                  </div>
                )}
              </div>

              {/* Tags */}
              <div>
                <label htmlFor="article-tags" className={labelClass}>{t('articles.fieldTags')}</label>
                <div className="relative">
                  <div
                    className={cn(
                      'flex flex-wrap items-center gap-2 rounded-lg border bg-white px-3 py-2',
                      fieldErrors.tags ? 'border-red-400' : 'border-gray-300 focus-within:border-brand-blue focus-within:ring-1 focus-within:ring-brand-blue'
                    )}
                  >
                    {form.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-brand-blue/10 px-2.5 py-0.5 text-xs font-medium text-brand-navy"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          aria-label={t('articles.tagsRemove', { name: tag })}
                          className="rounded-full p-0.5 hover:bg-brand-blue/20"
                        >
                          <X className="h-3 w-3" />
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
                      className="min-w-[12rem] flex-1 border-0 bg-transparent p-0 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0"
                    />
                  </div>
                  {tagMenuOpen && tagInput.trim().length > 0 && (visibleSuggestions.length > 0 || !exactMatch) && (
                    <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                      {visibleSuggestions.map((s) => (
                        <li key={s.tagId}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => addTag(s.title)}
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                          >
                            <span>{s.title}</span>
                            <span className="text-xs text-gray-400">{s.articleCount}</span>
                          </button>
                        </li>
                      ))}
                      {!exactMatch && (
                        <li>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => addTag(tagInput)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-brand-blue hover:bg-blue-50"
                          >
                            <Plus className="h-4 w-4" />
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
                          'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
                          selected
                            ? 'border-brand-blue bg-brand-blue text-white'
                            : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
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
                        className="rounded-full border border-brand-blue bg-brand-blue px-3 py-1 text-sm font-medium text-white"
                      >
                        {slug}
                      </button>
                    ))}
                </div>
                <p className="mt-1 text-xs text-gray-500">{t('articles.rolesHint')}</p>
                <FieldError field="roles" />
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.ARTICLES)}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving || coverUploading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-blue px-4 py-2 text-sm font-medium text-brand-blue hover:bg-blue-50 disabled:opacity-50 transition-colors"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {t('articles.saveDraft')}
                </button>
                {canPublish && (
                  <button
                    type="button"
                    onClick={() => handleSave(true)}
                    disabled={saving || coverUploading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50 transition-colors"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isFutureDate ? (
                      <CalendarClock className="h-4 w-4" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {isFutureDate ? t('articles.saveAndSchedule') : t('articles.saveAndPublish')}
                  </button>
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
