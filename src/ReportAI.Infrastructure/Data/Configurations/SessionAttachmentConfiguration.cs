using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class SessionAttachmentConfiguration : IEntityTypeConfiguration<SessionAttachment>
{
    public void Configure(EntityTypeBuilder<SessionAttachment> builder)
    {
        builder.ToTable("session_attachments");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(a => a.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(a => a.SessionId).HasColumnName("session_id").IsRequired();
        builder.Property(a => a.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(a => a.FileName).HasColumnName("file_name").HasMaxLength(255).IsRequired();
        builder.Property(a => a.FileType).HasColumnName("file_type").HasMaxLength(20).HasDefaultValue("other").IsRequired();
        builder.Property(a => a.MimeType).HasColumnName("mime_type").HasMaxLength(100).IsRequired();
        builder.Property(a => a.FileSizeBytes).HasColumnName("file_size_bytes").IsRequired();
        builder.Property(a => a.StorageKey).HasColumnName("storage_key").HasMaxLength(500).IsRequired();
        builder.Property(a => a.Description).HasColumnName("description").HasMaxLength(500);
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();

        builder.HasIndex(a => new { a.SessionId, a.CreatedAt });
        builder.HasIndex(a => a.TenantId);

        builder.HasOne(a => a.Session).WithMany(s => s.Attachments).HasForeignKey(a => a.SessionId);
        builder.HasOne(a => a.Professional).WithMany().HasForeignKey(a => a.ProfessionalId);
    }
}
