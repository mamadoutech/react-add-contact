using System.ComponentModel.DataAnnotations;

namespace Application.DTOs
{
    public class ContactDTO
    {
        public int Id { get; set; }
        public string NomPrenom { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Telephone { get; set; } = string.Empty;
        public string Localization { get; set; } = string.Empty;
    }

    public class UpdateContactDTO : CreateContactDTO
    {
    }

    /// <summary>
    /// Données envoyées par le client pour créer ou modifier un contact.
    /// Les attributs de validation reprennent les contraintes de la base (ContactConfiguration) :
    /// grâce à [ApiController], une donnée invalide est refusée AVANT d'atteindre le service,
    /// avec une réponse 400 qui liste les erreurs par champ (au lieu d'une erreur 500 de la base).
    /// </summary>
    public class CreateContactDTO
    {
        [Required(ErrorMessage = "Le nom et prénom est obligatoire.")]
        [MaxLength(160, ErrorMessage = "Le nom et prénom ne doit pas dépasser 160 caractères.")]
        public string NomPrenom { get; set; } = string.Empty;

        [Required(ErrorMessage = "L'adresse e-mail est obligatoire.")]
        [MaxLength(80, ErrorMessage = "L'adresse e-mail ne doit pas dépasser 80 caractères.")]
        [EmailAddress(ErrorMessage = "L'adresse e-mail n'est pas valide.")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Le téléphone est obligatoire.")]
        [MaxLength(20, ErrorMessage = "Le téléphone ne doit pas dépasser 20 caractères.")]
        public string Telephone { get; set; } = string.Empty;

        [Required(ErrorMessage = "La localisation est obligatoire.")]
        [MaxLength(120, ErrorMessage = "La localisation ne doit pas dépasser 120 caractères.")]
        public string Localization { get; set; } = string.Empty;
    }
}
