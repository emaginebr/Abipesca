using Abipesca.Domain.Ai;
using Abipesca.Domain.Alerts;
using Abipesca.Domain.Models;
using Abipesca.Domain.News;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Context;

public class AbipescaContext : DbContext
{
    public AbipescaContext(DbContextOptions<AbipescaContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<PasswordReset> PasswordResets => Set<PasswordReset>();

    // News module (news_* tables; NNews tables are never mapped here)
    public DbSet<Article> NewsArticles => Set<Article>();
    public DbSet<Category> NewsCategories => Set<Category>();
    public DbSet<Tag> NewsTags => Set<Tag>();
    public DbSet<ArticleTag> NewsArticleTags => Set<ArticleTag>();
    public DbSet<ArticleRole> NewsArticleRoles => Set<ArticleRole>();

    // AI generations (quota + audit)
    public DbSet<AiGeneration> AiGenerations => Set<AiGeneration>();

    // Member alerts + Web Push
    public DbSet<Alert> Alerts => Set<Alert>();
    public DbSet<PushSubscription> PushSubscriptions => Set<PushSubscription>();
    public DbSet<AlertRead> AlertReads => Set<AlertRead>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
        configurationBuilder.Properties<DateTime?>().HaveConversion<NullableUtcDateTimeConverter>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("app_users");
            entity.HasKey(e => e.UserId).HasName("app_users_pkey");
            entity.Property(e => e.UserId).HasColumnName("user_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.Name).HasColumnName("name").HasMaxLength(120).IsRequired();
            entity.Property(e => e.Email).HasColumnName("email").HasMaxLength(180).IsRequired();
            entity.Property(e => e.PasswordHash).HasColumnName("password_hash").HasMaxLength(255);
            entity.Property(e => e.IsAdmin).HasColumnName("is_admin").HasDefaultValue(false);
            entity.Property(e => e.IsActive).HasColumnName("is_active").HasDefaultValue(true);
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamp without time zone");
            entity.HasIndex(e => e.Email).IsUnique().HasDatabaseName("ix_app_users_email");
            entity.Ignore(e => e.RoleSlugs);
        });

        modelBuilder.Entity<Role>(entity =>
        {
            entity.ToTable("app_roles");
            entity.HasKey(e => e.RoleId).HasName("app_roles_pkey");
            entity.Property(e => e.RoleId).HasColumnName("role_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.Slug).HasColumnName("slug").HasMaxLength(80).IsRequired();
            entity.Property(e => e.Name).HasColumnName("name").HasMaxLength(80).IsRequired();
            entity.HasIndex(e => e.Slug).IsUnique().HasDatabaseName("ix_app_roles_slug");
        });

        modelBuilder.Entity<UserRole>(entity =>
        {
            entity.ToTable("app_user_roles");
            entity.HasKey(e => new { e.UserId, e.RoleId }).HasName("app_user_roles_pkey");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.RoleId).HasColumnName("role_id");
            entity.HasIndex(e => e.RoleId).HasDatabaseName("ix_app_user_roles_role_id");
            entity.HasOne(e => e.User).WithMany(u => u.UserRoles).HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull).HasConstraintName("fk_app_user_role_user");
            entity.HasOne(e => e.Role).WithMany(r => r.UserRoles).HasForeignKey(e => e.RoleId)
                .OnDelete(DeleteBehavior.ClientSetNull).HasConstraintName("fk_app_user_role_role");
        });

        modelBuilder.Entity<PasswordReset>(entity =>
        {
            entity.ToTable("password_resets");
            entity.HasKey(e => e.PasswordResetId).HasName("password_resets_pkey");
            entity.Property(e => e.PasswordResetId).HasColumnName("password_reset_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.TokenHash).HasColumnName("token_hash").HasMaxLength(64).IsRequired();
            entity.Property(e => e.ExpiresAt).HasColumnName("expires_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.UsedAt).HasColumnName("used_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasColumnType("timestamp without time zone");
            entity.HasIndex(e => e.TokenHash).IsUnique().HasDatabaseName("ix_password_resets_token_hash");
            entity.HasIndex(e => e.UserId).HasDatabaseName("ix_password_resets_user_id");
            entity.HasOne(e => e.User).WithMany().HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull).HasConstraintName("fk_app_user_password_reset");
        });

        ConfigureNews(modelBuilder);
        ConfigureAlerts(modelBuilder);

        modelBuilder.Entity<AiGeneration>(entity =>
        {
            entity.ToTable("ai_generations");
            entity.HasKey(e => e.AiGenerationId).HasName("ai_generations_pkey");
            entity.Property(e => e.AiGenerationId).HasColumnName("ai_generation_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Success).HasColumnName("success");
            entity.Property(e => e.ArticleId).HasColumnName("article_id");
            entity.Property(e => e.ImageKey).HasColumnName("image_key").HasMaxLength(512);
            entity.Property(e => e.Error).HasColumnName("error").HasMaxLength(AiGeneration.ERROR_MAX_LENGTH);
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasColumnType("timestamp without time zone");
            entity.HasIndex(e => new { e.UserId, e.CreatedAt }).HasDatabaseName("ix_ai_generations_user_id_created_at");
            entity.HasOne<User>().WithMany().HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict).HasConstraintName("fk_ai_generation_user");
        });
    }

    private static void ConfigureNews(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>(entity =>
        {
            entity.ToTable("news_categories");
            entity.HasKey(e => e.CategoryId).HasName("news_categories_pkey");
            entity.Property(e => e.CategoryId).HasColumnName("category_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.ParentId).HasColumnName("parent_id");
            entity.Property(e => e.Title).HasColumnName("title").HasMaxLength(120).IsRequired();
            entity.Property(e => e.Slug).HasColumnName("slug").HasMaxLength(140).IsRequired();
            entity.Property(e => e.SortOrder).HasColumnName("sort_order").HasDefaultValue(0);
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamp without time zone");
            entity.HasIndex(e => e.Slug).IsUnique().HasDatabaseName("ix_news_categories_slug");
            entity.HasIndex(e => e.ParentId).HasDatabaseName("ix_news_categories_parent_id");
            // unique (parent_id, lower(title)) NULLS NOT DISTINCT is created by SQL in the AddNews migration
            entity.HasOne(e => e.Parent).WithMany().HasForeignKey(e => e.ParentId)
                .OnDelete(DeleteBehavior.Restrict).HasConstraintName("fk_news_category_parent");
        });

        modelBuilder.Entity<Article>(entity =>
        {
            entity.ToTable("news_articles");
            entity.HasKey(e => e.ArticleId).HasName("news_articles_pkey");
            entity.Property(e => e.ArticleId).HasColumnName("article_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.CategoryId).HasColumnName("category_id");
            entity.Property(e => e.AuthorId).HasColumnName("author_id");
            entity.Property(e => e.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
            entity.Property(e => e.Slug).HasColumnName("slug").HasMaxLength(220).IsRequired();
            entity.Property(e => e.Summary).HasColumnName("summary").HasMaxLength(400);
            entity.Property(e => e.Content).HasColumnName("content").HasColumnType("text").IsRequired();
            entity.Property(e => e.ContentType).HasColumnName("content_type").HasConversion<int>();
            entity.Property(e => e.Status).HasColumnName("status").HasConversion<int>().HasDefaultValue(ArticleStatus.Draft).HasSentinel(0);
            entity.Property(e => e.CoverImageKey).HasColumnName("cover_image_key").HasMaxLength(512);
            entity.Property(e => e.PublishedAt).HasColumnName("published_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamp without time zone");
            entity.HasIndex(e => e.Slug).IsUnique().HasDatabaseName("ix_news_articles_slug");
            entity.HasIndex(e => new { e.Status, e.PublishedAt }).IsDescending(false, true)
                .HasDatabaseName("ix_news_articles_status_published_at");
            entity.HasIndex(e => e.CategoryId).HasDatabaseName("ix_news_articles_category_id");
            entity.HasIndex(e => e.AuthorId).HasDatabaseName("ix_news_articles_author_id");
            entity.HasOne(e => e.Category).WithMany().HasForeignKey(e => e.CategoryId)
                .OnDelete(DeleteBehavior.Restrict).HasConstraintName("fk_news_article_category");
            entity.HasOne(e => e.Author).WithMany().HasForeignKey(e => e.AuthorId)
                .OnDelete(DeleteBehavior.Restrict).HasConstraintName("fk_news_article_author");
            entity.Ignore(e => e.IsSlugLocked);
            entity.Ignore(e => e.CanBeDeleted);
        });

        modelBuilder.Entity<Tag>(entity =>
        {
            entity.ToTable("news_tags");
            entity.HasKey(e => e.TagId).HasName("news_tags_pkey");
            entity.Property(e => e.TagId).HasColumnName("tag_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.Title).HasColumnName("title").HasMaxLength(60).IsRequired();
            entity.Property(e => e.Slug).HasColumnName("slug").HasMaxLength(80).IsRequired();
            entity.HasIndex(e => e.Slug).IsUnique().HasDatabaseName("ix_news_tags_slug");
        });

        modelBuilder.Entity<ArticleTag>(entity =>
        {
            entity.ToTable("news_article_tags");
            entity.HasKey(e => new { e.ArticleId, e.TagId }).HasName("news_article_tags_pkey");
            entity.Property(e => e.ArticleId).HasColumnName("article_id");
            entity.Property(e => e.TagId).HasColumnName("tag_id");
            entity.HasIndex(e => e.TagId).HasDatabaseName("ix_news_article_tags_tag_id");
            entity.HasOne(e => e.Article).WithMany(a => a.ArticleTags).HasForeignKey(e => e.ArticleId)
                .OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_news_article_tag_article");
            entity.HasOne(e => e.Tag).WithMany().HasForeignKey(e => e.TagId)
                .OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_news_article_tag_tag");
        });

        modelBuilder.Entity<ArticleRole>(entity =>
        {
            entity.ToTable("news_article_roles");
            entity.HasKey(e => new { e.ArticleId, e.RoleSlug }).HasName("news_article_roles_pkey");
            entity.Property(e => e.ArticleId).HasColumnName("article_id");
            entity.Property(e => e.RoleSlug).HasColumnName("role_slug").HasMaxLength(80);
            entity.HasOne(e => e.Article).WithMany(a => a.Roles).HasForeignKey(e => e.ArticleId)
                .OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_news_article_role_article");
        });
    }

    private static void ConfigureAlerts(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Alert>(entity =>
        {
            entity.ToTable("alerts");
            entity.HasKey(e => e.AlertId).HasName("alerts_pkey");
            entity.Property(e => e.AlertId).HasColumnName("alert_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.Kind).HasColumnName("kind").HasConversion<int>().IsRequired();
            entity.Property(e => e.Source).HasColumnName("source").HasConversion<int>().IsRequired();
            entity.Property(e => e.Message).HasColumnName("message").HasMaxLength(AlertCatalog.MESSAGE_MAX_LENGTH).IsRequired();
            entity.Property(e => e.Icon).HasColumnName("icon").HasMaxLength(AlertCatalog.ICON_MAX_LENGTH).IsRequired();
            entity.Property(e => e.Color).HasColumnName("color").HasMaxLength(AlertCatalog.COLOR_MAX_LENGTH).IsRequired();
            entity.Property(e => e.ArticleId).HasColumnName("article_id");
            entity.Property(e => e.CategoryId).HasColumnName("category_id");
            entity.Property(e => e.ExternalUrl).HasColumnName("external_url").HasMaxLength(AlertCatalog.EXTERNAL_URL_MAX_LENGTH);
            entity.Property(e => e.Status).HasColumnName("status").HasConversion<int>().IsRequired();
            entity.Property(e => e.PublishedAt).HasColumnName("published_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.PushSentAt).HasColumnName("push_sent_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.AuthorId).HasColumnName("author_id");
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamp without time zone");
            entity.HasIndex(e => new { e.Status, e.PublishedAt }).HasDatabaseName("ix_alerts_status_published_at");
            entity.HasIndex(e => e.ArticleId).IsUnique().HasFilter("source = 2").HasDatabaseName("ux_alerts_article_source");
            entity.HasIndex(e => e.PushSentAt).HasFilter("status = 2 AND push_sent_at IS NULL").HasDatabaseName("ix_alerts_push_pending");
            entity.HasOne(e => e.Article).WithMany().HasForeignKey(e => e.ArticleId)
                .OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_alert_article");
            entity.HasIndex(e => e.CategoryId).HasDatabaseName("ix_alerts_category_id");
            entity.HasOne(e => e.Category).WithMany().HasForeignKey(e => e.CategoryId)
                .OnDelete(DeleteBehavior.SetNull).HasConstraintName("fk_alert_category");
            entity.HasOne(e => e.Author).WithMany().HasForeignKey(e => e.AuthorId)
                .OnDelete(DeleteBehavior.Restrict).HasConstraintName("fk_alert_author");
        });

        modelBuilder.Entity<PushSubscription>(entity =>
        {
            entity.ToTable("push_subscriptions");
            entity.HasKey(e => e.PushSubscriptionId).HasName("push_subscriptions_pkey");
            entity.Property(e => e.PushSubscriptionId).HasColumnName("push_subscription_id").UseIdentityByDefaultColumn();
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Endpoint).HasColumnName("endpoint").HasMaxLength(2048).IsRequired();
            entity.Property(e => e.P256dh).HasColumnName("p256dh").HasMaxLength(256).IsRequired();
            entity.Property(e => e.Auth).HasColumnName("auth").HasMaxLength(128).IsRequired();
            entity.Property(e => e.UserAgent).HasColumnName("user_agent").HasMaxLength(512);
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasColumnType("timestamp without time zone");
            entity.Property(e => e.LastSuccessAt).HasColumnName("last_success_at").HasColumnType("timestamp without time zone");
            entity.HasIndex(e => e.Endpoint).IsUnique().HasDatabaseName("ux_push_subscriptions_endpoint");
            entity.HasIndex(e => e.UserId).HasDatabaseName("ix_push_subscriptions_user_id");
            entity.HasOne<User>().WithMany().HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_push_subscription_user");
        });

        modelBuilder.Entity<AlertRead>(entity =>
        {
            entity.ToTable("alert_reads");
            entity.HasKey(e => e.UserId).HasName("alert_reads_pkey");
            entity.Property(e => e.UserId).HasColumnName("user_id").ValueGeneratedNever();
            entity.Property(e => e.LastReadAt).HasColumnName("last_read_at").HasColumnType("timestamp without time zone");
            entity.HasOne<User>().WithMany().HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_alert_read_user");
        });
    }
}
