using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using CarnetAdresse.Entity;
using CarnetAdresse.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace CarnetAdresse.Controllers
{
    /// <summary>
    /// Inscription, connexion, rafraîchissement du jeton et déconnexion.
    /// Les réponses d'erreur ont la même forme que le reste de l'API (ProblemDetails).
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class AuthenticateController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly TokenService _tokenService;

        public AuthenticateController(UserManager<ApplicationUser> userManager, TokenService tokenService)
        {
            _userManager = userManager;
            _tokenService = tokenService;
        }

        /// <summary>Crée un compte avec le rôle "User".</summary>
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterModel model)
        {
            if (await _userManager.FindByNameAsync(model.Username!) is not null)
                return ProblemResult(StatusCodes.Status409Conflict, "Conflit", "Ce nom d'utilisateur est déjà pris.");

            if (await _userManager.FindByEmailAsync(model.Email!) is not null)
                return ProblemResult(StatusCodes.Status409Conflict, "Conflit", "Un compte existe déjà avec cet email.");

            var user = new ApplicationUser
            {
                UserName = model.Username,
                Email = model.Email,
                SecurityStamp = Guid.NewGuid().ToString(),
                // PostgreSQL (timestamp with time zone) exige une date UTC, pas la valeur par défaut
                RefreshTokenExpiryTime = DateTime.UtcNow
            };

            var result = await _userManager.CreateAsync(user, model.Password!);
            if (!result.Succeeded)
            {
                // Ex. mot de passe trop faible : on renvoie les messages d'Identity (traduits plus bas)
                var errors = string.Join(" ", result.Errors.Select(e => Translate(e)));
                return ProblemResult(StatusCodes.Status400BadRequest, "Données invalides", errors);
            }

            await _userManager.AddToRoleAsync(user, UserRoles.User);

            return StatusCode(StatusCodes.Status201Created,
                new Response { Status = "Success", Message = "Compte créé avec succès." });
        }

        /// <summary>Vérifie le mot de passe et renvoie un jeton d'accès + un jeton de rafraîchissement.</summary>
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginModel model)
        {
            var user = await _userManager.FindByNameAsync(model.Username!);
            if (user is null || !await _userManager.CheckPasswordAsync(user, model.Password!))
            {
                // Même message dans les deux cas pour ne pas révéler si le compte existe
                return ProblemResult(StatusCodes.Status401Unauthorized, "Connexion refusée",
                    "Nom d'utilisateur ou mot de passe incorrect.");
            }

            return Ok(await IssueTokensAsync(user));
        }

        /// <summary>
        /// Échange un jeton d'accès expiré + un jeton de rafraîchissement valide contre une nouvelle paire.
        /// L'ancien jeton de rafraîchissement est remplacé (il ne peut servir qu'une fois).
        /// </summary>
        [HttpPost("refresh-token")]
        public async Task<IActionResult> RefreshToken([FromBody] TokenModel model)
        {
            var principal = _tokenService.GetPrincipalFromExpiredToken(model.AccessToken);
            var username = principal?.Identity?.Name;
            var user = username is null ? null : await _userManager.FindByNameAsync(username);

            if (user is null ||
                string.IsNullOrEmpty(model.RefreshToken) ||
                user.RefreshToken != model.RefreshToken ||
                user.RefreshTokenExpiryTime <= DateTime.UtcNow)
            {
                return ProblemResult(StatusCodes.Status401Unauthorized, "Session expirée",
                    "Votre session a expiré. Veuillez vous reconnecter.");
            }

            return Ok(await IssueTokensAsync(user, keepRefreshExpiry: true));
        }

        /// <summary>Déconnexion : invalide le jeton de rafraîchissement de l'utilisateur connecté.</summary>
        [Authorize]
        [HttpPost("revoke")]
        public async Task<IActionResult> Revoke()
        {
            var user = await _userManager.FindByNameAsync(User.Identity!.Name!);
            if (user is null) return NoContent();

            user.RefreshToken = null;
            await _userManager.UpdateAsync(user);
            return NoContent();
        }

        /// <summary>Informations sur l'utilisateur connecté (utile au front pour vérifier la session).</summary>
        [Authorize]
        [HttpGet("me")]
        public IActionResult Me() => Ok(new
        {
            username = User.Identity!.Name,
            email = User.FindFirstValue(ClaimTypes.Email),
            roles = User.FindAll(ClaimTypes.Role).Select(c => c.Value)
        });

        // ---------------------------------------------------------------------------------

        private async Task<object> IssueTokensAsync(ApplicationUser user, bool keepRefreshExpiry = false)
        {
            var roles = await _userManager.GetRolesAsync(user);

            var claims = new List<Claim>
            {
                // Identifiant unique de l'utilisateur : sert à savoir à qui appartiennent les contacts
                new(ClaimTypes.NameIdentifier, user.Id),
                new(ClaimTypes.Name, user.UserName!),
                new(ClaimTypes.Email, user.Email ?? string.Empty),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };
            claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

            var accessToken = _tokenService.CreateAccessToken(claims);

            user.RefreshToken = TokenService.CreateRefreshToken();
            // À la connexion, la session dure RefreshTokenValidityInDays ;
            // un rafraîchissement ne la prolonge pas (il faut se reconnecter ensuite).
            if (!keepRefreshExpiry)
                user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(_tokenService.RefreshTokenDays);
            await _userManager.UpdateAsync(user);

            return new
            {
                accessToken = TokenService.Write(accessToken),
                refreshToken = user.RefreshToken,
                expiration = accessToken.ValidTo,
                username = user.UserName,
                roles
            };
        }

        private ObjectResult ProblemResult(int status, string title, string detail) =>
            StatusCode(status, new ProblemDetails { Status = status, Title = title, Detail = detail });

        // Messages d'Identity les plus courants, en français
        private static string Translate(IdentityError error) => error.Code switch
        {
            "PasswordTooShort" => "Le mot de passe doit contenir au moins 6 caractères.",
            "PasswordRequiresDigit" => "Le mot de passe doit contenir au moins un chiffre.",
            "PasswordRequiresLower" => "Le mot de passe doit contenir au moins une minuscule.",
            "PasswordRequiresUpper" => "Le mot de passe doit contenir au moins une majuscule.",
            "PasswordRequiresNonAlphanumeric" => "Le mot de passe doit contenir au moins un caractère spécial (ex. ! @ #).",
            "InvalidUserName" => "Le nom d'utilisateur ne peut contenir que des lettres, chiffres et - . _ @ +",
            "InvalidEmail" => "L'adresse email n'est pas valide.",
            "DuplicateUserName" => "Ce nom d'utilisateur est déjà pris.",
            "DuplicateEmail" => "Un compte existe déjà avec cet email.",
            _ => error.Description
        };
    }
}
