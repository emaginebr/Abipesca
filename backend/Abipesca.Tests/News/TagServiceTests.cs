using Abipesca.Application.Validators.News;
using Abipesca.Domain.Exceptions;
using Abipesca.Domain.News;
using Abipesca.Domain.News.Services;
using Abipesca.Infra.Interfaces.Repositories;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace Abipesca.Tests.News;

public class TagServiceTests
{
    private readonly Mock<INewsTagRepository<Tag>> _tags = new();
    private readonly TagService _sut;

    public TagServiceTests()
    {
        _sut = new TagService(_tags.Object, new TagInsertInfoValidator(), new TagUpdateInfoValidator(), new TagQueryValidator(),
            new FixedTimeProvider(NewsTestData.NOW), NullLogger<TagService>.Instance);
    }

    [Fact]
    public async Task ResolveAsync_ShouldReuseExisting_AndCreateMissing_WithOneReadQuery()
    {
        var existing = new Tag { TagId = 5, Slug = "pesca", Title = "Pesca" };
        _tags.Setup(t => t.ListBySlugsAsync(It.IsAny<IEnumerable<string>>())).ReturnsAsync(new List<Tag> { existing });
        IEnumerable<Tag>? created = null;
        _tags.Setup(t => t.InsertRangeAsync(It.IsAny<IEnumerable<Tag>>()))
            .Callback<IEnumerable<Tag>>(c => created = c.ToList()).Returns(Task.CompletedTask);

        var result = await _sut.ResolveAsync(new[] { "Pesca", " PESCA ", "Rio", "rio" });

        result.Select(t => t.Slug).Should().Equal("pesca", "rio");
        result[0].Should().BeSameAs(existing);
        created!.Select(t => t.Slug).Should().Equal("rio");
        _tags.Verify(t => t.ListBySlugsAsync(It.IsAny<IEnumerable<string>>()), Times.Once);
        _tags.Verify(t => t.GetBySlugAsync(It.IsAny<string>()), Times.Never);
        _tags.Verify(t => t.InsertRangeAsync(It.IsAny<IEnumerable<Tag>>()), Times.Once);
    }

    [Fact]
    public async Task ResolveAsync_ShouldNotCreateAnything_WhenAllExist()
    {
        _tags.Setup(t => t.ListBySlugsAsync(It.IsAny<IEnumerable<string>>()))
            .ReturnsAsync(new List<Tag> { new() { TagId = 1, Slug = "pesca", Title = "Pesca" } });

        await _sut.ResolveAsync(new[] { "pesca" });

        _tags.Verify(t => t.InsertRangeAsync(It.IsAny<IEnumerable<Tag>>()), Times.Never);
    }

    [Fact]
    public async Task ResolveAsync_ShouldRejectMoreThanTenDistinctTags()
    {
        var act = () => _sut.ResolveAsync(Enumerable.Range(1, 11).Select(i => $"tag {i}"));

        await act.Should().ThrowAsync<ValidationException>();
        _tags.Verify(t => t.ListBySlugsAsync(It.IsAny<IEnumerable<string>>()), Times.Never);
    }

    [Fact]
    public async Task ResolveAsync_ShouldReturnEmpty_WithoutQuerying_WhenNoTags()
    {
        (await _sut.ResolveAsync(new[] { " ", "" })).Should().BeEmpty();
        _tags.Verify(t => t.ListBySlugsAsync(It.IsAny<IEnumerable<string>>()), Times.Never);
    }

    [Fact]
    public async Task MergeAsync_ShouldDelegateToRepository_AndReturnTarget()
    {
        _tags.Setup(t => t.GetByIdAsync(1)).ReturnsAsync(new Tag { TagId = 1, Slug = "pescaria", Title = "Pescaria" });
        _tags.Setup(t => t.GetByIdAsync(2)).ReturnsAsync(new Tag { TagId = 2, Slug = "pesca", Title = "Pesca" });
        _tags.Setup(t => t.CountArticlesAsync(2)).ReturnsAsync(3);

        var result = await _sut.MergeAsync(1, 2);

        result.TagId.Should().Be(2);
        result.ArticleCount.Should().Be(3);
        _tags.Verify(t => t.MergeAsync(1, 2), Times.Once);
    }

    [Fact]
    public async Task MergeAsync_ShouldRejectSameTag()
    {
        var act = () => _sut.MergeAsync(1, 1);

        await act.Should().ThrowAsync<ValidationException>();
        _tags.Verify(t => t.MergeAsync(It.IsAny<long>(), It.IsAny<long>()), Times.Never);
    }

    [Fact]
    public async Task MergeAsync_ShouldReturn404_WhenTargetDoesNotExist()
    {
        _tags.Setup(t => t.GetByIdAsync(1)).ReturnsAsync(new Tag { TagId = 1 });

        var act = () => _sut.MergeAsync(1, 2);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task InsertAsync_ShouldReturnConflict_WhenSlugExists()
    {
        _tags.Setup(t => t.GetBySlugAsync("pesca")).ReturnsAsync(new Tag { TagId = 1, Slug = "pesca" });

        var act = () => _sut.InsertAsync(new() { Title = "Pésca" });

        await act.Should().ThrowAsync<ConflictException>();
    }
}
