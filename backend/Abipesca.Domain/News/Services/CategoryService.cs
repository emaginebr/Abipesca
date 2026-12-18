using Abipesca.Domain.Exceptions;
using Abipesca.DTO.News;
using Abipesca.Infra.Interfaces.Repositories;
using FluentValidation;
using ValidationException = Abipesca.Domain.Exceptions.ValidationException;

namespace Abipesca.Domain.News.Services;

public class CategoryService : ICategoryService
{
    public const string CATEGORY_NOT_FOUND = "Categoria não encontrada.";
    public const string PARENT_NOT_FOUND = "Categoria pai não encontrada.";
    public const string CYCLE = "A categoria não pode ficar abaixo dela mesma ou de uma subcategoria sua.";
    public const string TOO_DEEP = "A árvore de categorias permite no máximo 3 níveis.";
    public const string TITLE_EXISTS = "Já existe uma categoria com este título no mesmo nível.";
    public const string HAS_CHILDREN = "A categoria possui subcategorias e não pode ser excluída.";
    public const string HAS_ARTICLES = "A categoria possui artigos e não pode ser excluída.";
    public const string FALLBACK_SLUG = "categoria";

    private readonly INewsCategoryRepository<Category> _categoryRepository;
    private readonly IValidator<CategoryInsertInfo> _insertValidator;
    private readonly IValidator<CategoryUpdateInfo> _updateValidator;
    private readonly TimeProvider _timeProvider;

    public CategoryService(INewsCategoryRepository<Category> categoryRepository, IValidator<CategoryInsertInfo> insertValidator,
        IValidator<CategoryUpdateInfo> updateValidator, TimeProvider timeProvider)
    {
        _categoryRepository = categoryRepository;
        _insertValidator = insertValidator;
        _updateValidator = updateValidator;
        _timeProvider = timeProvider;
    }

    private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

    public async Task<List<CategoryInfo>> ListAsync()
    {
        var categories = await _categoryRepository.ListAsync();
        var counts = await _categoryRepository.CountArticlesAsync();
        return categories.Select(c => c.ToInfo(counts.GetValueOrDefault(c.CategoryId))).ToList();
    }

    public async Task<CategoryInfo> InsertAsync(CategoryInsertInfo info)
    {
        await _insertValidator.ValidateAndThrowAsync(info);
        var title = info.Title.Trim();
        var parents = await _categoryRepository.GetParentMapAsync();
        if (info.ParentId.HasValue)
        {
            if (!parents.ContainsKey(info.ParentId.Value))
                throw new ValidationException(PARENT_NOT_FOUND);
            if (NewsRules.DepthOf(info.ParentId, parents) + 1 > Category.MAX_DEPTH)
                throw new ValidationException(TOO_DEEP);
        }
        if (await _categoryRepository.ExistsTitleAsync(info.ParentId, title))
            throw new ConflictException(TITLE_EXISTS);

        var now = Now;
        var category = new Category
        {
            ParentId = info.ParentId,
            Title = title,
            Slug = await GenerateSlugAsync(title, null),
            SortOrder = info.SortOrder ?? 0,
            CreatedAt = now,
            UpdatedAt = now
        };
        await _categoryRepository.InsertAsync(category);
        return category.ToInfo(0);
    }

    public async Task<CategoryInfo> UpdateAsync(long categoryId, CategoryUpdateInfo info)
    {
        info.CategoryId = categoryId;
        await _updateValidator.ValidateAndThrowAsync(info);
        var category = await _categoryRepository.GetByIdAsync(categoryId) ?? throw new NotFoundException(CATEGORY_NOT_FOUND);
        var title = info.Title.Trim();

        var parents = await _categoryRepository.GetParentMapAsync();
        if (info.ParentId.HasValue && !parents.ContainsKey(info.ParentId.Value))
            throw new ValidationException(PARENT_NOT_FOUND);
        if (NewsRules.CreatesCycle(categoryId, info.ParentId, parents))
            throw new ValidationException(CYCLE);
        if (NewsRules.DepthOf(info.ParentId, parents) + NewsRules.SubtreeHeight(categoryId, parents) > Category.MAX_DEPTH)
            throw new ValidationException(TOO_DEEP);
        if (await _categoryRepository.ExistsTitleAsync(info.ParentId, title, categoryId))
            throw new ConflictException(TITLE_EXISTS);

        // the slug stays stable (public URLs); only the title, parent and order change
        category.Title = title;
        category.ParentId = info.ParentId;
        category.SortOrder = info.SortOrder ?? category.SortOrder;
        category.UpdatedAt = Now;
        await _categoryRepository.UpdateAsync(category);

        var counts = await _categoryRepository.CountArticlesAsync();
        return category.ToInfo(counts.GetValueOrDefault(categoryId));
    }

    public async Task DeleteAsync(long categoryId)
    {
        var category = await _categoryRepository.GetByIdAsync(categoryId) ?? throw new NotFoundException(CATEGORY_NOT_FOUND);
        if (await _categoryRepository.HasChildrenAsync(categoryId))
            throw new ConflictException(HAS_CHILDREN);
        if (await _categoryRepository.HasArticlesAsync(categoryId))
            throw new ConflictException(HAS_ARTICLES);
        await _categoryRepository.DeleteAsync(category);
    }

    public async Task<List<CategoryInfo>> GetPublicTreeAsync(IReadOnlyCollection<string>? roles)
    {
        var categories = await _categoryRepository.ListAsync();
        var direct = await _categoryRepository.CountVisibleArticlesAsync(roles, Now);
        var parents = categories.ToDictionary(c => c.CategoryId, c => c.ParentId);

        var subtreeCounts = categories.ToDictionary(
            c => c.CategoryId,
            c => NewsRules.WithDescendants(c.CategoryId, parents).Sum(id => direct.GetValueOrDefault(id)));

        return categories
            .Where(c => subtreeCounts[c.CategoryId] > 0)
            .Select(c => c.ToInfo(subtreeCounts[c.CategoryId]))
            .ToList();
    }

    public async Task<IReadOnlyCollection<long>> ExpandAsync(long categoryId)
    {
        var parents = await _categoryRepository.GetParentMapAsync();
        return parents.ContainsKey(categoryId) ? NewsRules.WithDescendants(categoryId, parents) : Array.Empty<long>();
    }

    public async Task<IReadOnlyCollection<long>> ExpandBySlugAsync(string slug)
    {
        var category = await _categoryRepository.GetBySlugAsync(slug.Trim().ToLowerInvariant());
        return category == null ? Array.Empty<long>() : await ExpandAsync(category.CategoryId);
    }

    private async Task<string> GenerateSlugAsync(string title, long? exceptCategoryId)
    {
        var baseSlug = SlugGenerator.Normalize(title, SlugGenerator.CATEGORY_MAX_LENGTH);
        if (baseSlug.Length == 0)
            baseSlug = FALLBACK_SLUG;
        var existing = await _categoryRepository.ListSlugsWithPrefixAsync(baseSlug, exceptCategoryId);
        return SlugGenerator.NextAvailable(baseSlug, existing, SlugGenerator.CATEGORY_MAX_LENGTH);
    }
}
