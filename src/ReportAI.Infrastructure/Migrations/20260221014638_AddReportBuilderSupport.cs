using System;
using System.Text.Json;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ReportAI.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddReportBuilderSupport : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "builder_mode",
                table: "reports",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "classic");

            migrationBuilder.AddColumn<JsonDocument>(
                name: "builder_state",
                table: "reports",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "current_section_index",
                table: "reports",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "report_sessions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    report_id = table.Column<Guid>(type: "uuid", nullable: false),
                    session_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sort_order = table.Column<int>(type: "integer", nullable: false, defaultValue: 0)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_report_sessions", x => x.id);
                    table.ForeignKey(
                        name: "FK_report_sessions_reports_report_id",
                        column: x => x.report_id,
                        principalTable: "reports",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_report_sessions_sessions_session_id",
                        column: x => x.session_id,
                        principalTable: "sessions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_report_sessions_report_id_session_id",
                table: "report_sessions",
                columns: new[] { "report_id", "session_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_report_sessions_report_id_sort_order",
                table: "report_sessions",
                columns: new[] { "report_id", "sort_order" });

            migrationBuilder.CreateIndex(
                name: "IX_report_sessions_session_id",
                table: "report_sessions",
                column: "session_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "report_sessions");

            migrationBuilder.DropColumn(
                name: "builder_mode",
                table: "reports");

            migrationBuilder.DropColumn(
                name: "builder_state",
                table: "reports");

            migrationBuilder.DropColumn(
                name: "current_section_index",
                table: "reports");
        }
    }
}
