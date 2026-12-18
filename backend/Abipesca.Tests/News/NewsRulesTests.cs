using Abipesca.Domain.News;
using FluentAssertions;

namespace Abipesca.Tests.News;

public class NewsRulesTests
{
    [Theory]
    [InlineData("Pesca no Rio São Francisco", "pesca-no-rio-sao-francisco")]
    [InlineData("  Ação & Reação!!  ", "acao-reacao")]
    [InlineData("Café---com   leite", "cafe-com-leite")]
    [InlineData("!!!", "")]
    public void Normalize_ShouldProduceAsciiKebabCase(string title, string expected) =>
        SlugGenerator.Normalize(title, 220).Should().Be(expected);

    [Fact]
    public void Normalize_ShouldRespectMaxLength_WithoutTrailingHyphen()
    {
        var slug = SlugGenerator.Normalize("abcde fghij", 6);

        slug.Should().Be("abcde");
    }

    [Fact]
    public void NextAvailable_ShouldReturnBase_WhenFree() =>
        SlugGenerator.NextAvailable("pesca", new[] { "pesca-esportiva" }, 220).Should().Be("pesca");

    [Fact]
    public void NextAvailable_ShouldAppendNumericSuffix_WhenTaken() =>
        SlugGenerator.NextAvailable("pesca", new[] { "pesca", "pesca-2" }, 220).Should().Be("pesca-3");

    [Fact]
    public void NextAvailable_ShouldAvoidReservedRouteSegments() =>
        SlugGenerator.NextAvailable("categories", Array.Empty<string>(), 220, SlugGenerator.RESERVED_ARTICLE_SLUGS)
            .Should().Be("categories-2");

    [Fact]
    public void NextAvailable_ShouldKeepMaxLength_WithSuffix()
    {
        var baseSlug = new string('a', 10);

        var slug = SlugGenerator.NextAvailable(baseSlug, new[] { baseSlug }, 10);

        slug.Should().Be("aaaaaaaa-2");
    }

    [Fact]
    public void NormalizeTags_ShouldDeduplicateIgnoringCaseAccentsAndSpaces()
    {
        var tags = NewsRules.NormalizeTags(new[] { " Pesca ", "pesca", "PÉSCA", "", "  ", "Rio  Grande" });

        tags.Select(t => t.Slug).Should().Equal("pesca", "rio-grande");
        tags[0].Title.Should().Be("Pesca");
        tags[1].Title.Should().Be("Rio Grande");
    }

    [Theory]
    [InlineData("50%", "%50\\%%")]
    [InlineData("a_b", "%a\\_b%")]
    [InlineData("c:\\x", "%c:\\\\x%")]
    public void BuildContainsPattern_ShouldEscapeLikeWildcards(string term, string expected) =>
        NewsRules.BuildContainsPattern(term).Should().Be(expected);

    [Theory]
    [InlineData(0, 0, 1, 1)]
    [InlineData(-5, 500, 1, 50)]
    [InlineData(3, 20, 3, 20)]
    public void ClampPaging_ShouldKeepPageAndSizeInRange(int page, int size, int expectedPage, int expectedSize) =>
        NewsRules.ClampPaging(page, size).Should().Be((expectedPage, expectedSize));

    [Fact]
    public void WithDescendants_ShouldIncludeAllLevels()
    {
        var parents = new Dictionary<long, long?> { [1] = null, [2] = 1, [3] = 2, [4] = null };

        NewsRules.WithDescendants(1, parents).Should().BeEquivalentTo(new[] { 1L, 2L, 3L });
    }

    [Fact]
    public void CreatesCycle_ShouldDetectDeepCycle()
    {
        // A(1) → B(2) → C(3); moving A under C closes a cycle
        var parents = new Dictionary<long, long?> { [1] = null, [2] = 1, [3] = 2 };

        NewsRules.CreatesCycle(1, 3, parents).Should().BeTrue();
        NewsRules.CreatesCycle(1, 1, parents).Should().BeTrue();
        NewsRules.CreatesCycle(3, 1, parents).Should().BeFalse();
        NewsRules.CreatesCycle(2, null, parents).Should().BeFalse();
    }

    [Fact]
    public void ArticlesToMoveOnMerge_ShouldSkipArticlesAlreadyInTarget() =>
        NewsRules.ArticlesToMoveOnMerge(new long[] { 1, 2, 3 }, new long[] { 2, 9 }).Should().Equal(1, 3);

    [Fact]
    public void Truncate_ShouldCutOnWordBoundary()
    {
        NewsRules.Truncate("uma frase bem comprida", 12).Should().Be("uma frase");
    }
}
