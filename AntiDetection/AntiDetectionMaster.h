#pragma once

// Master header para sistema anti-detecção
// Inclui todos os módulos de proteção

#include "JailbreakDetection.h"
#include "MemoryProtection.h"
#include "AntiDebug.h"
#include "SignatureHiding.h"

namespace AntiDetectionMaster {
    
    // Nível de proteção
    enum ProtectionLevel {
        PROTECTION_MINIMAL = 0,    // Apenas anti-jailbreak básico
        PROTECTION_STANDARD = 1,   // Anti-jailbreak + anti-debug
        PROTECTION_AGGRESSIVE = 2, // Tudo ativado + watchdog
        PROTECTION_PARANOID = 3    // Máxima proteção + crashes em detecção
    };
    
    // Configuração global
    struct AntiDetectionConfig {
        ProtectionLevel level;
        bool enableJailbreakHiding;
        bool enableMemoryProtection;
        bool enableAntiDebug;
        bool enableSignatureHiding;
        bool crashOnDetection;
        bool verboseLogging;
    };
    
    // Configuração padrão
    extern AntiDetectionConfig g_config;
    
    // Inicializa TODAS as proteções
    void InitializeAllProtections(ProtectionLevel level = PROTECTION_AGGRESSIVE);
    
    // Inicializa com configuração customizada
    void InitializeWithConfig(const AntiDetectionConfig& config);
    
    // Status das proteções
    struct ProtectionStatus {
        bool jailbreakHidden;
        bool memoryProtected;
        bool antiDebugActive;
        bool signaturesHidden;
        bool threatDetected;
        const char* lastThreat;
    };
    
    // Obtém status atual
    ProtectionStatus GetProtectionStatus();
    
    // Callback quando ameaça é detectada
    typedef void (*ThreatDetectedCallback)(const char* threatType);
    void SetThreatCallback(ThreatDetectedCallback callback);
    
    // Desabilita temporariamente proteções (para debugging legítimo)
    void DisableProtections();
    
    // Reabilita proteções
    void EnableProtections();
}
