using Domain.Interfaces;

namespace DITI2026.Domain.Interfaces;

/// <summary>
/// Coordinates repositories under a single transaction/SaveChanges call.
/// </summary>
public interface IUnitOfWork : IDisposable
{
    IContactRepository Contact { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
