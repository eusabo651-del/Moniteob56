#pragma once
#include <sys/types.h>
#include <sys/sysctl.h>
#include <unistd.h>
#include <mach/mach.h>
#include <pthread.h>

namespace AntiDebug {
    
    // Verifica se debugger está anexado (via ptrace)
    bool IsDebuggerPresent();
    
    // Anti-ptrace: impede que debugger se anexe
    void PreventPtraceAttach();
    
    // Detecta breakpoints
    bool DetectBreakpoints();
    
    // Thread de monitoramento anti-debug
    void* AntiDebugThread(void* arg);
    
    // Detecta instrumentação dinâmica (Frida, Cycript, etc)
    bool DetectDynamicInstrumentation();
    
    // Verifica se processo está sendo trackeado
    bool IsBeingTraced();
    
    // Anti-sysctl: esconde informações do processo
    int hooked_sysctl(int *name, u_int namelen, void *oldp, size_t *oldlenp, 
                     void *newp, size_t newlen);
    
    // Detecta Frida especificamente
    bool DetectFrida();
    
    // Detecta IDA/LLDB
    bool DetectIDA();
    
    // Crash se debugger for detectado
    void CrashIfDebugged();
    
    // Thread watchdog
    void StartAntiDebugWatchdog();
    
    // Inicializa proteções anti-debug
    void InitializeAntiDebug();
    
    // Obfusca control flow
    template<typename Func>
    inline __attribute__((always_inline)) void ObfuscatedCall(Func f) {
        volatile int junk = 0;
        for (int i = 0; i < 3; i++) junk += i;
        f();
        for (int i = 0; i < 3; i++) junk -= i;
    }
}
