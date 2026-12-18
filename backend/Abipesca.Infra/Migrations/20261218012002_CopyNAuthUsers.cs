using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Abipesca.Infra.Migrations
{
    /// <summary>
    /// One-time copy of the legacy NAuth users, roles and user_roles (same database) into the Abipesca
    /// tables, preserving ids so NNews/Bazzuca references stay valid. Runs only when public.users exists.
    /// Duplicate e-mails (case-insensitive): the lowest user_id wins. NAuth status = 1 → is_active.
    /// BCrypt hashes are kept and upgraded to PBKDF2 on the next login. Identity sequences are moved past
    /// the copied ids. The NAuth tables are never modified.
    /// </summary>
    public partial class CopyNAuthUsers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF to_regclass('public.users') IS NOT NULL THEN
                        INSERT INTO app_users (user_id, name, email, password_hash, is_admin, is_active, created_at, updated_at)
                        OVERRIDING SYSTEM VALUE
                        SELECT DISTINCT ON (lower(trim(u.email)))
                               u.user_id,
                               u.name,
                               lower(trim(u.email)),
                               NULLIF(u.password, ''),
                               COALESCE(u.is_admin, false),
                               u.status = 1,
                               u.created_at,
                               u.updated_at
                          FROM public.users u
                         WHERE COALESCE(trim(u.email), '') <> ''
                         ORDER BY lower(trim(u.email)), u.user_id
                        ON CONFLICT DO NOTHING;
                    END IF;

                    IF to_regclass('public.roles') IS NOT NULL THEN
                        INSERT INTO app_roles (role_id, slug, name)
                        OVERRIDING SYSTEM VALUE
                        SELECT DISTINCT ON (lower(trim(r.slug)))
                               r.role_id,
                               lower(trim(r.slug)),
                               r.name
                          FROM public.roles r
                         WHERE COALESCE(trim(r.slug), '') <> ''
                         ORDER BY lower(trim(r.slug)), r.role_id
                        ON CONFLICT DO NOTHING;
                    END IF;

                    IF to_regclass('public.user_roles') IS NOT NULL THEN
                        INSERT INTO app_user_roles (user_id, role_id)
                        SELECT ur.user_id, ur.role_id
                          FROM public.user_roles ur
                          JOIN app_users au ON au.user_id = ur.user_id
                          JOIN app_roles ar ON ar.role_id = ur.role_id
                        ON CONFLICT DO NOTHING;
                    END IF;

                    PERFORM setval(pg_get_serial_sequence('app_users', 'user_id'),
                                   COALESCE((SELECT max(user_id) FROM app_users), 0) + 1, false);
                    PERFORM setval(pg_get_serial_sequence('app_roles', 'role_id'),
                                   COALESCE((SELECT max(role_id) FROM app_roles), 0) + 1, false);
                END
                $$;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Irreversible data copy: rolling back the schema migration drops the tables.
        }
    }
}
