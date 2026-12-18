# Build context: backend/
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY Abipesca.sln ./
COPY Abipesca.DTO/Abipesca.DTO.csproj Abipesca.DTO/
COPY Abipesca.Infra.Interfaces/Abipesca.Infra.Interfaces.csproj Abipesca.Infra.Interfaces/
COPY Abipesca.Domain/Abipesca.Domain.csproj Abipesca.Domain/
COPY Abipesca.Infra/Abipesca.Infra.csproj Abipesca.Infra/
COPY Abipesca.Application/Abipesca.Application.csproj Abipesca.Application/
COPY Abipesca.API/Abipesca.API.csproj Abipesca.API/
RUN dotnet restore Abipesca.API/Abipesca.API.csproj

COPY Abipesca.DTO/ Abipesca.DTO/
COPY Abipesca.Infra.Interfaces/ Abipesca.Infra.Interfaces/
COPY Abipesca.Domain/ Abipesca.Domain/
COPY Abipesca.Infra/ Abipesca.Infra/
COPY Abipesca.Application/ Abipesca.Application/
COPY Abipesca.API/ Abipesca.API/
RUN dotnet publish Abipesca.API/Abipesca.API.csproj -c Release -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
COPY --from=build /app/publish .
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fsS http://localhost:8080/health || exit 1
ENTRYPOINT ["dotnet", "Abipesca.API.dll"]
