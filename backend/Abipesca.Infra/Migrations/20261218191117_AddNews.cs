using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Abipesca.Infra.Migrations
{
    /// <inheritdoc />
    public partial class AddNews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "news_categories",
                columns: table => new
                {
                    category_id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    parent_id = table.Column<long>(type: "bigint", nullable: true),
                    title = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    slug = table.Column<string>(type: "character varying(140)", maxLength: 140, nullable: false),
                    sort_order = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    created_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("news_categories_pkey", x => x.category_id);
                    table.ForeignKey(
                        name: "fk_news_category_parent",
                        column: x => x.parent_id,
                        principalTable: "news_categories",
                        principalColumn: "category_id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "news_tags",
                columns: table => new
                {
                    tag_id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    title = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    slug = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("news_tags_pkey", x => x.tag_id);
                });

            migrationBuilder.CreateTable(
                name: "news_articles",
                columns: table => new
                {
                    article_id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    category_id = table.Column<long>(type: "bigint", nullable: false),
                    author_id = table.Column<long>(type: "bigint", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    slug = table.Column<string>(type: "character varying(220)", maxLength: 220, nullable: false),
                    summary = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    content = table.Column<string>(type: "text", nullable: false),
                    content_type = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                    cover_image_key = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: true),
                    published_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("news_articles_pkey", x => x.article_id);
                    table.ForeignKey(
                        name: "fk_news_article_author",
                        column: x => x.author_id,
                        principalTable: "app_users",
                        principalColumn: "user_id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_news_article_category",
                        column: x => x.category_id,
                        principalTable: "news_categories",
                        principalColumn: "category_id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "news_article_roles",
                columns: table => new
                {
                    article_id = table.Column<long>(type: "bigint", nullable: false),
                    role_slug = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("news_article_roles_pkey", x => new { x.article_id, x.role_slug });
                    table.ForeignKey(
                        name: "fk_news_article_role_article",
                        column: x => x.article_id,
                        principalTable: "news_articles",
                        principalColumn: "article_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "news_article_tags",
                columns: table => new
                {
                    article_id = table.Column<long>(type: "bigint", nullable: false),
                    tag_id = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("news_article_tags_pkey", x => new { x.article_id, x.tag_id });
                    table.ForeignKey(
                        name: "fk_news_article_tag_article",
                        column: x => x.article_id,
                        principalTable: "news_articles",
                        principalColumn: "article_id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_news_article_tag_tag",
                        column: x => x.tag_id,
                        principalTable: "news_tags",
                        principalColumn: "tag_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_news_article_tags_tag_id",
                table: "news_article_tags",
                column: "tag_id");

            migrationBuilder.CreateIndex(
                name: "ix_news_articles_author_id",
                table: "news_articles",
                column: "author_id");

            migrationBuilder.CreateIndex(
                name: "ix_news_articles_category_id",
                table: "news_articles",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "ix_news_articles_slug",
                table: "news_articles",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_news_articles_status_published_at",
                table: "news_articles",
                columns: new[] { "status", "published_at" },
                descending: new[] { false, true });

            migrationBuilder.CreateIndex(
                name: "ix_news_categories_parent_id",
                table: "news_categories",
                column: "parent_id");

            migrationBuilder.CreateIndex(
                name: "ix_news_categories_slug",
                table: "news_categories",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_news_tags_slug",
                table: "news_tags",
                column: "slug",
                unique: true);

            // Same title only under different parents (root included: NULLS NOT DISTINCT, PostgreSQL 15+).
            migrationBuilder.Sql(
                "CREATE UNIQUE INDEX ix_news_categories_parent_title ON news_categories (parent_id, lower(title)) NULLS NOT DISTINCT;");

            // Role allowed to write news (besides admins). Kept on rollback: it may already be assigned.
            migrationBuilder.Sql(
                "INSERT INTO app_roles (slug, name) VALUES ('editor', 'Editor') ON CONFLICT (slug) DO NOTHING;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "news_article_roles");

            migrationBuilder.DropTable(
                name: "news_article_tags");

            migrationBuilder.DropTable(
                name: "news_articles");

            migrationBuilder.DropTable(
                name: "news_tags");

            migrationBuilder.DropTable(
                name: "news_categories");
        }
    }
}
