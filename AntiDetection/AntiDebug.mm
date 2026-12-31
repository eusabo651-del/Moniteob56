#import "AntiDebug.h"
#include <sys/types.h>
#include <sys/sysctl.h>
#include <dlfcn.h>
#include <mach-o/dyld.h>
#include "../fishhook/patch.h"

namespace AntiDebug {
    
    static int (*original_sysctl)(int *, u_int, void *, size_t *, void *, size_t) = nullptr;
    static pthread_t watchdogThread;
    static bool keepWatching = true;
    
    bool IsDebuggerPresent() {
        int mib[4];
        struct kinfo_proc info;
        size_t size = sizeof(info);
        
        info.kp_proc.p_flag = 0;
        
        mib[0] = CTL_KERN;
        mib[1] = KERN_PROC;
        mib[2] = KERN_PROC_PID;
        mib[3] = getpid();
        
        sysctl(mib, sizeof(mib) / sizeof(*mib), &info, &size, NULL, 0);
        
        return (info.kp_proc.p_flag & P_TRACED) != 0;
    }
    
    void PreventPtraceAttach() {
        // PT_DENY_ATTACH
        #define PT_DENY_ATTACH 31
        
        typedef int (*ptrace_ptr_t)(int _request, pid_t _pid, caddr_t _addr, int _data);
        void* handle = dlopen(NULL, RTLD_GLOBAL | RTLD_NOW);
        ptrace_ptr_t ptrace_ptr = (ptrace_ptr_t)dlsym(handle, "ptrace");
        
        if (ptrace_ptr) {
            ptrace_ptr(PT_DENY_ATTACH, 0, 0, 0);
        }
        dlclose(handle);
    }
    
    bool DetectBreakpoints() {
        // Verifica INT3 (0xCC) em funções críticas
        uint8_t* funcPtr = (uint8_t*)DetectBreakpoints;
        for (int i = 0; i < 100; i++) {
            if (funcPtr[i] == 0xCC || funcPtr[i] == 0xC3) {
                return true;
            }
        }
        return false;
    }
    
    bool IsBeingTraced() {
        int mib[4];
        struct kinfo_proc info;
        size_t size = sizeof(info);
        
        mib[0] = CTL_KERN;
        mib[1] = KERN_PROC;
        mib[2] = KERN_PROC_PID;
        mib[3] = getpid();
        
        if (sysctl(mib, 4, &info, &size, NULL, 0) == -1) {
            return false;
        }
        
        return (info.kp_proc.p_flag & P_TRACED) != 0;
    }
    
    int hooked_sysctl(int *name, u_int namelen, void *oldp, size_t *oldlenp, 
                     void *newp, size_t newlen) {
        
        // Se for query de KERN_PROC, esconde o flag P_TRACED
        if (namelen >= 2 && name[0] == CTL_KERN && name[1] == KERN_PROC) {
            int result = original_sysctl(name, namelen, oldp, oldlenp, newp, newlen);
            
            if (result == 0 && oldp) {
                struct kinfo_proc *info = (struct kinfo_proc *)oldp;
                // Remove o flag P_TRACED
                info->kp_proc.p_flag &= ~P_TRACED;
            }
            
            return result;
        }
        
        return original_sysctl(name, namelen, oldp, oldlenp, newp, newlen);
    }
    
    bool DetectFrida() {
        // Verifica se Frida está carregado
        const char* fridaLibs[] = {
            "frida",
            "frida-agent",
            "frida-gadget",
            "FridaGadget",
            NULL
        };
        
        for (uint32_t i = 0; i < _dyld_image_count(); i++) {
            const char* imageName = _dyld_get_image_name(i);
            if (!imageName) continue;
            
            for (int j = 0; fridaLibs[j] != NULL; j++) {
                if (strstr(imageName, fridaLibs[j])) {
                    return true;
                }
            }
        }
        
        // Verifica portas Frida (27042, 27043)
        // Implementação simplificada
        return false;
    }
    
    bool DetectIDA() {
        // Verifica se IDA/LLDB está conectado através de task ports
        mach_port_t exception_port = MACH_PORT_NULL;
        exception_mask_t exception_mask = EXC_MASK_ALL & ~(EXC_MASK_RESOURCE | EXC_MASK_GUARD);
        
        mach_msg_type_number_t count = 0;
        exception_handler_t handler;
        exception_behavior_t behavior;
        thread_state_flavor_t flavor;
        
        kern_return_t kr = task_get_exception_ports(
            mach_task_self(),
            exception_mask,
            &exception_mask,
            &count,
            &handler,
            &behavior,
            &flavor
        );
        
        if (kr == KERN_SUCCESS && count > 0) {
            return true; // Exception handler instalado (possivelmente debugger)
        }
        
        return false;
    }
    
    bool DetectDynamicInstrumentation() {
        return DetectFrida() || DetectIDA();
    }
    
    void CrashIfDebugged() {
        if (IsDebuggerPresent() || IsBeingTraced() || DetectDynamicInstrumentation()) {
            // Crash de forma obscura
            volatile int* crash = nullptr;
            *crash = 0xDEADBEEF;
        }
    }
    
    void* AntiDebugThread(void* arg) {
        while (keepWatching) {
            // Verifica a cada 500ms
            usleep(500000);
            
            if (IsDebuggerPresent() || IsBeingTraced()) {
                CrashIfDebugged();
            }
            
            if (DetectBreakpoints()) {
                CrashIfDebugged();
            }
            
            if (DetectDynamicInstrumentation()) {
                CrashIfDebugged();
            }
        }
        return NULL;
    }
    
    void StartAntiDebugWatchdog() {
        pthread_create(&watchdogThread, NULL, AntiDebugThread, NULL);
        pthread_detach(watchdogThread);
    }
    
    void InitializeAntiDebug() {
        // Previne ptrace
        PreventPtraceAttach();
        
        // Hook sysctl
        original_sysctl = (decltype(original_sysctl))dlsym(RTLD_DEFAULT, "sysctl");
        if (original_sysctl) {
            MSHookFunction((void *)original_sysctl, (void *)hooked_sysctl, 
                          (void **)&original_sysctl);
        }
        
        // Inicia watchdog
        StartAntiDebugWatchdog();
        
        // Verificação inicial
        CrashIfDebugged();
    }
}
