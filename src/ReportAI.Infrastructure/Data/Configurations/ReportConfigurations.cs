using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class TemplateConfiguration : IEntityTypeConfiguration<Template>
{
    public void Configure(EntityTypeBuilder<Template> builder)
    {
        builder.ToTable("templates");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(t => t.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(t => t.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(t => t.ReportType).HasColumnName("report_type").HasMaxLength(20).IsRequired();
        builder.Property(t => t.SpecialtyTags).HasColumnName("specialty_tags");
        builder.Property(t => t.Version).HasColumnName("version").HasDefaultValue(1).IsRequired();
        builder.Property(t => t.ParentTemplateId).HasColumnName("parent_template_id");
        builder.Property(t => t.IsCurrent).HasColumnName("is_current").HasDefaultValue(true).IsRequired();
        builder.Property(t => t.Sections).HasColumnName("sections").HasColumnType("jsonb").IsRequired();
        builder.Property(t => t.DocxTemplateUrl).HasColumnName("docx_template_url").HasMaxLength(500);
        builder.Property(t => t.Active).HasColumnName("active").HasDefaultValue(true).IsRequired();
        builder.Property(t => t.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(t => t.CreatedBy).HasColumnName("created_by");
        builder.Property(t => t.IsSystemTemplate).HasColumnName("is_system_template").HasDefaultValue(false).IsRequired();
        builder.Property(t => t.Description).HasColumnName("description").HasMaxLength(1000);
        builder.Property(t => t.AutoSelectRules).HasColumnName("auto_select_rules").HasColumnType("jsonb");
        builder.Property(t => t.ExamplePreview).HasColumnName("example_preview").HasMaxLength(5000);

        builder.HasIndex(t => new { t.TenantId, t.Name, t.ReportType })
            .IsUnique().HasFilter("is_current = TRUE AND active = TRUE");
        builder.HasIndex(t => new { t.TenantId, t.ReportType, t.IsCurrent })
            .HasFilter("active = TRUE");

        builder.HasIndex(t => t.IsSystemTemplate).HasFilter("is_system_template = TRUE");

        builder.HasOne(t => t.ParentTemplate).WithMany().HasForeignKey(t => t.ParentTemplateId);
    }
}

public class ReportConfiguration : IEntityTypeConfiguration<Report>
{
    public void Configure(EntityTypeBuilder<Report> builder)
    {
        builder.ToTable("reports");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(r => r.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(r => r.PatientId).HasColumnName("patient_id").IsRequired();
        builder.Property(r => r.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(r => r.SessionId).HasColumnName("session_id");
        builder.Property(r => r.TemplateId).HasColumnName("template_id").IsRequired();
        builder.Property(r => r.ReportType).HasColumnName("report_type").HasMaxLength(20).IsRequired();
        builder.Property(r => r.Version).HasColumnName("version").HasDefaultValue(1).IsRequired();
        builder.Property(r => r.Status).HasColumnName("status").HasMaxLength(20).HasDefaultValue("draft").IsRequired();
        builder.Property(r => r.GeneratedContent).HasColumnName("generated_content").HasColumnType("jsonb");
        builder.Property(r => r.FinalContent).HasColumnName("final_content").HasColumnType("jsonb");
        builder.Property(r => r.SectionsConfirmed).HasColumnName("sections_confirmed");
        builder.Property(r => r.ValidationAnswers).HasColumnName("validation_answers").HasColumnType("jsonb");
        builder.Property(r => r.EditDiff).HasColumnName("edit_diff").HasColumnType("jsonb");
        builder.Property(r => r.GenerationMetadata).HasColumnName("generation_metadata").HasColumnType("jsonb");
        builder.Property(r => r.ExportedFileUrl).HasColumnName("exported_file_url").HasMaxLength(500);
        builder.Property(r => r.ExportedAt).HasColumnName("exported_at");
        builder.Property(r => r.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(r => r.UpdatedAt).HasColumnName("updated_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(r => r.DeletedAt).HasColumnName("deleted_at");
        builder.Property(r => r.DeletedBy).HasColumnName("deleted_by");

        builder.HasIndex(r => new { r.ProfessionalId, r.Status, r.CreatedAt }).IsDescending(false, false, true).HasFilter("deleted_at IS NULL");
        builder.HasIndex(r => new { r.PatientId, r.CreatedAt }).IsDescending(false, true).HasFilter("deleted_at IS NULL");
        builder.HasIndex(r => new { r.TenantId, r.Status, r.UpdatedAt }).IsDescending(false, false, true).HasFilter("deleted_at IS NULL");
        builder.HasIndex(r => r.TemplateId);

        // Builder mode fields
        builder.Property(r => r.BuilderMode).HasColumnName("builder_mode").HasMaxLength(20).HasDefaultValue("classic").IsRequired();
        builder.Property(r => r.CurrentSectionIndex).HasColumnName("current_section_index");
        builder.Property(r => r.BuilderState).HasColumnName("builder_state").HasColumnType("jsonb");

        // Living builder fields
        builder.Property(r => r.DocumentContent).HasColumnName("document_content").HasColumnType("jsonb");
        builder.Property(r => r.PlainTextContent).HasColumnName("plain_text_content");
        builder.Property(r => r.ContentFormat).HasColumnName("content_format").HasMaxLength(20).HasDefaultValue("sections").IsRequired();

        builder.HasOne(r => r.Patient).WithMany().HasForeignKey(r => r.PatientId);
        builder.HasOne(r => r.Professional).WithMany().HasForeignKey(r => r.ProfessionalId);
        builder.HasOne(r => r.Session).WithMany().HasForeignKey(r => r.SessionId);
        builder.HasOne(r => r.Template).WithMany().HasForeignKey(r => r.TemplateId);
    }
}

public class ReportSessionConfiguration : IEntityTypeConfiguration<ReportSession>
{
    public void Configure(EntityTypeBuilder<ReportSession> builder)
    {
        builder.ToTable("report_sessions");
        builder.HasKey(rs => rs.Id);
        builder.Property(rs => rs.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(rs => rs.ReportId).HasColumnName("report_id").IsRequired();
        builder.Property(rs => rs.SessionId).HasColumnName("session_id").IsRequired();
        builder.Property(rs => rs.SortOrder).HasColumnName("sort_order").HasDefaultValue(0).IsRequired();

        builder.HasIndex(rs => new { rs.ReportId, rs.SessionId }).IsUnique();
        builder.HasIndex(rs => new { rs.ReportId, rs.SortOrder });

        builder.HasOne(rs => rs.Report).WithMany(r => r.ReportSessions).HasForeignKey(rs => rs.ReportId);
        builder.HasOne(rs => rs.Session).WithMany().HasForeignKey(rs => rs.SessionId);
    }
}

public class GenerationJobConfiguration : IEntityTypeConfiguration<GenerationJob>
{
    public void Configure(EntityTypeBuilder<GenerationJob> builder)
    {
        builder.ToTable("generation_jobs");
        builder.HasKey(gj => gj.Id);
        builder.Property(gj => gj.Id).HasColumnName("id"); // No default - uses generation_id
        builder.Property(gj => gj.ReportId).HasColumnName("report_id").IsRequired();
        builder.Property(gj => gj.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(gj => gj.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(gj => gj.Status).HasColumnName("status").HasMaxLength(20).HasDefaultValue("queued").IsRequired();
        builder.Property(gj => gj.CurrentStep).HasColumnName("current_step").HasDefaultValue(0).IsRequired();
        builder.Property(gj => gj.StepsCompleted).HasColumnName("steps_completed").HasColumnType("jsonb").IsRequired();
        builder.Property(gj => gj.ErrorLog).HasColumnName("error_log").HasColumnType("jsonb");
        builder.Property(gj => gj.StartedAt).HasColumnName("started_at");
        builder.Property(gj => gj.CompletedAt).HasColumnName("completed_at");
        builder.Property(gj => gj.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();

        builder.HasIndex(gj => new { gj.ReportId, gj.CreatedAt }).IsDescending(false, true);
        builder.HasIndex(gj => gj.ReportId).IsUnique().HasFilter("status IN ('queued', 'processing')");

        builder.HasOne(gj => gj.Report).WithMany(r => r.GenerationJobs).HasForeignKey(gj => gj.ReportId);
    }
}
