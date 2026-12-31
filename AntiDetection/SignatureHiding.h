#pragma once
#include <vector>
#include <string>
#include <cstdint>

namespace SignatureHiding {
    
    // Estrutura para padrões conhecidos de anti-cheat
    struct SignaturePattern {
        std::vector<uint8_t> pattern;
        std::vector<uint8_t> mask;
        std::string name;
    };
    
    // Lista de assinaturas conhecidas de cheats
    extern std::vector<SignaturePattern> knownSignatures;
    
    // Modifica código em runtime para evitar detecção por assinatura
    void MutateCode();
    
    // Polimorfismo de código: altera instruções mantendo funcionalidade
    void PolymorphicTransform(void* codeAddr, size_t size);
    
    // Injeta instruções NOP aleatórias
    void InjectRandomNOPs(void* codeAddr, size_t size);
    
    // Substitui padrões conhecidos por equivalentes
    void ReplaceKnownPatterns();
    
    // Encripta seções de código quando não estão em uso
    void EncryptIdleCode();
    
    // Altera timestamp de compilação
    void ModifyBuildTimestamp();
    
    // Randomiza ordem de funções
    void RandomizeFunctionOrder();
    
    // Remove símbolos e debug info
    void StripSymbols();
    
    // Modifica section headers para confundir análise
    void ObfuscateSectionHeaders();
    
    // Inicializa proteções de assinatura
    void InitializeSignatureHiding();
}
