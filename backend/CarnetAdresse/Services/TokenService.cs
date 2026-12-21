using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace CarnetAdresse.Services
{
    /// <summary>
    /// Fabrique et vérifie les jetons :
    /// - jeton d'accès (JWT, courte durée) envoyé à chaque requête dans l'en-tête Authorization ;
    /// - jeton de rafraîchissement (chaîne aléatoire, longue durée) stocké en base sur l'utilisateur,
    ///   qui permet d'obtenir un nouveau jeton d'accès sans redemander le mot de passe.
    /// </summary>
    public class TokenService
    {
        private readonly IConfiguration _configuration;

        public TokenService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public int AccessTokenMinutes => _configuration.GetValue("JWT:TokenValidityInMinutes", 15);
        public int RefreshTokenDays => _configuration.GetValue("JWT:RefreshTokenValidityInDays", 7);

        private SymmetricSecurityKey SigningKey =>
            new(Encoding.UTF8.GetBytes(_configuration["JWT:Secret"]!));

        /// <summary>Crée un jeton d'accès JWT signé contenant les informations (claims) de l'utilisateur.</summary>
        public JwtSecurityToken CreateAccessToken(IEnumerable<Claim> claims)
        {
            return new JwtSecurityToken(
                issuer: _configuration["JWT:ValidIssuer"],
                audience: _configuration["JWT:ValidAudience"],
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(AccessTokenMinutes),
                signingCredentials: new SigningCredentials(SigningKey, SecurityAlgorithms.HmacSha256));
        }

        public static string Write(JwtSecurityToken token) => new JwtSecurityTokenHandler().WriteToken(token);

        /// <summary>Jeton de rafraîchissement : 64 octets aléatoires, encodés en Base64.</summary>
        public static string CreateRefreshToken() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

        /// <summary>
        /// Lit un jeton d'accès EXPIRÉ (signature vérifiée, date d'expiration ignorée)
        /// pour savoir à quel utilisateur il appartenait. Renvoie null si le jeton est invalide.
        /// </summary>
        public ClaimsPrincipal? GetPrincipalFromExpiredToken(string? token)
        {
            if (string.IsNullOrWhiteSpace(token)) return null;

            var parameters = new TokenValidationParameters
            {
                ValidateAudience = false,
                ValidateIssuer = false,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = SigningKey,
                ValidateLifetime = false // c'est justement un jeton expiré que l'on veut lire
            };

            try
            {
                var principal = new JwtSecurityTokenHandler().ValidateToken(token, parameters, out var securityToken);
                if (securityToken is not JwtSecurityToken jwt ||
                    !jwt.Header.Alg.Equals(SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
                {
                    return null;
                }
                return principal;
            }
            catch (Exception)
            {
                return null;
            }
        }
    }
}
