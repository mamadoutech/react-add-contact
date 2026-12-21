using Application.DTOs;
using System;
using System.Collections.Generic;
using System.Text;

namespace Application.Interfaces
{
    public interface IContactService
    {
        Task<IReadOnlyList<ContactDTO>> GetAllAsync(CancellationToken cancellationToken = default);
        Task<ContactDTO> GetByIdAsync(int id, CancellationToken cancellationToken = default);
        Task<ContactDTO> CreateAsync(CreateContactDTO dto, CancellationToken cancellationToken = default);
        Task<ContactDTO> UpdateAsync(int id, UpdateContactDTO dto, CancellationToken cancellationToken = default);
        Task DeleteAsync(int id, CancellationToken cancellationToken = default);
    }
}
