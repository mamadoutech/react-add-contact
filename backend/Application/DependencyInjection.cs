using Application.Interfaces;
using Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace DITI2026.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddAutoMapper(cfg => cfg.AddMaps(typeof(DependencyInjection).Assembly));

        services.AddScoped<IContactService, ContactService>();

        return services;
    }
}

