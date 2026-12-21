using DITI2026.Domain.Exceptions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CarnetAdresse.Middleware
{
    public class ExceptionHandlingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionHandlingMiddleware> _logger;

        public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (NotFoundException ex)
            {
                await WriteAsync(context, StatusCodes.Status404NotFound, "Ressource introuvable", ex.Message);
            }
            catch (UnauthorizedAccessException ex)
            {
                await WriteAsync(context, StatusCodes.Status401Unauthorized, "Non authentifié", ex.Message);
            }
            catch (ValidationAppException ex)
            {
                await WriteAsync(context, StatusCodes.Status400BadRequest, "Données invalides", ex.Message);
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                // Filet de sécurité : deux requêtes simultanées peuvent passer la vérification
                // d'unicité du service ; c'est alors l'index unique de PostgreSQL qui refuse.
                _logger.LogWarning(ex, "Violation de contrainte d'unicité");
                await WriteAsync(context, StatusCodes.Status409Conflict, "Conflit", "Un contact avec cet email ou ce téléphone existe déjà.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Erreur non gérée");
                await WriteAsync(context, StatusCodes.Status500InternalServerError, "Erreur serveur", "Une erreur inattendue s'est produite.");
            }
        }

        private static Task WriteAsync(HttpContext context, int status, string title, string detail)
        {
            context.Response.StatusCode = status;

            var problem = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = detail
            };

            return context.Response.WriteAsJsonAsync(problem);
        }
    }

}
