using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class SupportTicketConfiguration : IEntityTypeConfiguration<SupportTicket>
{
    public void Configure(EntityTypeBuilder<SupportTicket> builder)
    {
        builder.ToTable("support_tickets");

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("id");
        builder.Property(t => t.CreatedAt).HasColumnName("created_at");
        builder.Property(t => t.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(t => t.ProfessionalId).HasColumnName("professional_id").IsRequired();
        builder.Property(t => t.TicketNumber).HasColumnName("ticket_number").IsRequired();
        builder.Property(t => t.Category).HasColumnName("category").HasMaxLength(20).IsRequired();
        builder.Property(t => t.Description).HasColumnName("description").IsRequired();
        builder.Property(t => t.ContextMetadata).HasColumnName("context_metadata").HasColumnType("jsonb");
        builder.Property(t => t.Status).HasColumnName("status").HasMaxLength(20).HasDefaultValue("open");
        builder.Property(t => t.ResolutionNotes).HasColumnName("resolution_notes");
        builder.Property(t => t.ResolvedAt).HasColumnName("resolved_at");

        builder.HasOne(t => t.Tenant).WithMany().HasForeignKey(t => t.TenantId);
        builder.HasOne(t => t.Professional).WithMany().HasForeignKey(t => t.ProfessionalId);

        builder.HasIndex(t => new { t.TenantId, t.Status, t.CreatedAt })
            .HasDatabaseName("idx_tickets_tenant_status")
            .IsDescending(false, false, true);
    }
}
