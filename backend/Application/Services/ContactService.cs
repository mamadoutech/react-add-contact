using Application.DTOs;
using Application.Interfaces;
using AutoMapper;
using DITI2026.Domain.Exceptions;
using DITI2026.Domain.Interfaces;
using Domain.Entity;
using System;
using System.Collections.Generic;
using System.Text;

namespace Application.Services
{
    /// <summary>
    /// Logique métier des contacts. Chaque utilisateur ne voit et ne modifie que SES contacts :
    /// toutes les méthodes passent par l'identifiant de l'utilisateur connecté (ICurrentUser).
    /// </summary>
    public class ContactService : IContactService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly ICurrentUser _currentUser;

        public ContactService(IUnitOfWork unitOfWork, IMapper mapper, ICurrentUser currentUser)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _currentUser = currentUser;
        }

        public async Task<IReadOnlyList<ContactDTO>> GetAllAsync(CancellationToken cancellationToken = default)
        {
            var ownerId = _currentUser.UserId;

            // Uniquement les contacts de l'utilisateur connecté (les supprimés sont déjà exclus
            // par le filtre global IsDeleted de AppDbContext)
            var contacts = await _unitOfWork.Contact.FindAsync(c => c.OwnerId == ownerId, cancellationToken);

            return contacts
                .OrderBy(c => c.Id)
                .Select(c => _mapper.Map<ContactDTO>(c))
                .ToList();
        }

        public async Task<ContactDTO> GetByIdAsync(int id, CancellationToken cancellationToken = default)
        {
            var contact = await GetOwnedOrThrowAsync(id, cancellationToken);
            return _mapper.Map<ContactDTO>(contact);
        }

        public async Task<ContactDTO> CreateAsync(CreateContactDTO dto, CancellationToken cancellationToken = default)
        {
            var ownerId = _currentUser.UserId;

            Normalize(dto);
            await EnsureUniqueAsync(ownerId, dto.Email, dto.Telephone, null, cancellationToken);

            var contact = _mapper.Map<Contact>(dto);
            // Le propriétaire est imposé par le serveur, jamais lu dans la requête du client
            contact.OwnerId = ownerId;

            await _unitOfWork.Contact.AddAsync(contact, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return _mapper.Map<ContactDTO>(contact);
        }

        public async Task<ContactDTO> UpdateAsync(int id, UpdateContactDTO dto, CancellationToken cancellationToken = default)
        {
            var contact = await GetOwnedOrThrowAsync(id, cancellationToken);

            Normalize(dto);
            await EnsureUniqueAsync(contact.OwnerId, dto.Email, dto.Telephone, id, cancellationToken);

            // AutoMapper ne copie que les champs du DTO : OwnerId et Id restent inchangés
            _mapper.Map(dto, contact);
            contact.UpdatedAt = DateTime.UtcNow;

            _unitOfWork.Contact.Update(contact);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return _mapper.Map<ContactDTO>(contact);
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
        {
            var contact = await GetOwnedOrThrowAsync(id, cancellationToken);

            // Suppression logique (filtre global IsDeleted dans AppDbContext)
            contact.IsDeleted = true;
            contact.UpdatedAt = DateTime.UtcNow;

            _unitOfWork.Contact.Update(contact);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        /// <summary>
        /// Renvoie le contact s'il existe ET appartient à l'utilisateur connecté.
        /// Le contact d'un autre utilisateur donne la même erreur 404 qu'un contact inexistant :
        /// on ne révèle pas qu'il existe.
        /// </summary>
        private async Task<Contact> GetOwnedOrThrowAsync(int id, CancellationToken cancellationToken)
        {
            var contact = await _unitOfWork.Contact.GetByIdAsync(id, cancellationToken);

            if (contact is null || contact.OwnerId != _currentUser.UserId)
                throw new NotFoundException(nameof(Contact), id);

            return contact;
        }

        /// <summary>
        /// L'email et le téléphone doivent être uniques DANS LE CARNET de l'utilisateur :
        /// deux utilisateurs différents peuvent avoir le même contact.
        /// </summary>
        private async Task EnsureUniqueAsync(string ownerId, string email, string telephone, int? currentId, CancellationToken cancellationToken)
        {
            if (await _unitOfWork.Contact.ExistsAsync(
                    c => c.OwnerId == ownerId && c.Email == email && (currentId == null || c.Id != currentId),
                    cancellationToken))
            {
                throw new ValidationAppException($"Un contact avec l'email '{email}' existe déjà.");
            }

            if (await _unitOfWork.Contact.ExistsAsync(
                    c => c.OwnerId == ownerId && c.Telephone == telephone && (currentId == null || c.Id != currentId),
                    cancellationToken))
            {
                throw new ValidationAppException($"Un contact avec le téléphone '{telephone}' existe déjà.");
            }
        }

        private static void Normalize(CreateContactDTO dto)
        {
            dto.NomPrenom = dto.NomPrenom.Trim();
            dto.Email = dto.Email.Trim().ToLowerInvariant();
            dto.Telephone = dto.Telephone.Trim();
            dto.Localization = dto.Localization?.Trim();
        }
    }

}
