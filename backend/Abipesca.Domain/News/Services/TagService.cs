using Abipesca.Domain.Exceptions;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Abipesca.Infra.Interfaces.Repositories;
using FluentValidation;
using Microsoft.Extensions.Logging;
using ValidationException = Abipesca.Domain.Exceptions.ValidationException;

namespace Abipesca.Domain.News.Services;

public class TagService : ITagService
{
    public const string TAG_NOT_FOUND = "Tag não encontrada.";
    public const string TAG_EXISTS = "Já existe uma tag com este título.";
    public const int POPULAR_DEFAULT = 20;

    private readonly INewsTagRepository<Tag> _tagRepository;
    private readonly IValidator<TagInsertInfo> _insertValidator;
    private readonly IValidator<TagUpdateInfo> _updateValidator;
    private readonly IValidator<TagQuery> _queryValidator;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<TagService> _logger;

    public TagService(INewsTagRepository<Tag> tagRepository, IValidator<TagInsertInfo> insertValidator,
        IValidator<TagUpdateInfo> updateValidator, IValidator<TagQuery> queryValidator, TimeProvider timeProvider,
        ILogger<TagService> logger)
    {
        _tagRepository = tagRepository;
        _insertValidator = insertValidator;
        _updateValidator = updateValidator;
        _queryValidator = queryValidator;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    public async Task<PagedResult<TagInfo>> SearchAsync(TagQuery query)
    {
        await _queryValidator.ValidateAndThrowAsync(query);
        var (page, pageSize) = NewsRules.ClampPaging(query.Page, query.PageSize);
        var (items, total) = await _tagRepository.SearchAsync(query.Q?.Trim(), page, pageSize);
        return new PagedResult<TagInfo>
        {
            Items = items.Select(i => i.Tag.ToInfo(i.ArticleCount)).ToList(),
            Page = page,
            PageSize = pageSize,
            Total = total
        };
    }

    public async Task<TagInfo> InsertAsync(TagInsertInfo info)
    {
        await _insertValidator.ValidateAndThrowAsync(info);
        var (title, slug) = Normalize(info.Title);
        if (await _tagRepository.GetBySlugAsync(slug) != null)
            throw new ConflictException(TAG_EXISTS);
        var tag = await _tagRepository.InsertAsync(new Tag { Title = title, Slug = slug });
        return tag.ToInfo(0);
    }

    public async Task<TagInfo> UpdateAsync(long tagId, TagUpdateInfo info)
    {
        await _updateValidator.ValidateAndThrowAsync(info);
        var tag = await _tagRepository.GetByIdAsync(tagId) ?? throw new NotFoundException(TAG_NOT_FOUND);
        var (title, slug) = Normalize(info.Title);
        if (slug != tag.Slug)
        {
            var other = await _tagRepository.GetBySlugAsync(slug);
            if (other != null && other.TagId != tagId)
                throw new ConflictException(TAG_EXISTS);
        }
        tag.Title = title;
        tag.Slug = slug;
        await _tagRepository.UpdateAsync(tag);
        return tag.ToInfo(await _tagRepository.CountArticlesAsync(tagId));
    }

    public async Task DeleteAsync(long tagId)
    {
        var tag = await _tagRepository.GetByIdAsync(tagId) ?? throw new NotFoundException(TAG_NOT_FOUND);
        await _tagRepository.DeleteAsync(tag);
    }

    public async Task<TagInfo> MergeAsync(long sourceTagId, long targetTagId)
    {
        if (sourceTagId == targetTagId)
            throw new ValidationException("Origem e destino do merge devem ser tags diferentes.");
        _ = await _tagRepository.GetByIdAsync(sourceTagId) ?? throw new NotFoundException(TAG_NOT_FOUND);
        _ = await _tagRepository.GetByIdAsync(targetTagId) ?? throw new NotFoundException(TAG_NOT_FOUND);

        await _tagRepository.MergeAsync(sourceTagId, targetTagId);
        _logger.LogInformation("News tag {Source} merged into {Target}", sourceTagId, targetTagId);

        var target = await _tagRepository.GetByIdAsync(targetTagId) ?? throw new NotFoundException(TAG_NOT_FOUND);
        return target.ToInfo(await _tagRepository.CountArticlesAsync(targetTagId));
    }

    public async Task<List<TagInfo>> GetPopularAsync(IReadOnlyCollection<string>? roles, int take)
    {
        var limit = Math.Clamp(take <= 0 ? POPULAR_DEFAULT : take, 1, NewsSettings.MAX_PAGE_SIZE);
        var items = await _tagRepository.ListPopularVisibleAsync(roles, _timeProvider.GetUtcNow().UtcDateTime, limit);
        return items.Select(i => i.Tag.ToInfo(i.ArticleCount)).ToList();
    }

    public async Task<List<Tag>> ResolveAsync(IEnumerable<string>? titles)
    {
        var normalized = NewsRules.NormalizeTags(titles);
        if (normalized.Count > Tag.MAX_PER_ARTICLE)
            throw new ValidationException($"No máximo {Tag.MAX_PER_ARTICLE} tags por artigo.");
        if (normalized.Count == 0)
            return new List<Tag>();

        var existing = await _tagRepository.ListBySlugsAsync(normalized.Select(n => n.Slug));
        var bySlug = existing.ToDictionary(t => t.Slug, StringComparer.Ordinal);
        var missing = normalized
            .Where(n => !bySlug.ContainsKey(n.Slug))
            .Select(n => new Tag { Title = n.Title, Slug = n.Slug })
            .ToList();
        if (missing.Count > 0)
        {
            await _tagRepository.InsertRangeAsync(missing);
            foreach (var tag in missing)
                bySlug[tag.Slug] = tag;
        }
        return normalized.Select(n => bySlug[n.Slug]).ToList();
    }

    private static (string Title, string Slug) Normalize(string title)
    {
        var normalized = NewsRules.NormalizeTags(new[] { title });
        if (normalized.Count == 0)
            throw new ValidationException("Título da tag inválido.");
        return normalized[0];
    }
}
