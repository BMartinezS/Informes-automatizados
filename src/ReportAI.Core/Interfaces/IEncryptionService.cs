namespace ReportAI.Core.Interfaces;

public interface IEncryptionService
{
    byte[] Encrypt(string plainText);
    string Decrypt(byte[] cipherText);
    string[] GenerateSearchTokens(string text);
    bool MatchesSearchToken(string[] tokens, string searchTerm);
}
