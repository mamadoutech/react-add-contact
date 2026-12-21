using DITI2026.Domain.Interfaces;
using Domain.Interfaces;
using Infrastructure.Persistence;
using System;
using System.Collections.Generic;
using System.Text;

namespace Infrastructure.Repository
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly AppDbContext _context;
        private IContactRepository? _contact;

        public UnitOfWork(AppDbContext context)
        {
            _context = context;
        }

        public IContactRepository Contact => _contact ??= new ContactRepository(_context);

        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
            => _context.SaveChangesAsync(cancellationToken);

        public void Dispose() => _context.Dispose();
    }

}
