FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /app

# Copy csproj files and restore
COPY ReportAI.Core/ReportAI.Core.csproj ReportAI.Core/
COPY ReportAI.Infrastructure/ReportAI.Infrastructure.csproj ReportAI.Infrastructure/
COPY ReportAI.API/ReportAI.API.csproj ReportAI.API/
RUN dotnet restore ReportAI.API/ReportAI.API.csproj

# Copy everything and build
COPY . .
RUN dotnet publish ReportAI.API/ReportAI.API.csproj -c Release -o /out

# Runtime image
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /out .

EXPOSE 5000
ENV ASPNETCORE_URLS=http://+:5000
ENTRYPOINT ["dotnet", "ReportAI.API.dll"]
