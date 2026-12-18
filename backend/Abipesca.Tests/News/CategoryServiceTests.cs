using Abipesca.Application.Validators.News;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News;
using Abipesca.Domain.News.Services;
using Abipesca.DTO.News;
using Abipesca.Infra.Interfaces.Repositories;
using FluentAssertions;
using Moq;

namespace Abipesca.Tests.News;

public class CategoryServiceTests
{
    private readonly Mock<INewsCategoryRepository<Category>> _categories = new();
    private readonly CategoryService _sut;

    public CategoryServiceTests()
    {
        _sut = new CategoryService(_categories.Object, new CategoryInsertInfoValidator(), new CategoryUpdateInfoValidator(),
            new FixedTimeProvider(NewsTestData.NOW));
        // A(1) → B(2) → C(3); D(4) root
        _categories.Setup(c => c.GetParentMapAsync())
            .ReturnsAsync(new Dictionary<long, long?> { [1] = null, [2] = 1, [3] = 2, [4] = null });
        _categories.Setup(c => c.GetByIdAsync(It.IsAny<long>()))
            .ReturnsAsync((long id) => new Category { CategoryId = id, Title = $"C{id}", Slug = $"c{id}" });
        _categories.Setup(c => c.ListSlugsWithPrefixAsync(It.IsAny<string>(), It.IsAny<long?>())).ReturnsAsync(new List<string>());
        _categories.Setup(c => c.CountArticlesAsync()).ReturnsAsync(new Dictionary<long, int>());
    }

    [Fact]
    public async Task UpdateAsync_ShouldRejectDeepCycle()
    {
        var act = () => _sut.UpdateAsync(1, new CategoryUpdateInfo { Title = "Cat A", ParentId = 3 });

        (await act.Should().ThrowAsync<ValidationException>()).WithMessage(CategoryService.CYCLE);
        _categories.Verify(c => c.UpdateAsync(It.IsAny<Category>()), Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_ShouldRejectOwnParent()
    {
        var act = () => _sut.UpdateAsync(2, new CategoryUpdateInfo { Title = "Cat B", ParentId = 2 });

        await act.Should().ThrowAsync<FluentValidation.ValidationException>();
    }

    [Fact]
    public async Task UpdateAsync_ShouldRejectTreeDeeperThanThreeLevels()
    {
        // D(4) is a root: moving it under C(3) (level 3) would create level 4
        var act = () => _sut.UpdateAsync(4, new CategoryUpdateInfo { Title = "Cat D", ParentId = 3 });

        (await act.Should().ThrowAsync<ValidationException>()).WithMessage(CategoryService.TOO_DEEP);
    }

    [Fact]
    public async Task UpdateAsync_ShouldMoveCategory_WhenValid()
    {
        var result = await _sut.UpdateAsync(3, new CategoryUpdateInfo { Title = "Cat C", ParentId = 4 });

        result.ParentId.Should().Be(4);
        _categories.Verify(c => c.UpdateAsync(It.Is<Category>(x => x.ParentId == 4)), Times.Once);
    }

    [Fact]
    public async Task InsertAsync_ShouldGenerateUniqueSlug()
    {
        _categories.Setup(c => c.ListSlugsWithPrefixAsync("pesca", null)).ReturnsAsync(new List<string> { "pesca" });

        var result = await _sut.InsertAsync(new CategoryInsertInfo { Title = "Pésca" });

        result.Slug.Should().Be("pesca-2");
    }

    [Fact]
    public async Task InsertAsync_ShouldRejectSameTitleUnderSameParent()
    {
        _categories.Setup(c => c.ExistsTitleAsync(1, "Rios", null)).ReturnsAsync(true);

        var act = () => _sut.InsertAsync(new CategoryInsertInfo { Title = " Rios ", ParentId = 1 });

        await act.Should().ThrowAsync<ConflictException>();
    }

    [Fact]
    public async Task DeleteAsync_ShouldBeBlocked_WhenCategoryHasChildren()
    {
        _categories.Setup(c => c.HasChildrenAsync(1)).ReturnsAsync(true);

        var act = () => _sut.DeleteAsync(1);

        (await act.Should().ThrowAsync<ConflictException>()).WithMessage(CategoryService.HAS_CHILDREN);
        _categories.Verify(c => c.DeleteAsync(It.IsAny<Category>()), Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_ShouldBeBlocked_WhenCategoryHasArticles()
    {
        _categories.Setup(c => c.HasArticlesAsync(4)).ReturnsAsync(true);

        var act = () => _sut.DeleteAsync(4);

        (await act.Should().ThrowAsync<ConflictException>()).WithMessage(CategoryService.HAS_ARTICLES);
    }

    [Fact]
    public async Task GetPublicTreeAsync_ShouldOnlyListCategoriesWithVisibleArticles_CountingDescendants()
    {
        _categories.Setup(c => c.ListAsync()).ReturnsAsync(new List<Category>
        {
            new() { CategoryId = 1, Slug = "a" }, new() { CategoryId = 2, ParentId = 1, Slug = "b" },
            new() { CategoryId = 3, ParentId = 2, Slug = "c" }, new() { CategoryId = 4, Slug = "d" }
        });
        _categories.Setup(c => c.CountVisibleArticlesAsync(null, NewsTestData.NOW))
            .ReturnsAsync(new Dictionary<long, int> { [3] = 2, [1] = 1 });

        var tree = await _sut.GetPublicTreeAsync(null);

        tree.Select(c => (c.CategoryId, c.ArticleCount)).Should().Equal((1L, 3), (2L, 2), (3L, 2));
    }
}
