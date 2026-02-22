using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class ClinicalDictionaryConfiguration : IEntityTypeConfiguration<ClinicalDictionary>
{
    public void Configure(EntityTypeBuilder<ClinicalDictionary> builder)
    {
        builder.ToTable("clinical_dictionary");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).HasColumnName("id");
        builder.Property(d => d.CreatedAt).HasColumnName("created_at");
        builder.Property(d => d.TenantId).HasColumnName("tenant_id");
        builder.Property(d => d.Term).HasColumnName("term").HasMaxLength(200).IsRequired();
        builder.Property(d => d.SpecialtyTags).HasColumnName("specialty_tags");
        builder.Property(d => d.PhoneticVariants).HasColumnName("phonetic_variants");
        builder.Property(d => d.Category).HasColumnName("category").HasMaxLength(20).IsRequired();
        builder.Property(d => d.Active).HasColumnName("active").HasDefaultValue(true);

        builder.HasOne(d => d.Tenant)
            .WithMany()
            .HasForeignKey(d => d.TenantId);

        builder.HasIndex(d => d.SpecialtyTags)
            .HasDatabaseName("idx_dict_tenant_specialty")
            .HasFilter("active = TRUE");
    }
}
