using System;
using System.Text.Json;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ReportAI.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddPatientsAndAudit : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "audit_log",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    professional_id = table.Column<Guid>(type: "uuid", nullable: true),
                    action = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    entity_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    entity_id = table.Column<Guid>(type: "uuid", nullable: true),
                    metadata = table.Column<JsonDocument>(type: "jsonb", nullable: true),
                    timestamp = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_audit_log", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "patients",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    initials = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: true),
                    encrypted_name = table.Column<byte[]>(type: "bytea", nullable: true),
                    encrypted_rut = table.Column<byte[]>(type: "bytea", nullable: true),
                    encrypted_name_tokens = table.Column<string[]>(type: "text[]", maxLength: 100, nullable: true),
                    birth_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    diagnosis_primary = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    diagnosis_secondary = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    referral_source = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    intake_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "active"),
                    discharged_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    discharge_reason = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    encrypted_context_notes = table.Column<byte[]>(type: "bytea", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    deleted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    deleted_by = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_patients", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "patient_professionals",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    patient_id = table.Column<Guid>(type: "uuid", nullable: false),
                    professional_id = table.Column<Guid>(type: "uuid", nullable: false),
                    relationship = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "primary"),
                    since = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_patient_professionals", x => x.id);
                    table.ForeignKey(
                        name: "FK_patient_professionals_patients_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patients",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_patient_professionals_professionals_professional_id",
                        column: x => x.professional_id,
                        principalTable: "professionals",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_audit_log_tenant_id_entity_type_entity_id",
                table: "audit_log",
                columns: new[] { "tenant_id", "entity_type", "entity_id" });

            migrationBuilder.CreateIndex(
                name: "IX_audit_log_tenant_id_timestamp",
                table: "audit_log",
                columns: new[] { "tenant_id", "timestamp" },
                descending: new[] { false, true });

            migrationBuilder.CreateIndex(
                name: "IX_patient_professionals_patient_id",
                table: "patient_professionals",
                column: "patient_id",
                filter: "active = TRUE");

            migrationBuilder.CreateIndex(
                name: "IX_patient_professionals_patient_id_professional_id",
                table: "patient_professionals",
                columns: new[] { "patient_id", "professional_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_patient_professionals_professional_id",
                table: "patient_professionals",
                column: "professional_id",
                filter: "active = TRUE");

            migrationBuilder.CreateIndex(
                name: "IX_patients_tenant_id_code",
                table: "patients",
                columns: new[] { "tenant_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_patients_tenant_id_diagnosis_primary",
                table: "patients",
                columns: new[] { "tenant_id", "diagnosis_primary" },
                filter: "deleted_at IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_patients_tenant_id_status",
                table: "patients",
                columns: new[] { "tenant_id", "status" },
                filter: "deleted_at IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "audit_log");

            migrationBuilder.DropTable(
                name: "patient_professionals");

            migrationBuilder.DropTable(
                name: "patients");
        }
    }
}
