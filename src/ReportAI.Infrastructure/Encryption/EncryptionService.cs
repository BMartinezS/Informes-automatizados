using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using ReportAI.Core.Interfaces;

namespace ReportAI.Infrastructure.Encryption;

public class EncryptionService : IEncryptionService
{
    private readonly byte[] _masterKey;

    public EncryptionService(IConfiguration configuration)
    {
        var keyBase64 = configuration["Encryption:MasterKey"]
            ?? throw new InvalidOperationException("Encryption master key not configured");
        _masterKey = Convert.FromBase64String(keyBase64);

        // Pad or truncate to 32 bytes for AES-256
        if (_masterKey.Length < 32)
        {
            var padded = new byte[32];
            Array.Copy(_masterKey, padded, _masterKey.Length);
            _masterKey = padded;
        }
        else if (_masterKey.Length > 32)
        {
            _masterKey = _masterKey[..32];
        }
    }

    public byte[] Encrypt(string plainText)
    {
        if (string.IsNullOrEmpty(plainText)) return [];

        using var aes = Aes.Create();
        aes.Key = _masterKey;
        aes.GenerateIV();

        using var encryptor = aes.CreateEncryptor();
        var plainBytes = Encoding.UTF8.GetBytes(plainText);
        var cipherBytes = encryptor.TransformFinalBlock(plainBytes, 0, plainBytes.Length);

        // Prepend IV to ciphertext
        var result = new byte[aes.IV.Length + cipherBytes.Length];
        Buffer.BlockCopy(aes.IV, 0, result, 0, aes.IV.Length);
        Buffer.BlockCopy(cipherBytes, 0, result, aes.IV.Length, cipherBytes.Length);

        return result;
    }

    public string Decrypt(byte[] cipherText)
    {
        if (cipherText == null || cipherText.Length == 0) return string.Empty;

        using var aes = Aes.Create();
        aes.Key = _masterKey;

        // Extract IV from first 16 bytes
        var iv = new byte[16];
        Buffer.BlockCopy(cipherText, 0, iv, 0, 16);
        aes.IV = iv;

        var actualCipher = new byte[cipherText.Length - 16];
        Buffer.BlockCopy(cipherText, 16, actualCipher, 0, actualCipher.Length);

        using var decryptor = aes.CreateDecryptor();
        var plainBytes = decryptor.TransformFinalBlock(actualCipher, 0, actualCipher.Length);
        return Encoding.UTF8.GetString(plainBytes);
    }

    public string[] GenerateSearchTokens(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];

        var normalized = text.ToLowerInvariant().Trim();
        var tokens = new HashSet<string>();

        // Generate trigrams
        for (int i = 0; i <= normalized.Length - 3; i++)
        {
            var trigram = normalized.Substring(i, 3);
            var hmac = ComputeHmac(trigram);
            tokens.Add(hmac);
        }

        return [.. tokens];
    }

    public bool MatchesSearchToken(string[] tokens, string searchTerm)
    {
        if (tokens == null || tokens.Length == 0 || string.IsNullOrWhiteSpace(searchTerm))
            return false;

        var searchNormalized = searchTerm.ToLowerInvariant().Trim();
        if (searchNormalized.Length < 3) return false;

        var searchTokens = GenerateSearchTokens(searchNormalized);

        // Match if all search trigrams are found in the stored tokens
        var tokenSet = new HashSet<string>(tokens);
        return searchTokens.All(st => tokenSet.Contains(st));
    }

    private string ComputeHmac(string input)
    {
        using var hmac = new HMACSHA256(_masterKey);
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(input));
        return Convert.ToBase64String(hash)[..12]; // Truncate for storage efficiency
    }
}
