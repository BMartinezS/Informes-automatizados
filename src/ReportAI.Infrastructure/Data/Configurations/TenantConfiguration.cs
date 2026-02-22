using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class TenantConfiguration : IEntityTypeConfiguration<Tenant>
{
    public void Configure(EntityTypeBuilder<Tenant> builder)
    {
        builder.ToTable("tenants");

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(t => t.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(t => t.LegalName).HasColumnName("legal_name").HasMaxLength(300);
        builder.Property(t => t.RutEmpresa).HasColumnName("rut_empresa").HasMaxLength(20);
        builder.Property(t => t.LogoUrl).HasColumnName("logo_url").HasMaxLength(500);
        builder.Property(t => t.StampImageUrl).HasColumnName("stamp_image_url").HasMaxLength(500);
        builder.Property(t => t.AutoInsertStamp).HasColumnName("auto_insert_stamp").HasDefaultValue(false);
        builder.Property(t => t.Address).HasColumnName("address").HasMaxLength(500);
        builder.Property(t => t.Phone).HasColumnName("phone").HasMaxLength(50);
        builder.Property(t => t.Email).HasColumnName("email").HasMaxLength(200);
        builder.Property(t => t.Plan).HasColumnName("plan").HasMaxLength(20).HasDefaultValue("free_trial").IsRequired();
        builder.Property(t => t.PrivacyMode).HasColumnName("privacy_mode").HasMaxLength(20).HasDefaultValue("cloud").IsRequired();
        builder.Property(t => t.Active).HasColumnName("active").HasDefaultValue(true).IsRequired();
        builder.Property(t => t.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
    }
}
