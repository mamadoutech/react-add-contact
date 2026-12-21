using Application.Interfaces;
using CarnetAdresse.Data;
using CarnetAdresse.Entity;
using CarnetAdresse.Middleware;
using CarnetAdresse.Services;
using DITI2026.Application;
using Infrastructure;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using System.Text;


var builder = WebApplication.CreateBuilder(args); 
ConfigurationManager configuration = builder.Configuration;

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("La chaîne de connexion 'DefaultConnection' est introuvable.");

var jwtSecret = configuration["JWT:Secret"]
    ?? throw new InvalidOperationException("La clé 'JWT:Secret' est introuvable dans la configuration.");

// Contexte EF Core utilisé par ASP.NET Identity (requis par AddEntityFrameworkStores).
// Il partage la base avec AppDbContext mais garde son propre historique de migrations.
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(connectionString,
        npgsql => npgsql.MigrationsHistoryTable("__EFMigrationsHistory_Identity")));

// Création des jetons JWT et des jetons de rafraîchissement
builder.Services.AddScoped<TokenService>();

// Utilisateur connecté (lu dans le jeton JWT), utilisé par la couche Application
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();

builder.Services.AddIdentity<ApplicationUser, IdentityRole>()
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

// Adding Authentication
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme =
    JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme =
    JwtBearerDefaults.AuthenticationScheme;
    options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
})
// Adding Jwt Bearer
.AddJwtBearer(options =>
{
    options.SaveToken = true;
    options.RequireHttpsMetadata = false;
    options.TokenValidationParameters = new
    TokenValidationParameters()
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ClockSkew = TimeSpan.Zero,
        ValidAudience = configuration["JWT:ValidAudience"],
        ValidIssuer = configuration["JWT:ValidIssuer"],
        IssuerSigningKey = new
    SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret))
    };
});

// CORS : autorise le front (React/Vite) à appeler l'API depuis une autre origine.
// Les origines autorisées sont lues dans appsettings.json (section "Cors:AllowedOrigins").
const string FrontCorsPolicy = "FrontCorsPolicy";
var allowedOrigins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontCorsPolicy, policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
// Le transformateur déclare l'authentification "Bearer" : Swagger affiche alors un bouton
// "Authorize" où coller le jeton d'accès obtenu via /api/Authenticate/login.
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            Description = "Collez le jeton d'accès (accessToken) renvoyé par /api/Authenticate/login."
        };
        document.Security ??= [];
        document.Security.Add(new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", document)] = []
        });
        return Task.CompletedTask;
    });
});

// Composition des couches de l'oignon
builder.Services.AddApplication();
builder.Services.AddInfrastructure(connectionString);


var app = builder.Build();

// Crée les rôles "Admin" et "User" s'ils n'existent pas encore
using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    foreach (var role in new[] { UserRoles.Admin, UserRoles.User })
    {
        if (!await roleManager.RoleExistsAsync(role))
            await roleManager.CreateAsync(new IdentityRole(role));
    }
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "CarnetAdresse v1");
        options.RoutePrefix = "swagger";
    });
}


app.UseHttpsRedirection();

app.UseCors(FrontCorsPolicy);

// L'authentification (lecture du jeton JWT) doit précéder l'autorisation.
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
