#pragma once
#include <mach/mach.h>
#include <mach/vm_map.h>
#include <sys/mman.h>
#include <dlfcn.h>
#include <vector>
#include <string>

namespace MemoryProtection {
    
    // Estrutura para armazenar regiões de memória protegidas
    struct ProtectedRegion {
        void* address;
        size_t size;
        std::string name;
    };
    
    // Lista de regiões protegidas
    extern std::vector<ProtectedRegion> protectedRegions;
    
    // Protege uma região de memória contra leitura externa
    bool ProtectMemoryRegion(void* address, size_t size, const char* name);
    
    // Hook vm_region para esconder regiões suspeitas
    kern_return_t hooked_vm_region(
        vm_map_t target_task,
        vm_address_t *address,
        vm_size_t *size,
        vm_region_flavor_t flavor,
        vm_region_info_t info,
        mach_msg_type_number_t *count,
        mach_port_t *object_name);
    
    // Hook task_info para esconder informações da task
    kern_return_t hooked_task_info(
        task_name_t target_task,
        task_flavor_t flavor,
        task_info_t task_info_out,
        mach_msg_type_number_t *task_info_outCnt);
    
    // Randomiza o layout de memória
    void RandomizeMemoryLayout();
    
    // Protege strings em memória com XOR
    void ProtectStringsInMemory();
    
    // Anti-dump de memória
    void AntiMemoryDump();
    
    // Detecta scanners de memória
    bool DetectMemoryScanner();
    
    // Inicializa proteções de memória
    void InitializeMemoryProtection();
    
    // Limpa traces da memória
    void CleanMemoryTraces();
}
