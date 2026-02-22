using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> builder)
    {
        builder.ToTable("notifications");

        builder.HasKey(n => n.Id);
        builder.Property(n => n.Id).HasColumnName("id");
        builder.Property(n => n.CreatedAt).HasColumnName("created_at");
        builder.Property(n => n.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(n => n.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(n => n.Type).HasColumnName("type").HasMaxLength(30).IsRequired();
        builder.Property(n => n.Title).HasColumnName("title").HasMaxLength(300).IsRequired();
        builder.Property(n => n.Body).HasColumnName("body");
        builder.Property(n => n.EntityType).HasColumnName("entity_type").HasMaxLength(30);
        builder.Property(n => n.EntityId).HasColumnName("entity_id");
        builder.Property(n => n.Channel).HasColumnName("channel").HasMaxLength(10).HasDefaultValue("in_app");
        builder.Property(n => n.Read).HasColumnName("read").HasDefaultValue(false);
        builder.Property(n => n.ReadAt).HasColumnName("read_at");

        builder.HasOne(n => n.Tenant).WithMany().HasForeignKey(n => n.TenantId);
        builder.HasOne(n => n.Professional).WithMany().HasForeignKey(n => n.ProfessionalId);

        builder.HasIndex(n => new { n.ProfessionalId, n.Read, n.CreatedAt })
            .HasDatabaseName("idx_notif_professional_unread")
            .IsDescending(false, false, true);
        builder.HasIndex(n => new { n.TenantId, n.Type, n.CreatedAt })
            .HasDatabaseName("idx_notif_tenant_type")
            .IsDescending(false, false, true);
    }
}
