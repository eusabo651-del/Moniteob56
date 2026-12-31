#pragma once
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#include <sys/stat.h>
#include <dlfcn.h>
#include <mach-o/dyld.h>

// Anti-Jailbreak Detection Bypass
namespace AntiDetection {
    
    // Hook stat para esconder arquivos suspeitos
    static int (*original_stat)(const char *path, struct stat *buf) = nullptr;
    static int hooked_stat(const char *path, struct stat *buf) {
        if (path && (
            strstr(path, "Cydia") ||
            strstr(path, "Substrate") ||
            strstr(path, "MobileSubstrate") ||
            strstr(path, "jailbreak") ||
            strstr(path, "/.installed_") ||
            strstr(path, "/Applications/Cydia") ||
            strstr(path, "/Library/MobileSubstrate") ||
            strstr(path, "/bin/bash") ||
            strstr(path, "/usr/sbin/sshd") ||
            strstr(path, "/etc/apt") ||
            strstr(path, "Sileo") ||
            strstr(path, "Zebra"))) {
            errno = ENOENT;
            return -1;
        }
        return original_stat(path, buf);
    }
    
    // Hook fopen para esconder arquivos
    static FILE* (*original_fopen)(const char *filename, const char *mode) = nullptr;
    static FILE* hooked_fopen(const char *filename, const char *mode) {
        if (filename && (
            strstr(filename, "Cydia") ||
            strstr(filename, "Substrate") ||
            strstr(filename, "jailbreak") ||
            strstr(filename, "/.installed_"))) {
            return nullptr;
        }
        return original_fopen(filename, mode);
    }
    
    // Hook access para negar acesso a paths suspeitos
    static int (*original_access)(const char *path, int mode) = nullptr;
    static int hooked_access(const char *path, int mode) {
        if (path && (
            strstr(path, "Cydia") ||
            strstr(path, "Substrate") ||
            strstr(path, "jailbreak"))) {
            errno = ENOENT;
            return -1;
        }
        return original_access(path, mode);
    }
    
    // Detecta se está rodando em dispositivo jailbroken
    static bool isJailbroken() {
        // Sempre retorna false para enganar checks
        return false;
    }
    
    // Hook canOpenURL para esconder apps de jailbreak
    static bool shouldBlockURL(NSURL *url) {
        if (!url) return false;
        NSString *scheme = [url scheme];
        if ([scheme isEqualToString:@"cydia"] ||
            [scheme isEqualToString:@"sileo"] ||
            [scheme isEqualToString:@"zbra"]) {
            return true;
        }
        return false;
    }
    
    void InitializeAntiJailbreakHooks();
}
