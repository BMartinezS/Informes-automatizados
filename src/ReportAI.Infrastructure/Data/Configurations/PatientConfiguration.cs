using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class PatientConfiguration : IEntityTypeConfiguration<Patient>
{
    public void Configure(EntityTypeBuilder<Patient> builder)
    {
        builder.ToTable("patients");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(p => p.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(p => p.Code).HasColumnName("code").HasMaxLength(20).IsRequired();
        builder.Property(p => p.Initials).HasColumnName("initials").HasMaxLength(10);
        builder.Property(p => p.EncryptedName).HasColumnName("encrypted_name");
        builder.Property(p => p.EncryptedRut).HasColumnName("encrypted_rut");
        builder.Property(p => p.EncryptedNameTokens).HasColumnName("encrypted_name_tokens").HasMaxLength(100);
        builder.Property(p => p.BirthDate).HasColumnName("birth_date");
        builder.Property(p => p.DiagnosisPrimary).HasColumnName("diagnosis_primary").HasMaxLength(300);
        builder.Property(p => p.DiagnosisSecondary).HasColumnName("diagnosis_secondary").HasMaxLength(300);
        builder.Property(p => p.ReferralSource).HasColumnName("referral_source").HasMaxLength(200);
        builder.Property(p => p.IntakeDate).HasColumnName("intake_date");
        builder.Property(p => p.Status).HasColumnName("status").HasMaxLength(20).HasDefaultValue("active").IsRequired();
        builder.Property(p => p.DischargedAt).HasColumnName("discharged_at");
        builder.Property(p => p.DischargeReason).HasColumnName("discharge_reason").HasMaxLength(50);
        builder.Property(p => p.EncryptedContextNotes).HasColumnName("encrypted_context_notes");
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(p => p.DeletedAt).HasColumnName("deleted_at");
        builder.Property(p => p.DeletedBy).HasColumnName("deleted_by");

        builder.HasIndex(p => new { p.TenantId, p.Code }).IsUnique();
        builder.HasIndex(p => new { p.TenantId, p.Status }).HasFilter("deleted_at IS NULL");
        builder.HasIndex(p => new { p.TenantId, p.DiagnosisPrimary }).HasFilter("deleted_at IS NULL");
    }
}

public class PatientProfessionalConfiguration : IEntityTypeConfiguration<PatientProfessional>
{
    public void Configure(EntityTypeBuilder<PatientProfessional> builder)
    {
        builder.ToTable("patient_professionals");

        builder.HasKey(pp => pp.Id);
        builder.Property(pp => pp.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(pp => pp.PatientId).HasColumnName("patient_id").IsRequired();
        builder.Property(pp => pp.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(pp => pp.Relationship).HasColumnName("relationship").HasMaxLength(20).HasDefaultValue("primary").IsRequired();
        builder.Property(pp => pp.Since).HasColumnName("since").IsRequired();
        builder.Property(pp => pp.Active).HasColumnName("active").HasDefaultValue(true).IsRequired();
        builder.Property(pp => pp.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()");

        builder.HasIndex(pp => new { pp.PatientId, pp.ProfessionalId }).IsUnique();
        builder.HasIndex(pp => pp.ProfessionalId).HasFilter("active = TRUE");
        builder.HasIndex(pp => pp.PatientId).HasFilter("active = TRUE");

        builder.HasOne(pp => pp.Patient)
            .WithMany(p => p.PatientProfessionals)
            .HasForeignKey(pp => pp.PatientId);

        builder.HasOne(pp => pp.Professional)
            .WithMany()
            .HasForeignKey(pp => pp.ProfessionalId);
    }
}

public class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("audit_log");

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(a => a.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(a => a.ProfessionalId).HasColumnName("professional_id");
        builder.Property(a => a.Action).HasColumnName("action").HasMaxLength(30).IsRequired();
        builder.Property(a => a.EntityType).HasColumnName("entity_type").HasMaxLength(30).IsRequired();
        builder.Property(a => a.EntityId).HasColumnName("entity_id");
        builder.Property(a => a.Metadata).HasColumnName("metadata").HasColumnType("jsonb");
        builder.Property(a => a.Timestamp).HasColumnName("timestamp").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()");

        builder.HasIndex(a => new { a.TenantId, a.Timestamp }).IsDescending(false, true);
        builder.HasIndex(a => new { a.TenantId, a.EntityType, a.EntityId });
    }
}
