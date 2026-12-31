#import "JailbreakDetection.h"
#include "../fishhook/patch.h"
#include <dlfcn.h>
#include <objc/runtime.h>

namespace AntiDetection {
    
    void InitializeAntiJailbreakHooks() {
        // Hook stat
        original_stat = (decltype(original_stat))dlsym(RTLD_DEFAULT, "stat");
        MSHookFunction((void *)original_stat, (void *)hooked_stat, (void **)&original_stat);
        
        // Hook fopen
        original_fopen = (decltype(original_fopen))dlsym(RTLD_DEFAULT, "fopen");
        MSHookFunction((void *)original_fopen, (void *)hooked_fopen, (void **)&original_fopen);
        
        // Hook access
        original_access = (decltype(original_access))dlsym(RTLD_DEFAULT, "access");
        MSHookFunction((void *)original_access, (void *)hooked_access, (void **)&original_access);
        
        // Hook UIApplication canOpenURL para esconder apps de jailbreak
        Method originalMethod = class_getInstanceMethod([UIApplication class], @selector(canOpenURL:));
        IMP originalIMP = method_getImplementation(originalMethod);
        
        IMP newIMP = imp_implementationWithBlock(^BOOL(id _self, NSURL *url) {
            if (shouldBlockURL(url)) {
                return NO;
            }
            typedef BOOL (*OriginalFunction)(id, SEL, NSURL *);
            return ((OriginalFunction)originalIMP)(_self, @selector(canOpenURL:), url);
        });
        
        method_setImplementation(originalMethod, newIMP);
    }
}
