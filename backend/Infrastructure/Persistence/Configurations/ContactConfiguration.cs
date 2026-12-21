using System;
using System.Collections.Generic;
using System.Text;
using Domain.Entity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class ContactConfiguration : IEntityTypeConfiguration<Contact>
    {
        public void Configure(EntityTypeBuilder<Contact> builder)
        {
            //builder.ToTable("Contacts");

            builder.HasKey(c => c.Id);

            builder.Property(c => c.NomPrenom)
                .IsRequired()
                .HasMaxLength(160);

            builder.Property(c => c.Telephone)
                .IsRequired()
                .HasMaxLength(20);

            builder.Property(c => c.Email)
                .IsRequired()
                .HasMaxLength(80);

            // Propriétaire du contact (Id de l'utilisateur Identity, 450 caractères au plus)
            builder.Property(c => c.OwnerId)
                .IsRequired()
                .HasMaxLength(450);

            // Index uniques COMPOSÉS (propriétaire + email / téléphone) et "filtrés" :
            // - composés : l'unicité s'applique dans le carnet de chaque utilisateur, deux
            //   utilisateurs peuvent donc enregistrer la même personne ;
            // - filtrés : seuls les contacts NON supprimés comptent (sinon un contact supprimé
            //   logiquement bloquerait la réutilisation de son email / téléphone).
            // Ces index accélèrent aussi la recherche des contacts d'un utilisateur (OwnerId en tête).
            builder.HasIndex(c => new { c.OwnerId, c.Email })
                .IsUnique()
                .HasFilter("\"IsDeleted\" = false");

            builder.HasIndex(c => new { c.OwnerId, c.Telephone })
                .IsUnique()
                .HasFilter("\"IsDeleted\" = false");
        }
    }
}
