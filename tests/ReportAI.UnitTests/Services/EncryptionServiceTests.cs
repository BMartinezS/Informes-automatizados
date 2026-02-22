using Microsoft.Extensions.Configuration;
using ReportAI.Infrastructure.Encryption;

namespace ReportAI.UnitTests.Services;

public class EncryptionServiceTests
{
    private readonly EncryptionService _sut;

    public EncryptionServiceTests()
    {
        var key = Convert.ToBase64String(new byte[32]
        {
            1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
            17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32
        });

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Encryption:MasterKey"] = key
            })
            .Build();

        _sut = new EncryptionService(config);
    }

    [Fact]
    public void Encrypt_Decrypt_Roundtrip_ReturnsOriginalText()
    {
        var plainText = "Juan Pérez García";
        var encrypted = _sut.Encrypt(plainText);
        var decrypted = _sut.Decrypt(encrypted);

        Assert.Equal(plainText, decrypted);
    }

    [Fact]
    public void Encrypt_EmptyString_ReturnsEmptyArray()
    {
        var encrypted = _sut.Encrypt("");
        Assert.Empty(encrypted);
    }

    [Fact]
    public void Decrypt_EmptyArray_ReturnsEmptyString()
    {
        var decrypted = _sut.Decrypt([]);
        Assert.Equal(string.Empty, decrypted);
    }

    [Fact]
    public void Decrypt_Null_ReturnsEmptyString()
    {
        var decrypted = _sut.Decrypt(null!);
        Assert.Equal(string.Empty, decrypted);
    }

    [Fact]
    public void Encrypt_ProducesDifferentCiphertextEachTime()
    {
        var plainText = "Dato sensible";
        var encrypted1 = _sut.Encrypt(plainText);
        var encrypted2 = _sut.Encrypt(plainText);

        // Different IVs should produce different ciphertexts
        Assert.NotEqual(encrypted1, encrypted2);

        // But both should decrypt to the same plaintext
        Assert.Equal(plainText, _sut.Decrypt(encrypted1));
        Assert.Equal(plainText, _sut.Decrypt(encrypted2));
    }

    [Fact]
    public void Encrypt_CiphertextContainsIVPlusCipher()
    {
        var encrypted = _sut.Encrypt("test");
        // AES IV = 16 bytes, ciphertext > 0 bytes
        Assert.True(encrypted.Length > 16);
    }

    [Fact]
    public void GenerateSearchTokens_ProducesDeterministicTokens()
    {
        var tokens1 = _sut.GenerateSearchTokens("Juan Pérez");
        var tokens2 = _sut.GenerateSearchTokens("Juan Pérez");

        Assert.Equal(tokens1.OrderBy(t => t), tokens2.OrderBy(t => t));
    }

    [Fact]
    public void GenerateSearchTokens_EmptyInput_ReturnsEmpty()
    {
        var tokens = _sut.GenerateSearchTokens("");
        Assert.Empty(tokens);
    }

    [Fact]
    public void GenerateSearchTokens_WhitespaceInput_ReturnsEmpty()
    {
        var tokens = _sut.GenerateSearchTokens("   ");
        Assert.Empty(tokens);
    }

    [Fact]
    public void GenerateSearchTokens_ShortInput_ProducesTrigramTokens()
    {
        var tokens = _sut.GenerateSearchTokens("abc");
        Assert.Single(tokens); // "abc" -> one trigram
    }

    [Fact]
    public void MatchesSearchToken_ValidMatch_ReturnsTrue()
    {
        var tokens = _sut.GenerateSearchTokens("Juan Pérez García");
        Assert.True(_sut.MatchesSearchToken(tokens, "Juan"));
    }

    [Fact]
    public void MatchesSearchToken_CaseInsensitive_ReturnsTrue()
    {
        var tokens = _sut.GenerateSearchTokens("Juan Pérez García");
        Assert.True(_sut.MatchesSearchToken(tokens, "juan"));
    }

    [Fact]
    public void MatchesSearchToken_NoMatch_ReturnsFalse()
    {
        var tokens = _sut.GenerateSearchTokens("Juan Pérez García");
        Assert.False(_sut.MatchesSearchToken(tokens, "Carlos"));
    }

    [Fact]
    public void MatchesSearchToken_EmptyTokens_ReturnsFalse()
    {
        Assert.False(_sut.MatchesSearchToken([], "Juan"));
    }

    [Fact]
    public void MatchesSearchToken_ShortSearchTerm_ReturnsFalse()
    {
        var tokens = _sut.GenerateSearchTokens("Juan");
        Assert.False(_sut.MatchesSearchToken(tokens, "Ju"));
    }

    [Fact]
    public void Constructor_ThrowsWhenKeyNotConfigured()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>())
            .Build();

        Assert.Throws<InvalidOperationException>(() => new EncryptionService(config));
    }
}
