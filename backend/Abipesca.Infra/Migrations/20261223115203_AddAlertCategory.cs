using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Abipesca.Infra.Migrations
{
    /// <inheritdoc />
    public partial class AddAlertCategory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<long>(
                name: "category_id",
                table: "alerts",
                type: "bigint",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_alerts_category_id",
                table: "alerts",
                column: "category_id");

            migrationBuilder.AddForeignKey(
                name: "fk_alert_category",
                table: "alerts",
                column: "category_id",
                principalTable: "news_categories",
                principalColumn: "category_id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_alert_category",
                table: "alerts");

            migrationBuilder.DropIndex(
                name: "ix_alerts_category_id",
                table: "alerts");

            migrationBuilder.DropColumn(
                name: "category_id",
                table: "alerts");
        }
    }
}
