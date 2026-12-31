#import "MemoryProtection.h"
#include "../fishhook/patch.h"
#include <mach/mach.h>
#include <mach/vm_statistics.h>
#include <mach-o/dyld.h>
#include <dlfcn.h>
#include <pthread.h>

namespace MemoryProtection {
    
    std::vector<ProtectedRegion> protectedRegions;
    
    static kern_return_t (*original_vm_region)(vm_map_t, vm_address_t*, vm_size_t*, 
                                                vm_region_flavor_t, vm_region_info_t,
                                                mach_msg_type_number_t*, mach_port_t*) = nullptr;
    
    static kern_return_t (*original_task_info)(task_name_t, task_flavor_t, 
                                                task_info_t, mach_msg_type_number_t*) = nullptr;
    
    bool ProtectMemoryRegion(void* address, size_t size, const char* name) {
        // Marca a região como protegida
        mprotect(address, size, PROT_READ | PROT_WRITE);
        
        ProtectedRegion region;
        region.address = address;
        region.size = size;
        region.name = name ? name : "unknown";
        protectedRegions.push_back(region);
        
        return true;
    }
    
    kern_return_t hooked_vm_region(
        vm_map_t target_task,
        vm_address_t *address,
        vm_size_t *size,
        vm_region_flavor_t flavor,
        vm_region_info_t info,
        mach_msg_type_number_t *count,
        mach_port_t *object_name) {
        
        kern_return_t result = original_vm_region(target_task, address, size, 
                                                   flavor, info, count, object_name);
        
        if (result == KERN_SUCCESS) {
            // Verifica se a região está na nossa lista de proteção
            for (const auto& region : protectedRegions) {
                uintptr_t regionStart = (uintptr_t)region.address;
                uintptr_t regionEnd = regionStart + region.size;
                
                if (*address >= regionStart && *address < regionEnd) {
                    // Pula essa região, retorna a próxima
                    *address = regionEnd;
                    return hooked_vm_region(target_task, address, size, flavor, 
                                           info, count, object_name);
                }
            }
        }
        
        return result;
    }
    
    kern_return_t hooked_task_info(
        task_name_t target_task,
        task_flavor_t flavor,
        task_info_t task_info_out,
        mach_msg_type_number_t *task_info_outCnt) {
        
        kern_return_t result = original_task_info(target_task, flavor, 
                                                   task_info_out, task_info_outCnt);
        
        if (result == KERN_SUCCESS && flavor == TASK_BASIC_INFO) {
            // Modifica informações da task para parecer legítima
            task_basic_info_t basic_info = (task_basic_info_t)task_info_out;
            // Reduz o tamanho virtual aparente
            basic_info->virtual_size = basic_info->virtual_size / 2;
            basic_info->resident_size = basic_info->resident_size / 2;
        }
        
        return result;
    }
    
    void RandomizeMemoryLayout() {
        // Aloca e libera blocos aleatórios para randomizar o layout
        for (int i = 0; i < 10; i++) {
            size_t size = (arc4random() % 1024) * 1024; // 0-1MB
            void* ptr = malloc(size);
            if (ptr) {
                memset(ptr, 0, size);
                free(ptr);
            }
        }
    }
    
    void ProtectStringsInMemory() {
        // XOR de strings sensíveis em memória
        // Implementado através das macros ENCRYPT já existentes
    }
    
    void AntiMemoryDump() {
        // Marca páginas como não-dumpable
        vm_address_t addr = 0;
        vm_size_t size = 0;
        
        while (true) {
            mach_port_t object_name;
            vm_region_basic_info_data_64_t info;
            mach_msg_type_number_t count = VM_REGION_BASIC_INFO_COUNT_64;
            
            kern_return_t kr = vm_region_64(mach_task_self(), &addr, &size,
                                           VM_REGION_BASIC_INFO_64,
                                           (vm_region_info_t)&info, &count, &object_name);
            
            if (kr != KERN_SUCCESS) break;
            
            // Marca regiões RWX como não-dumpable
            if ((info.protection & VM_PROT_EXECUTE) && 
                (info.protection & VM_PROT_WRITE)) {
                vm_protect(mach_task_self(), addr, size, FALSE, 
                          info.protection | VM_PROT_NO_CHANGE);
            }
            
            addr += size;
        }
    }
    
    bool DetectMemoryScanner() {
        static uint64_t lastCheckTime = 0;
        static int suspiciousCount = 0;
        
        uint64_t currentTime = mach_absolute_time();
        
        // Verifica se há muitas chamadas de vm_region em pouco tempo
        if (currentTime - lastCheckTime < 100000000) { // 100ms
            suspiciousCount++;
            if (suspiciousCount > 50) {
                return true; // Possível scanner de memória detectado
            }
        } else {
            suspiciousCount = 0;
        }
        
        lastCheckTime = currentTime;
        return false;
    }
    
    void CleanMemoryTraces() {
        // Limpa traces periódicamente
        static dispatch_source_t timer = nil;
        static dispatch_once_t onceToken;
        
        dispatch_once(&onceToken, ^{
            dispatch_queue_t queue = dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_LOW, 0);
            timer = dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER, 0, 0, queue);
            
            dispatch_source_set_timer(timer, dispatch_time(DISPATCH_TIME_NOW, 0),
                                     30 * NSEC_PER_SEC, 1 * NSEC_PER_SEC);
            
            dispatch_source_set_event_handler(timer, ^{
                // Sobrescreve áreas de memória não usadas
                malloc_zone_pressure_relief(nullptr, 0);
            });
            
            dispatch_resume(timer);
        });
    }
    
    void InitializeMemoryProtection() {
        // Hook vm_region
        original_vm_region = (decltype(original_vm_region))dlsym(RTLD_DEFAULT, "vm_region_64");
        if (original_vm_region) {
            MSHookFunction((void *)original_vm_region, (void *)hooked_vm_region, 
                          (void **)&original_vm_region);
        }
        
        // Hook task_info
        original_task_info = (decltype(original_task_info))dlsym(RTLD_DEFAULT, "task_info");
        if (original_task_info) {
            MSHookFunction((void *)original_task_info, (void *)hooked_task_info, 
                          (void **)&original_task_info);
        }
        
        RandomizeMemoryLayout();
        AntiMemoryDump();
        CleanMemoryTraces();
    }
}
