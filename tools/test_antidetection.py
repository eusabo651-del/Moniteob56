#!/usr/bin/env python3
"""
Test Script para Sistema Anti-Detecção
Valida se as proteções estão funcionando corretamente
"""

import subprocess
import sys
import os
import time
from pathlib import Path

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

def print_header(text):
    print(f"\n{Colors.BLUE}{'='*60}{Colors.END}")
    print(f"{Colors.BLUE}{text.center(60)}{Colors.END}")
    print(f"{Colors.BLUE}{'='*60}{Colors.END}\n")

def print_success(text):
    print(f"{Colors.GREEN}✓ {text}{Colors.END}")

def print_error(text):
    print(f"{Colors.RED}✗ {text}{Colors.END}")

def print_warning(text):
    print(f"{Colors.YELLOW}⚠ {text}{Colors.END}")

def print_info(text):
    print(f"{Colors.BLUE}ℹ {text}{Colors.END}")

class AntiDetectionTester:
    def __init__(self, dylib_path):
        self.dylib_path = Path(dylib_path)
        self.passed = 0
        self.failed = 0
        self.warnings = 0
        
    def test_file_exists(self):
        """Verifica se o dylib foi compilado"""
        print_header("TESTE 1: Verificação de Build")
        
        if self.dylib_path.exists():
            print_success(f"Dylib encontrado: {self.dylib_path}")
            self.passed += 1
            return True
        else:
            print_error(f"Dylib não encontrado: {self.dylib_path}")
            self.failed += 1
            return False
    
    def test_antidetection_symbols(self):
        """Verifica se símbolos anti-detecção estão presentes"""
        print_header("TESTE 2: Símbolos Anti-Detecção")
        
        try:
            result = subprocess.run(
                ['nm', str(self.dylib_path)],
                capture_output=True,
                text=True
            )
            
            symbols_to_check = [
                'AntiDetectionMaster',
                'InitializeAllProtections',
                'JailbreakDetection',
                'MemoryProtection',
                'AntiDebug'
            ]
            
            found = []
            for symbol in symbols_to_check:
                if symbol in result.stdout:
                    found.append(symbol)
                    print_success(f"Símbolo encontrado: {symbol}")
            
            if len(found) >= 3:
                self.passed += 1
                return True
            else:
                print_error(f"Apenas {len(found)}/{len(symbols_to_check)} símbolos encontrados")
                self.failed += 1
                return False
                
        except FileNotFoundError:
            print_warning("Comando 'nm' não encontrado, pulando teste")
            self.warnings += 1
            return None
    
    def test_string_encryption(self):
        """Verifica se strings suspeitas estão ofuscadas"""
        print_header("TESTE 3: Ofuscação de Strings")
        
        try:
            result = subprocess.run(
                ['strings', str(self.dylib_path)],
                capture_output=True,
                text=True
            )
            
            suspicious_strings = [
                'ESP',
                'Aimbot',
                'Wallhack',
                'NoRecoil',
                'cheat',
                'hack',
                'mod'
            ]
            
            found_unencrypted = []
            for string in suspicious_strings:
                if string.lower() in result.stdout.lower():
                    found_unencrypted.append(string)
                    print_error(f"String não ofuscada encontrada: {string}")
            
            if len(found_unencrypted) == 0:
                print_success("Nenhuma string suspeita em texto claro")
                self.passed += 1
                return True
            else:
                print_warning(f"{len(found_unencrypted)} strings suspeitas encontradas")
                self.warnings += 1
                return False
                
        except FileNotFoundError:
            print_warning("Comando 'strings' não encontrado, pulando teste")
            self.warnings += 1
            return None
    
    def test_dependencies(self):
        """Verifica dependências suspeitas"""
        print_header("TESTE 4: Dependências")
        
        try:
            result = subprocess.run(
                ['otool', '-L', str(self.dylib_path)],
                capture_output=True,
                text=True
            )
            
            suspicious_deps = [
                'frida',
                'cycript',
                'substrate'
            ]
            
            found_suspicious = []
            for dep in suspicious_deps:
                if dep.lower() in result.stdout.lower():
                    found_suspicious.append(dep)
                    print_error(f"Dependência suspeita: {dep}")
            
            if len(found_suspicious) == 0:
                print_success("Nenhuma dependência suspeita encontrada")
                self.passed += 1
                return True
            else:
                print_error(f"{len(found_suspicious)} dependências suspeitas")
                self.failed += 1
                return False
                
        except FileNotFoundError:
            print_warning("Comando 'otool' não encontrado, pulando teste")
            self.warnings += 1
            return None
    
    def test_code_signing(self):
        """Verifica assinatura de código"""
        print_header("TESTE 5: Code Signing")
        
        try:
            result = subprocess.run(
                ['codesign', '-dv', str(self.dylib_path)],
                capture_output=True,
                text=True,
                stderr=subprocess.STDOUT
            )
            
            if 'Signature' in result.stdout:
                print_success("Dylib possui assinatura")
                self.passed += 1
                return True
            else:
                print_warning("Dylib não está assinado")
                print_info("Será necessário assinar antes da instalação")
                self.warnings += 1
                return None
                
        except FileNotFoundError:
            print_warning("Comando 'codesign' não encontrado, pulando teste")
            self.warnings += 1
            return None
    
    def test_stripped_symbols(self):
        """Verifica se símbolos debug foram removidos"""
        print_header("TESTE 6: Strip de Símbolos")
        
        try:
            result = subprocess.run(
                ['nm', '-a', str(self.dylib_path)],
                capture_output=True,
                text=True
            )
            
            debug_symbols = []
            for line in result.stdout.split('\n'):
                if ' N ' in line or ' n ' in line:
                    debug_symbols.append(line.strip())
            
            if len(debug_symbols) < 10:
                print_success(f"Poucos símbolos debug: {len(debug_symbols)}")
                self.passed += 1
                return True
            else:
                print_warning(f"Muitos símbolos debug encontrados: {len(debug_symbols)}")
                print_info("Considere usar 'strip -x' no dylib")
                self.warnings += 1
                return False
                
        except FileNotFoundError:
            print_warning("Comando 'nm' não encontrado, pulando teste")
            self.warnings += 1
            return None
    
    def test_file_size(self):
        """Verifica tamanho do arquivo"""
        print_header("TESTE 7: Tamanho do Arquivo")
        
        size_mb = self.dylib_path.stat().st_size / (1024 * 1024)
        
        print_info(f"Tamanho: {size_mb:.2f} MB")
        
        if size_mb < 5:
            print_success("Tamanho razoável")
            self.passed += 1
        elif size_mb < 10:
            print_warning("Tamanho um pouco grande")
            self.warnings += 1
        else:
            print_error("Arquivo muito grande, pode chamar atenção")
            self.failed += 1
        
        return size_mb < 10
    
    def run_all_tests(self):
        """Executa todos os testes"""
        print_header("TESTADOR DE SISTEMA ANTI-DETECÇÃO")
        print_info(f"Testando: {self.dylib_path}")
        
        if not self.test_file_exists():
            print_error("Build falhou ou arquivo não encontrado")
            return False
        
        self.test_antidetection_symbols()
        self.test_string_encryption()
        self.test_dependencies()
        self.test_code_signing()
        self.test_stripped_symbols()
        self.test_file_size()
        
        # Relatório final
        print_header("RELATÓRIO FINAL")
        
        total = self.passed + self.failed + self.warnings
        
        print(f"\n{Colors.GREEN}Passou: {self.passed}{Colors.END}")
        print(f"{Colors.RED}Falhou: {self.failed}{Colors.END}")
        print(f"{Colors.YELLOW}Avisos: {self.warnings}{Colors.END}")
        print(f"\nTotal: {total} testes\n")
        
        if self.failed == 0:
            print_success("✓ Todos os testes críticos passaram!")
            if self.warnings > 0:
                print_warning(f"Mas {self.warnings} avisos foram encontrados")
            return True
        else:
            print_error(f"✗ {self.failed} teste(s) falharam")
            return False

def main():
    if len(sys.argv) > 1:
        dylib_path = sys.argv[1]
    else:
        # Tenta encontrar automaticamente
        possible_paths = [
            'out/FFPanel5656.dylib',
            '.theos/obj/FFPanel5656.dylib',
            'FFPanel5656.dylib'
        ]
        
        dylib_path = None
        for path in possible_paths:
            if Path(path).exists():
                dylib_path = path
                break
        
        if not dylib_path:
            print_error("Dylib não encontrado!")
            print_info("Uso: python3 test_antidetection.py <caminho_do_dylib>")
            sys.exit(1)
    
    tester = AntiDetectionTester(dylib_path)
    success = tester.run_all_tests()
    
    sys.exit(0 if success else 1)

if __name__ == '__main__':
    main()
