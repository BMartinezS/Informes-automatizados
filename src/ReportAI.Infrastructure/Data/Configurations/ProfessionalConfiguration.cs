using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ReportAI.Core.Entities;

namespace ReportAI.Infrastructure.Data.Configurations;

public class ProfessionalConfiguration : IEntityTypeConfiguration<Professional>
{
    public void Configure(EntityTypeBuilder<Professional> builder)
    {
        builder.ToTable("professionals");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id").HasDefaultValueSql("gen_random_uuid()");
        builder.Property(p => p.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(p => p.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(p => p.Rut).HasColumnName("rut").HasMaxLength(20);
        builder.Property(p => p.Email).HasColumnName("email").HasMaxLength(200).IsRequired();
        builder.Property(p => p.PasswordHash).HasColumnName("password_hash").HasMaxLength(500).IsRequired();
        builder.Property(p => p.Specialty).HasColumnName("specialty").HasMaxLength(50).IsRequired();
        builder.Property(p => p.LicenseNumber).HasColumnName("license_number").HasMaxLength(50);
        builder.Property(p => p.Role).HasColumnName("role").HasMaxLength(30).HasDefaultValue("professional").IsRequired();
        builder.Property(p => p.ReviewMode).HasColumnName("review_mode").HasMaxLength(10).HasDefaultValue("full").IsRequired();
        builder.Property(p => p.ConfirmedReportsCount).HasColumnName("confirmed_reports_count").HasDefaultValue(0).IsRequired();
        builder.Property(p => p.ZeroEditStreak).HasColumnName("zero_edit_streak").HasDefaultValue(0).IsRequired();
        builder.Property(p => p.ReviewModeLockedUntil).HasColumnName("review_mode_locked_until");
        builder.Property(p => p.WritingPreferences).HasColumnName("writing_preferences").HasColumnType("jsonb");
        builder.Property(p => p.SignatureImageUrl).HasColumnName("signature_image_url").HasMaxLength(500);
        builder.Property(p => p.AutoInsertSignature).HasColumnName("auto_insert_signature").HasDefaultValue(false);
        builder.Property(p => p.OnboardingCompleted).HasColumnName("onboarding_completed").HasDefaultValue(false).IsRequired();
        builder.Property(p => p.TosAcceptedAt).HasColumnName("tos_accepted_at");
        builder.Property(p => p.Active).HasColumnName("active").HasDefaultValue(true).IsRequired();
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("NOW()").IsRequired();
        builder.Property(p => p.RefreshToken).HasColumnName("refresh_token").HasMaxLength(500);
        builder.Property(p => p.RefreshTokenExpires).HasColumnName("refresh_token_expires");

        builder.HasIndex(p => new { p.TenantId, p.Email }).IsUnique();
        builder.HasIndex(p => p.TenantId).HasFilter("active = TRUE");

        builder.HasOne(p => p.Tenant)
            .WithMany(t => t.Professionals)
            .HasForeignKey(p => p.TenantId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
