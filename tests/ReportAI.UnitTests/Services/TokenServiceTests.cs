using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.Extensions.Configuration;
using ReportAI.Core.Entities;
using ReportAI.Infrastructure.Services;

namespace ReportAI.UnitTests.Services;

public class TokenServiceTests
{
    private readonly TokenService _sut;
    private readonly string _secret = "this-is-a-test-jwt-secret-min-32-chars!!";

    public TokenServiceTests()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Secret"] = _secret,
                ["Jwt:Issuer"] = "reportai-test",
                ["Jwt:Audience"] = "reportai-web-test",
                ["Jwt:AccessTokenExpirationMinutes"] = "60"
            })
            .Build();

        _sut = new TokenService(config);
    }

    private static Professional CreateProfessional() => new()
    {
        Id = Guid.NewGuid(),
        Email = "test@neuroini.cl",
        TenantId = Guid.NewGuid(),
        Role = "professional",
        Specialty = "neuropsychology",
        Name = "Dr. Test"
    };

    [Fact]
    public void GenerateAccessToken_ReturnsValidJwtString()
    {
        var professional = CreateProfessional();
        var token = _sut.GenerateAccessToken(professional);

        Assert.NotEmpty(token);
        Assert.Contains(".", token); // JWT has 3 parts separated by dots
    }

    [Fact]
    public void GenerateAccessToken_ContainsCorrectClaims()
    {
        var professional = CreateProfessional();
        var token = _sut.GenerateAccessToken(professional);

        var handler = new JwtSecurityTokenHandler();
        var jwt = handler.ReadJwtToken(token);

        Assert.Equal(professional.Id.ToString(), jwt.Subject);
        Assert.Equal(professional.Email, jwt.Claims.First(c => c.Type == JwtRegisteredClaimNames.Email).Value);
        Assert.Equal(professional.TenantId.ToString(), jwt.Claims.First(c => c.Type == "tenant_id").Value);
        Assert.Equal(professional.Specialty, jwt.Claims.First(c => c.Type == "specialty").Value);
    }

    [Fact]
    public void GenerateAccessToken_HasCorrectIssuerAndAudience()
    {
        var professional = CreateProfessional();
        var token = _sut.GenerateAccessToken(professional);

        var handler = new JwtSecurityTokenHandler();
        var jwt = handler.ReadJwtToken(token);

        Assert.Equal("reportai-test", jwt.Issuer);
        Assert.Contains("reportai-web-test", jwt.Audiences);
    }

    [Fact]
    public void GenerateAccessToken_HasFutureExpiration()
    {
        var professional = CreateProfessional();
        var token = _sut.GenerateAccessToken(professional);

        var handler = new JwtSecurityTokenHandler();
        var jwt = handler.ReadJwtToken(token);

        Assert.True(jwt.ValidTo > DateTime.UtcNow);
    }

    [Fact]
    public void GenerateAccessToken_HasUniqueJti()
    {
        var professional = CreateProfessional();
        var token1 = _sut.GenerateAccessToken(professional);
        var token2 = _sut.GenerateAccessToken(professional);

        var handler = new JwtSecurityTokenHandler();
        var jti1 = handler.ReadJwtToken(token1).Claims.First(c => c.Type == JwtRegisteredClaimNames.Jti).Value;
        var jti2 = handler.ReadJwtToken(token2).Claims.First(c => c.Type == JwtRegisteredClaimNames.Jti).Value;

        Assert.NotEqual(jti1, jti2);
    }

    [Fact]
    public void ValidateAccessToken_ValidToken_ReturnsProfessionalId()
    {
        var professional = CreateProfessional();
        var token = _sut.GenerateAccessToken(professional);

        var result = _sut.ValidateAccessToken(token);

        Assert.NotNull(result);
        Assert.Equal(professional.Id, result.Value);
    }

    [Fact]
    public void ValidateAccessToken_InvalidToken_ReturnsNull()
    {
        var result = _sut.ValidateAccessToken("invalid.token.here");

        Assert.Null(result);
    }

    [Fact]
    public void ValidateAccessToken_EmptyToken_ReturnsNull()
    {
        var result = _sut.ValidateAccessToken("");

        Assert.Null(result);
    }

    [Fact]
    public void GenerateRefreshToken_ReturnsBase64String()
    {
        var token = _sut.GenerateRefreshToken();

        Assert.NotEmpty(token);
        // Should be valid base64
        var bytes = Convert.FromBase64String(token);
        Assert.Equal(64, bytes.Length);
    }

    [Fact]
    public void GenerateRefreshToken_ProducesUniqueTokens()
    {
        var token1 = _sut.GenerateRefreshToken();
        var token2 = _sut.GenerateRefreshToken();

        Assert.NotEqual(token1, token2);
    }

    [Fact]
    public void Constructor_ThrowsWhenSecretNotConfigured()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>())
            .Build();

        Assert.Throws<InvalidOperationException>(() => new TokenService(config));
    }
}
