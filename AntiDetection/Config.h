#pragma once

// ============================================
// CONFIGURAÇÃO DO SISTEMA ANTI-DETECÇÃO
// ============================================

// Ajuste estas configurações conforme necessário

// --- NÍVEL DE PROTEÇÃO GLOBAL ---
// 0 = PROTECTION_MINIMAL
// 1 = PROTECTION_STANDARD
// 2 = PROTECTION_AGGRESSIVE (Recomendado)
// 3 = PROTECTION_PARANOID (Crashará se detectar ameaças)
#define ANTIDETECT_PROTECTION_LEVEL 2

// --- MÓDULOS INDIVIDUAIS ---
// Descomente para DESABILITAR um módulo específico

// #define ANTIDETECT_DISABLE_JAILBREAK_HIDING    // Desabilita bypass de jailbreak detection
// #define ANTIDETECT_DISABLE_MEMORY_PROTECTION   // Desabilita proteção de memória
// #define ANTIDETECT_DISABLE_ANTIDEBUG           // Desabilita anti-debug
// #define ANTIDETECT_DISABLE_SIGNATURE_HIDING    // Desabilita ofuscação de assinaturas

// --- COMPORTAMENTO ---
#define ANTIDETECT_CRASH_ON_DETECTION false     // true = crashará se detectar ameaça
#define ANTIDETECT_VERBOSE_LOGGING false        // true = mostra logs detalhados (NÃO use em produção!)

// --- INTERVALOS DE CHECAGEM (em microsegundos) ---
#define ANTIDETECT_WATCHDOG_INTERVAL 500000     // 500ms (padrão)
#define ANTIDETECT_MEMORY_CLEAN_INTERVAL 30     // 30 segundos

// --- SENSIBILIDADE DE DETECÇÃO ---
#define ANTIDETECT_MEMORY_SCAN_THRESHOLD 50     // Número de scans suspeitos antes de alertar
#define ANTIDETECT_FRIDA_CHECK_ENABLED true     // Verifica presença do Frida

// --- PROTEÇÃO DE STRINGS ---
// Já usa ENCRYPT/oxorany automaticamente
// Descomente para usar XOR adicional em runtime
// #define ANTIDETECT_DOUBLE_ENCRYPT_STRINGS

// --- ANTI-DUMP ---
#define ANTIDETECT_MARK_PAGES_NO_DUMP true      // Marca páginas RWX como não-dumpable

// --- RANDOMIZAÇÃO ---
#define ANTIDETECT_RANDOMIZE_MEMORY_LAYOUT true // Randomiza layout de memória na inicialização
#define ANTIDETECT_RANDOM_NOP_INJECTION false   // Injeta NOPs aleatórios (EXPERIMENTAL - pode causar instabilidade)

// --- HOOKS ---
#define ANTIDETECT_HOOK_STAT true               // Hook stat() para esconder arquivos
#define ANTIDETECT_HOOK_FOPEN true              // Hook fopen() para bloquear leituras
#define ANTIDETECT_HOOK_ACCESS true             // Hook access() para negar checagens
#define ANTIDETECT_HOOK_SYSCTL true             // Hook sysctl() para esconder P_TRACED
#define ANTIDETECT_HOOK_VM_REGION true          // Hook vm_region para esconder memória
#define ANTIDETECT_HOOK_TASK_INFO true          // Hook task_info para modificar info do processo

// --- PATHS BLOQUEADOS ---
// Adicione paths adicionais que devem ser escondidos
#define ANTIDETECT_BLOCKED_PATHS \
    "Cydia", \
    "Substrate", \
    "MobileSubstrate", \
    "jailbreak", \
    "/.installed_", \
    "/Applications/Cydia", \
    "/Library/MobileSubstrate", \
    "/bin/bash", \
    "/usr/sbin/sshd", \
    "/etc/apt", \
    "Sileo", \
    "Zebra", \
    "Checkra1n", \
    "unc0ver", \
    "Taurine", \
    "Odyssey"

// --- BIBLIOTECAS SUSPEITAS ---
// Dylibs que indicam instrumentação/modificação
#define ANTIDETECT_SUSPICIOUS_LIBS \
    "frida", \
    "frida-agent", \
    "frida-gadget", \
    "FridaGadget", \
    "cycript", \
    "Cycript", \
    "substitute", \
    "Substrate", \
    "Cephei", \
    "rocketbootstrap"

// --- PORTAS SUSPEITAS ---
// Portas usadas por ferramentas de hacking
#define ANTIDETECT_SUSPICIOUS_PORTS \
    27042,  /* Frida default */ \
    27043,  /* Frida */ \
    8888,   /* Cycript */ \
    4444    /* Metasploit */

// --- TIMING ANTI-TAMPER ---
#define ANTIDETECT_ENABLE_TIMING_CHECKS false   // Detecta slowdowns causados por hooks (EXPERIMENTAL)
#define ANTIDETECT_MAX_ACCEPTABLE_SLOWDOWN 1.5  // 50% mais lento que normal

// --- INTEGRIDADE DE CÓDIGO ---
#define ANTIDETECT_VERIFY_CODE_INTEGRITY false  // Verifica hashes de seções (EXPERIMENTAL)
#define ANTIDETECT_CODE_INTEGRITY_INTERVAL 60   // Segundos entre verificações

// --- OFUSCAÇÃO ADICIONAL ---
#define ANTIDETECT_USE_CONTROL_FLOW_FLATTENING false  // Flattening de control flow (pesado)
#define ANTIDETECT_USE_JUNK_CODE_INSERTION false      // Insere código lixo (pesado)

// --- DEBUG MODE ---
// NUNCA deixe habilitado em builds de produção!
#ifdef DEBUG
    #undef ANTIDETECT_VERBOSE_LOGGING
    #define ANTIDETECT_VERBOSE_LOGGING true
    
    #undef ANTIDETECT_CRASH_ON_DETECTION
    #define ANTIDETECT_CRASH_ON_DETECTION false
#endif

// --- MACROS DE CONVENIÊNCIA ---
#define ANTIDETECT_LOG(msg) \
    if (ANTIDETECT_VERBOSE_LOGGING) { \
        NSLog(@"[AntiDetect] %s", msg); \
    }

#define ANTIDETECT_LOG_FMT(fmt, ...) \
    if (ANTIDETECT_VERBOSE_LOGGING) { \
        NSLog(@"[AntiDetect] " fmt, ##__VA_ARGS__); \
    }

// --- VALIDAÇÃO DE CONFIGURAÇÃO ---
#if ANTIDETECT_PROTECTION_LEVEL < 0 || ANTIDETECT_PROTECTION_LEVEL > 3
    #error "ANTIDETECT_PROTECTION_LEVEL deve estar entre 0 e 3"
#endif

#if ANTIDETECT_PROTECTION_LEVEL == 3 && !ANTIDETECT_CRASH_ON_DETECTION
    #warning "PROTECTION_PARANOID sem CRASH_ON_DETECTION não faz sentido"
#endif

#if ANTIDETECT_VERBOSE_LOGGING && !defined(DEBUG)
    #warning "VERBOSE_LOGGING habilitado em build de produção!"
#endif
