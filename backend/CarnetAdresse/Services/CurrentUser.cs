using System.Security.Claims;
using Application.Interfaces;

namespace CarnetAdresse.Services
{
    /// <summary>
    /// Implémentation web de ICurrentUser : lit l'identifiant de l'utilisateur dans le jeton JWT
    /// de la requête en cours. Le middleware d'authentification a déjà vérifié le jeton et
    /// rempli HttpContext.User avec ses informations (claims).
    /// </summary>
    public class CurrentUser : ICurrentUser
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public CurrentUser(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        public string UserId =>
            _httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier)
            // Jeton sans identifiant (ex. émis avant cette version) : l'utilisateur doit se reconnecter
            ?? throw new UnauthorizedAccessException("Utilisateur non identifié. Veuillez vous reconnecter.");
    }
}
