using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class EmbeddingConfiguration : IEntityTypeConfiguration<Embedding>
{
    public void Configure(EntityTypeBuilder<Embedding> builder)
    {
        builder.ToTable("embeddings");

        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).HasColumnName("id");
        builder.Property(e => e.CreatedAt).HasColumnName("created_at");
        builder.Property(e => e.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(e => e.SourceType).HasColumnName("source_type").HasMaxLength(20).IsRequired();
        builder.Property(e => e.SourceId).HasColumnName("source_id").IsRequired();
        builder.Property(e => e.PatientId).HasColumnName("patient_id").IsRequired();
        builder.Property(e => e.ProfessionalId).HasColumnName("professional_id");
        builder.Property(e => e.ContentText).HasColumnName("content_text").IsRequired();
        builder.Property(e => e.EmbeddingVector).HasColumnName("embedding").HasColumnType("real[]");
        builder.Property(e => e.Metadata).HasColumnName("metadata").HasColumnType("jsonb");

        builder.HasOne(e => e.Tenant).WithMany().HasForeignKey(e => e.TenantId);
        builder.HasOne(e => e.Patient).WithMany().HasForeignKey(e => e.PatientId);

        builder.HasIndex(e => new { e.TenantId, e.PatientId, e.SourceType })
            .HasDatabaseName("idx_embeddings_patient");
    }
}
