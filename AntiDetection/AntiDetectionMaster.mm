#import "AntiDetectionMaster.h"
#import <Foundation/Foundation.h>

namespace AntiDetectionMaster {
    
    AntiDetectionConfig g_config = {
        .level = PROTECTION_AGGRESSIVE,
        .enableJailbreakHiding = true,
        .enableMemoryProtection = true,
        .enableAntiDebug = true,
        .enableSignatureHiding = true,
        .crashOnDetection = false, // Desabilitado por padrão para não crashear durante testes
        .verboseLogging = false
    };
    
    static ThreatDetectedCallback g_threatCallback = nullptr;
    static bool g_protectionsEnabled = true;
    static ProtectionStatus g_status = {0};
    
    void LogProtection(const char* message) {
        if (g_config.verboseLogging) {
            NSLog(@"[AntiDetection] %s", message);
        }
    }
    
    void InitializeAllProtections(ProtectionLevel level) {
        g_config.level = level;
        
        switch (level) {
            case PROTECTION_MINIMAL:
                g_config.enableJailbreakHiding = true;
                g_config.enableMemoryProtection = false;
                g_config.enableAntiDebug = false;
                g_config.enableSignatureHiding = false;
                g_config.crashOnDetection = false;
                break;
                
            case PROTECTION_STANDARD:
                g_config.enableJailbreakHiding = true;
                g_config.enableMemoryProtection = true;
                g_config.enableAntiDebug = true;
                g_config.enableSignatureHiding = false;
                g_config.crashOnDetection = false;
                break;
                
            case PROTECTION_AGGRESSIVE:
                g_config.enableJailbreakHiding = true;
                g_config.enableMemoryProtection = true;
                g_config.enableAntiDebug = true;
                g_config.enableSignatureHiding = true;
                g_config.crashOnDetection = false;
                break;
                
            case PROTECTION_PARANOID:
                g_config.enableJailbreakHiding = true;
                g_config.enableMemoryProtection = true;
                g_config.enableAntiDebug = true;
                g_config.enableSignatureHiding = true;
                g_config.crashOnDetection = true;
                break;
        }
        
        InitializeWithConfig(g_config);
    }
    
    void InitializeWithConfig(const AntiDetectionConfig& config) {
        g_config = config;
        
        if (!g_protectionsEnabled) {
            LogProtection("Protections are disabled, skipping initialization");
            return;
        }
        
        LogProtection("Initializing anti-detection system...");
        
        // Inicializa módulos baseado na configuração
        if (config.enableJailbreakHiding) {
            LogProtection("Initializing jailbreak detection bypass...");
            AntiDetection::InitializeAntiJailbreakHooks();
            g_status.jailbreakHidden = true;
        }
        
        if (config.enableMemoryProtection) {
            LogProtection("Initializing memory protection...");
            MemoryProtection::InitializeMemoryProtection();
            g_status.memoryProtected = true;
        }
        
        if (config.enableAntiDebug) {
            LogProtection("Initializing anti-debug protection...");
            AntiDebug::InitializeAntiDebug();
            g_status.antiDebugActive = true;
        }
        
        if (config.enableSignatureHiding) {
            LogProtection("Initializing signature hiding...");
            SignatureHiding::InitializeSignatureHiding();
            g_status.signaturesHidden = true;
        }
        
        LogProtection("Anti-detection system initialized successfully");
        
        // Verificação periódica de ameaças
        dispatch_queue_t queue = dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_LOW, 0);
        dispatch_async(queue, ^{
            while (g_protectionsEnabled) {
                sleep(5);
                
                // Verifica ameaças
                if (config.enableAntiDebug) {
                    if (AntiDebug::IsDebuggerPresent()) {
                        g_status.threatDetected = true;
                        g_status.lastThreat = "Debugger detected";
                        
                        if (g_threatCallback) {
                            g_threatCallback("Debugger");
                        }
                        
                        if (config.crashOnDetection) {
                            AntiDebug::CrashIfDebugged();
                        }
                    }
                    
                    if (AntiDebug::DetectDynamicInstrumentation()) {
                        g_status.threatDetected = true;
                        g_status.lastThreat = "Dynamic instrumentation detected";
                        
                        if (g_threatCallback) {
                            g_threatCallback("DynamicInstrumentation");
                        }
                        
                        if (config.crashOnDetection) {
                            AntiDebug::CrashIfDebugged();
                        }
                    }
                }
                
                if (config.enableMemoryProtection) {
                    if (MemoryProtection::DetectMemoryScanner()) {
                        g_status.threatDetected = true;
                        g_status.lastThreat = "Memory scanner detected";
                        
                        if (g_threatCallback) {
                            g_threatCallback("MemoryScanner");
                        }
                    }
                }
            }
        });
    }
    
    ProtectionStatus GetProtectionStatus() {
        return g_status;
    }
    
    void SetThreatCallback(ThreatDetectedCallback callback) {
        g_threatCallback = callback;
    }
    
    void DisableProtections() {
        g_protectionsEnabled = false;
        LogProtection("Protections disabled");
    }
    
    void EnableProtections() {
        g_protectionsEnabled = true;
        LogProtection("Protections enabled");
    }
}
