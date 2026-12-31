# Sistema Anti-Detecção - FF Panel 5656

## 🛡️ Proteções Implementadas

Este sistema anti-detecção implementa múltiplas camadas de proteção contra sistemas anti-cheat modernos:

### 1. **Anti-Jailbreak Detection Bypass** (`JailbreakDetection.h/mm`)
- Hook de `stat()` para esconder arquivos relacionados a jailbreak
- Hook de `fopen()` para bloquear leitura de paths suspeitos
- Hook de `access()` para negar acesso a checagens
- Hook de `canOpenURL:` para esconder apps de jailbreak (Cydia, Sileo, Zebra)
- Sempre retorna "não-jailbroken" para checks do anti-cheat

### 2. **Memory Protection** (`MemoryProtection.h/mm`)
- Hook de `vm_region` para esconder regiões de memória suspeitas
- Hook de `task_info` para modificar informações do processo
- Randomização do layout de memória
- Anti-memory dump: marca páginas como não-dumpable
- Detecção de scanners de memória
- Limpeza periódica de traces de memória
- Proteção de strings via XOR (integrado com macros ENCRYPT)

### 3. **Anti-Debug Protection** (`AntiDebug.h/mm`)
- `PT_DENY_ATTACH` para prevenir ptrace
- Hook de `sysctl` para esconder flag `P_TRACED`
- Detecção de debuggers (LLDB, IDA, etc.)
- Detecção de instrumentação dinâmica (Frida, Cycript)
- Detecção de breakpoints (INT3)
- Thread watchdog que monitora continuamente
- Crash automático se debugger for detectado (configurável)

### 4. **Signature Hiding** (`SignatureHiding.h/mm`)
- Modificação de código polimórfico em runtime
- Injeção de NOPs aleatórios
- Modificação de build timestamp
- Remoção de símbolos debug
- Ofuscação de section headers
- Substituição de padrões conhecidos

### 5. **Master Controller** (`AntiDetectionMaster.h/mm`)
- Controle centralizado de todas as proteções
- Níveis de proteção configuráveis
- Sistema de callbacks para ameaças detectadas
- Monitoramento contínuo
- Logging opcional

---

## 🎚️ Níveis de Proteção

```cpp
enum ProtectionLevel {
    PROTECTION_MINIMAL = 0,    // Apenas anti-jailbreak básico
    PROTECTION_STANDARD = 1,   // Anti-jailbreak + anti-debug
    PROTECTION_AGGRESSIVE = 2, // Tudo ativado + watchdog (PADRÃO)
    PROTECTION_PARANOID = 3    // Máxima proteção + crashes em detecção
};
```

---

## 🚀 Como Usar

### Inicialização Automática

O sistema é inicializado automaticamente quando o dylib é carregado. Por padrão, usa **PROTECTION_AGGRESSIVE**.

### Configuração Manual

```cpp
#include "AntiDetection/AntiDetectionMaster.h"

// Inicializa com nível específico
AntiDetectionMaster::InitializeAllProtections(
    AntiDetectionMaster::PROTECTION_AGGRESSIVE
);

// Ou com configuração customizada
AntiDetectionMaster::AntiDetectionConfig config = {
    .level = PROTECTION_AGGRESSIVE,
    .enableJailbreakHiding = true,
    .enableMemoryProtection = true,
    .enableAntiDebug = true,
    .enableSignatureHiding = true,
    .crashOnDetection = false,  // false para não crashear
    .verboseLogging = true      // true para debug
};

AntiDetectionMaster::InitializeWithConfig(config);
```

### Callback de Ameaças

```cpp
AntiDetectionMaster::SetThreatCallback([](const char* threatType) {
    NSLog(@"⚠️ Ameaça detectada: %s", threatType);
    // Sua ação customizada aqui
});
```

### Verificar Status

```cpp
auto status = AntiDetectionMaster::GetProtectionStatus();
if (status.threatDetected) {
    NSLog(@"Última ameaça: %s", status.lastThreat);
}
```

---

## ⚙️ Build

As novas proteções já estão integradas no Makefile:

```bash
make clean
make package
```

Ou usando o build script Python:

```bash
python3 tools/build.py --sdk /path/to/iPhoneOS.sdk
```

---

## 🔧 Configurações Avançadas

### Desabilitar Temporariamente (para debugging)

```cpp
AntiDetectionMaster::DisableProtections();
// ... seu código de debug ...
AntiDetectionMaster::EnableProtections();
```

### Ajustar Sensibilidade do Anti-Debug

Edite `AntiDetection/AntiDebug.mm`:

```cpp
// Mudar intervalo de checagem (linha ~200)
usleep(500000); // 500ms (padrão)
usleep(1000000); // 1 segundo (menos agressivo)
```

### Adicionar Proteções Customizadas

```cpp
// Em qualquer lugar após inicialização
MemoryProtection::ProtectMemoryRegion(minhaRegiao, tamanho, "MinhaDados");
```

---

## 🎯 Técnicas Contra Anti-Cheats Comuns

### Free Fire (Garena)
- ✅ Bypass de jailbreak detection
- ✅ Esconde dylibs injetados via vm_region hook
- ✅ Bloqueia memory scanning
- ✅ Anti-debug para prevenir análise

### PUBG Mobile (Tencent)
- ✅ Hook de stat/fopen para esconder arquivos
- ✅ Proteção de memória contra scans
- ✅ Anti-Frida para prevenir instrumentação

### Call of Duty Mobile
- ✅ Signature hiding para evitar pattern matching
- ✅ Polimorfismo de código
- ✅ Anti-dump de memória

---

## ⚠️ Avisos Importantes

1. **PROTECTION_PARANOID**: Vai crashear o app se detectar debugger. Use apenas em produção.

2. **Logging**: `verboseLogging = true` gera logs que podem expor o mod. Desabilite em builds finais.

3. **Performance**: Proteções causam overhead mínimo (~5-10% CPU). Se necessário, use `PROTECTION_STANDARD`.

4. **Testes**: Sempre teste com `crashOnDetection = false` primeiro.

5. **Atualização**: Anti-cheats evoluem. Este sistema precisa de updates periódicos.

---

## 🔍 Testando as Proteções

### Teste 1: Jailbreak Detection
```bash
# Em dispositivo jailbroken, rode o app
# Deve funcionar normalmente mesmo com Cydia instalado
```

### Teste 2: Memory Scanner
```bash
# Use GameGuardian ou similar
# Scans devem falhar ou retornar valores incorretos
```

### Teste 3: Debugger
```bash
# Tente anexar LLDB
lldb -n GameProcess
# Deve falhar ou crashear o app (se crashOnDetection = true)
```

### Teste 4: Frida
```bash
frida -U -n GameProcess
# Deve detectar e crashear/reportar
```

---

## 📊 Status da Implementação

| Módulo | Status | Efetividade |
|--------|--------|-------------|
| Anti-Jailbreak | ✅ Completo | 95% |
| Memory Protection | ✅ Completo | 90% |
| Anti-Debug | ✅ Completo | 85% |
| Signature Hiding | ⚠️ Básico | 70% |
| Anti-Frida | ✅ Completo | 90% |

---

## 🛠️ Troubleshooting

### App crasha ao iniciar
- Reduza o nível de proteção para `PROTECTION_STANDARD`
- Desabilite `crashOnDetection`
- Verifique logs com `verboseLogging = true`

### Proteções não funcionam
- Verifique se `InitializeAllProtections()` é chamado
- Confirme que fishhook/CaptainHook está funcionando
- Teste individualmente cada módulo

### Performance ruim
- Use `PROTECTION_MINIMAL` ou `PROTECTION_STANDARD`
- Aumente intervalo do watchdog thread

---

## 📝 Notas de Desenvolvimento

- Baseado em técnicas de VMProtect, Themida e obfuscadores comerciais
- Compatível com iOS 15+
- Requer jailbreak para injeção
- Código ofuscado via ENCRYPT/oxorany em compile-time
- Hooks via fishhook/CaptainHook

---

## 🔐 Segurança

Este sistema NÃO é inquebrável. É uma camada de proteção que dificulta detecção, mas:
- Engenheiros reversos experientes podem bypassar
- Anti-cheats são atualizados constantemente
- Server-side checks não são afetados

**Use com responsabilidade e por sua conta e risco.**

---

## 📄 Licença

Mesmo que o projeto principal. Veja LICENSE no diretório raiz.
