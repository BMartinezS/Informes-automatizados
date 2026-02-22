using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class SessionConfiguration : IEntityTypeConfiguration<Session>
{
    public void Configure(EntityTypeBuilder<Session> builder)
    {
        builder.ToTable("sessions");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(s => s.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(s => s.PatientId).HasColumnName("patient_id").IsRequired();
        builder.Property(s => s.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(s => s.SessionNumber).HasColumnName("session_number").IsRequired();
        builder.Property(s => s.SessionDate).HasColumnName("session_date").IsRequired();
        builder.Property(s => s.DurationMinutes).HasColumnName("duration_minutes");
        builder.Property(s => s.InputMode).HasColumnName("input_mode").HasMaxLength(10).HasDefaultValue("text").IsRequired();
        builder.Property(s => s.RawNotes).HasColumnName("raw_notes");
        builder.Property(s => s.AudioUrl).HasColumnName("audio_url").HasMaxLength(500);
        builder.Property(s => s.Transcription).HasColumnName("transcription");
        builder.Property(s => s.TranscriptionReviewed).HasColumnName("transcription_reviewed").HasDefaultValue(false).IsRequired();
        builder.Property(s => s.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(s => s.DeletedAt).HasColumnName("deleted_at");
        builder.Property(s => s.DeletedBy).HasColumnName("deleted_by");

        builder.HasIndex(s => new { s.PatientId, s.SessionDate }).IsDescending(false, true).HasFilter("deleted_at IS NULL");
        builder.HasIndex(s => new { s.ProfessionalId, s.SessionDate }).IsDescending(false, true).HasFilter("deleted_at IS NULL");
        builder.HasIndex(s => new { s.TenantId, s.SessionDate }).IsDescending(false, true).HasFilter("deleted_at IS NULL");

        builder.HasOne(s => s.Patient).WithMany().HasForeignKey(s => s.PatientId);
        builder.HasOne(s => s.Professional).WithMany().HasForeignKey(s => s.ProfessionalId);
    }
}

public class SessionObjectiveConfiguration : IEntityTypeConfiguration<SessionObjective>
{
    public void Configure(EntityTypeBuilder<SessionObjective> builder)
    {
        builder.ToTable("session_objectives");
        builder.HasKey(so => so.Id);
        builder.Property(so => so.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(so => so.SessionId).HasColumnName("session_id").IsRequired();
        builder.Property(so => so.ObjectiveId).HasColumnName("objective_id").IsRequired();
        builder.Property(so => so.AchievementLevel).HasColumnName("achievement_level").HasMaxLength(25).HasDefaultValue("in_progress").IsRequired();
        builder.Property(so => so.Notes).HasColumnName("notes");
        builder.Property(so => so.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();

        builder.HasIndex(so => new { so.SessionId, so.ObjectiveId }).IsUnique();
        builder.HasIndex(so => new { so.ObjectiveId, so.CreatedAt });
        builder.HasIndex(so => so.SessionId);

        builder.HasOne(so => so.Session).WithMany(s => s.SessionObjectives).HasForeignKey(so => so.SessionId);
        builder.HasOne(so => so.Objective).WithMany().HasForeignKey(so => so.ObjectiveId);
    }
}

public class InstrumentConfiguration : IEntityTypeConfiguration<Instrument>
{
    public void Configure(EntityTypeBuilder<Instrument> builder)
    {
        builder.ToTable("instruments");
        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(i => i.TenantId).HasColumnName("tenant_id");
        builder.Property(i => i.Name).HasColumnName("name").HasMaxLength(100).IsRequired();
        builder.Property(i => i.Category).HasColumnName("category").HasMaxLength(20).HasDefaultValue("standardized").IsRequired();
        builder.Property(i => i.SpecialtyTags).HasColumnName("specialty_tags");
        builder.Property(i => i.Description).HasColumnName("description");
        builder.Property(i => i.Schema).HasColumnName("schema").HasColumnType("jsonb").IsRequired();
        builder.Property(i => i.NormativeData).HasColumnName("normative_data").HasColumnType("jsonb");
        builder.Property(i => i.Active).HasColumnName("active").HasDefaultValue(true).IsRequired();
        builder.Property(i => i.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();

        builder.HasIndex(i => i.TenantId).HasFilter("active = TRUE");
    }
}

public class SessionInstrumentConfiguration : IEntityTypeConfiguration<SessionInstrument>
{
    public void Configure(EntityTypeBuilder<SessionInstrument> builder)
    {
        builder.ToTable("session_instruments");
        builder.HasKey(si => si.Id);
        builder.Property(si => si.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(si => si.SessionId).HasColumnName("session_id").IsRequired();
        builder.Property(si => si.PatientId).HasColumnName("patient_id").IsRequired();
        builder.Property(si => si.InstrumentId).HasColumnName("instrument_id").IsRequired();
        builder.Property(si => si.Scores).HasColumnName("scores").HasColumnType("jsonb").IsRequired();
        builder.Property(si => si.Observations).HasColumnName("observations");
        builder.Property(si => si.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();

        builder.HasIndex(si => new { si.PatientId, si.InstrumentId, si.CreatedAt });
        builder.HasIndex(si => si.SessionId);

        builder.HasOne(si => si.Session).WithMany(s => s.SessionInstruments).HasForeignKey(si => si.SessionId);
        builder.HasOne(si => si.Patient).WithMany().HasForeignKey(si => si.PatientId);
        builder.HasOne(si => si.Instrument).WithMany().HasForeignKey(si => si.InstrumentId);
    }
}

public class InterventionPlanConfiguration : IEntityTypeConfiguration<InterventionPlan>
{
    public void Configure(EntityTypeBuilder<InterventionPlan> builder)
    {
        builder.ToTable("intervention_plans");
        builder.HasKey(ip => ip.Id);
        builder.Property(ip => ip.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(ip => ip.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(ip => ip.PatientId).HasColumnName("patient_id").IsRequired();
        builder.Property(ip => ip.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(ip => ip.PlanType).HasColumnName("plan_type").HasMaxLength(20).IsRequired();
        builder.Property(ip => ip.TheoreticalFramework).HasColumnName("theoretical_framework").HasMaxLength(100);
        builder.Property(ip => ip.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(ip => ip.ReviewDate).HasColumnName("review_date");
        builder.Property(ip => ip.Status).HasColumnName("status").HasMaxLength(20).HasDefaultValue("active").IsRequired();
        builder.Property(ip => ip.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(ip => ip.DeletedAt).HasColumnName("deleted_at");
        builder.Property(ip => ip.DeletedBy).HasColumnName("deleted_by");

        builder.HasIndex(ip => new { ip.PatientId, ip.Status }).HasFilter("deleted_at IS NULL");

        builder.HasOne(ip => ip.Patient).WithMany().HasForeignKey(ip => ip.PatientId);
        builder.HasOne(ip => ip.Professional).WithMany().HasForeignKey(ip => ip.ProfessionalId);
    }
}

public class ObjectiveConfiguration : IEntityTypeConfiguration<Objective>
{
    public void Configure(EntityTypeBuilder<Objective> builder)
    {
        builder.ToTable("objectives");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(o => o.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(o => o.PlanId).HasColumnName("plan_id").IsRequired();
        builder.Property(o => o.ParentObjectiveId).HasColumnName("parent_objective_id");
        builder.Property(o => o.Type).HasColumnName("type").HasMaxLength(20).IsRequired();
        builder.Property(o => o.Description).HasColumnName("description").IsRequired();
        builder.Property(o => o.Indicator).HasColumnName("indicator");
        builder.Property(o => o.Status).HasColumnName("status").HasMaxLength(20).HasDefaultValue("active").IsRequired();
        builder.Property(o => o.TargetDate).HasColumnName("target_date");
        builder.Property(o => o.AchievedDate).HasColumnName("achieved_date");
        builder.Property(o => o.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(o => o.DeletedAt).HasColumnName("deleted_at");
        builder.Property(o => o.DeletedBy).HasColumnName("deleted_by");

        builder.HasIndex(o => new { o.PlanId, o.Status }).HasFilter("deleted_at IS NULL");

        builder.HasOne(o => o.Plan).WithMany(ip => ip.Objectives).HasForeignKey(o => o.PlanId);
        builder.HasOne(o => o.ParentObjective).WithMany(o => o.SubObjectives).HasForeignKey(o => o.ParentObjectiveId);
    }
}

public class AutosaveConfiguration : IEntityTypeConfiguration<Autosave>
{
    public void Configure(EntityTypeBuilder<Autosave> builder)
    {
        builder.ToTable("autosaves");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(a => a.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(a => a.SessionId).HasColumnName("session_id");
        builder.Property(a => a.ReportId).HasColumnName("report_id");
        builder.Property(a => a.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(a => a.Field).HasColumnName("field").HasMaxLength(30).IsRequired();
        builder.Property(a => a.Content).HasColumnName("content").IsRequired();
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();

        builder.HasIndex(a => new { a.SessionId, a.Field }).IsUnique().HasFilter("session_id IS NOT NULL");
        builder.HasIndex(a => new { a.ReportId, a.Field }).IsUnique().HasFilter("report_id IS NOT NULL");
    }
}
