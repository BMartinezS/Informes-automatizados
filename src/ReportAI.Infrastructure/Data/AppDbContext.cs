using Microsoft.EntityFrameworkCore;
using ReportAI.Core.Entities;
using ReportAI.Core.Interfaces;

namespace ReportAI.Infrastructure.Data;

public class AppDbContext : DbContext
{
    private readonly ITenantContext? _tenantContext;

    public AppDbContext(DbContextOptions<AppDbContext> options, ITenantContext? tenantContext = null)
        : base(options)
    {
        _tenantContext = tenantContext;
    }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<Professional> Professionals => Set<Professional>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<PatientProfessional> PatientProfessionals => Set<PatientProfessional>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<SessionObjective> SessionObjectives => Set<SessionObjective>();
    public DbSet<Instrument> Instruments => Set<Instrument>();
    public DbSet<SessionInstrument> SessionInstruments => Set<SessionInstrument>();
    public DbSet<InterventionPlan> InterventionPlans => Set<InterventionPlan>();
    public DbSet<Objective> Objectives => Set<Objective>();
    public DbSet<Autosave> Autosaves => Set<Autosave>();
    public DbSet<Template> Templates => Set<Template>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<ReportSession> ReportSessions => Set<ReportSession>();
    public DbSet<GenerationJob> GenerationJobs => Set<GenerationJob>();
    public DbSet<ClinicalDictionary> ClinicalDictionary => Set<ClinicalDictionary>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<SupportTicket> SupportTickets => Set<SupportTicket>();
    public DbSet<Embedding> Embeddings => Set<Embedding>();
    public DbSet<SessionAttachment> SessionAttachments => Set<SessionAttachment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Global query filters for multi-tenancy and soft delete
        if (_tenantContext != null)
        {
            modelBuilder.Entity<Professional>()
                .HasQueryFilter(p => p.TenantId == _tenantContext.TenantId && p.Active);

            modelBuilder.Entity<Patient>()
                .HasQueryFilter(p => p.TenantId == _tenantContext.TenantId && p.DeletedAt == null);

            modelBuilder.Entity<Session>()
                .HasQueryFilter(s => s.TenantId == _tenantContext.TenantId && s.DeletedAt == null);

            modelBuilder.Entity<InterventionPlan>()
                .HasQueryFilter(ip => ip.TenantId == _tenantContext.TenantId && ip.DeletedAt == null);

            modelBuilder.Entity<Objective>()
                .HasQueryFilter(o => o.TenantId == _tenantContext.TenantId && o.DeletedAt == null);

            modelBuilder.Entity<Report>()
                .HasQueryFilter(r => r.TenantId == _tenantContext.TenantId && r.DeletedAt == null);
        }
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.Id = entry.Entity.Id == Guid.Empty ? Guid.NewGuid() : entry.Entity.Id;
                entry.Entity.CreatedAt = DateTime.UtcNow;
            }
        }

        // Auto-set tenant_id for new tenant entities
        if (_tenantContext != null)
        {
            foreach (var entry in ChangeTracker.Entries<TenantEntity>())
            {
                if (entry.State == EntityState.Added && entry.Entity.TenantId == Guid.Empty)
                {
                    entry.Entity.TenantId = _tenantContext.TenantId;
                }
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
