using Abipesca.Domain.Models;
using Microsoft.EntityFrameworkCore;

namespace Abipesca.Infra.Context;

public class AbipescaContext : DbContext
{
    public AbipescaContext(DbContextOptions<AbipescaContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<PasswordReset> PasswordResets => Set<PasswordReset>();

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
    }
}
