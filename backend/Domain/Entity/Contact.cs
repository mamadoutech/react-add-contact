using DITI2026.Domain.Common;
using System;
using System.Collections.Generic;
using System.Text;

namespace Domain.Entity
{
    public class Contact : BaseEntity
    {
        public string NomPrenom { get; set; }
        public string Email { get; set; }
        public string Telephone { get; set; }
        public string Localization { get; set; }

        /// <summary>
        /// Identifiant de l'utilisateur à qui appartient ce contact (Id d'ASP.NET Identity).
        /// Le Domain ne connaît pas Identity : il stocke seulement cet identifiant sous forme de texte.
        /// </summary>
        public string OwnerId { get; set; } = string.Empty;
    }
}
