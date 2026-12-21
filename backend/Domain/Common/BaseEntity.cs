namespace DITI2026.Domain.Common;

/// <summary>
/// Base class for all domain entities. Keeps persistence-agnostic
/// audit fields at the very center of the onion (no EF/Infra dependency here).
/// </summary>
public abstract class BaseEntity
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; } = false;
}
