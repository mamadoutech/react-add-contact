namespace Application.Interfaces
{
    /// <summary>
    /// Donne l'identité de l'utilisateur qui fait la requête en cours.
    /// La couche Application ne sait pas d'où vient cette information (jeton JWT, cookie, test…) :
    /// c'est la couche API qui fournit l'implémentation (inversion de dépendance).
    /// </summary>
    public interface ICurrentUser
    {
        /// <summary>Identifiant de l'utilisateur connecté. Lève une exception si personne n'est connecté.</summary>
        string UserId { get; }
    }
}
