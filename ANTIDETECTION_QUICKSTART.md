# 🛡️ Anti-Detecção - Guia Rápido

## ⚡ Início Rápido (5 minutos)

### 1. Build com Proteções

```bash
# Limpa build anterior
make clean

# Compila com proteções
make package

# Ou usando Python
python3 tools/build.py --sdk /path/to/iPhoneOS.sdk
```

### 2. Teste as Proteções

```bash
python3 tools/test_antidetection.py out/FFPanel5656.dylib
```

### 3. Injete e Use

O sistema anti-detecção é **inicializado automaticamente** quando o dylib é carregado.

**Não precisa fazer nada extra!**

---

## 🎚️ Ajuste o Nível de Proteção

Edite `AntiDetection/Config.h`:

```cpp
// 0 = Mínimo, 1 = Padrão, 2 = Agressivo (Recomendado), 3 = Paranóico
#define ANTIDETECT_PROTECTION_LEVEL 2
```

Recompile:
```bash
make clean && make package
```

---

## 🔧 Configurações Importantes

### Para Uso Normal
```cpp
#define ANTIDETECT_PROTECTION_LEVEL 2        // Agressivo
#define ANTIDETECT_CRASH_ON_DETECTION false  // Não crashar
#define ANTIDETECT_VERBOSE_LOGGING false     // Sem logs
```

### Para Debug
```cpp
#define ANTIDETECT_PROTECTION_LEVEL 1        // Padrão
#define ANTIDETECT_CRASH_ON_DETECTION false  // Não crashar
#define ANTIDETECT_VERBOSE_LOGGING true      // Com logs
```

### Para Produção (Máxima Segurança)
```cpp
#define ANTIDETECT_PROTECTION_LEVEL 3        // Paranóico
#define ANTIDETECT_CRASH_ON_DETECTION true   // Crashar se detectar
#define ANTIDETECT_VERBOSE_LOGGING false     // Sem logs
```

---

## 🧪 Teste se Funciona

### Teste 1: Jailbreak Detection
```bash
# No dispositivo, rode:
ls /Applications/Cydia.app
# Deve retornar: "No such file or directory"
# Mesmo se Cydia estiver instalado!
```

### Teste 2: Memory Scanner
```bash
# Abra GameGuardian
# Tente scanear memória do jogo
# Deve falhar ou retornar resultados incorretos
```

### Teste 3: Debugger
```bash
# Tente anexar LLDB
lldb -n GameProcess
# Deve falhar com "Operation not permitted"
```

### Teste 4: Frida
```bash
frida -U -n GameProcess
# Deve detectar e possivelmente crashear o app
```

---

## 📊 O Que Cada Nível Faz

| Nível | Jailbreak | Memória | Debug | Assinatura | Crash |
|-------|-----------|---------|-------|------------|-------|
| 0 - Mínimo | ✅ | ❌ | ❌ | ❌ | ❌ |
| 1 - Padrão | ✅ | ✅ | ✅ | ❌ | ❌ |
| 2 - Agressivo | ✅ | ✅ | ✅ | ✅ | ❌ |
| 3 - Paranóico | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 🚨 Troubleshooting

### App crasha ao abrir
**Solução:** Reduza o nível de proteção
```cpp
#define ANTIDETECT_PROTECTION_LEVEL 1
```

### Proteções não funcionam
**Solução:** Verifique se foi compilado corretamente
```bash
nm out/FFPanel5656.dylib | grep AntiDetection
# Deve mostrar símbolos
```

### Performance ruim
**Solução:** Use nível mínimo ou padrão
```cpp
#define ANTIDETECT_PROTECTION_LEVEL 1
```

### Detectado mesmo assim
1. **Atualize offsets** no código principal
2. **Verifique logs** do anti-cheat (se disponível)
3. **Teste builds diferentes** com configurações variadas
4. **Considere:** anti-cheats evoluem, proteções precisam atualização

---

## 💡 Dicas Avançadas

### Desabilitar Módulo Específico

Edite `AntiDetection/Config.h`:

```cpp
#define ANTIDETECT_DISABLE_ANTIDEBUG  // Desabilita anti-debug
```

### Callback Customizado

Em `load/load.mm`, adicione:

```cpp
AntiDetectionMaster::SetThreatCallback([](const char* threat) {
    // Sua ação aqui
    NSLog(@"Detectado: %s", threat);
});
```

### Adicionar Path Bloqueado

Em `AntiDetection/Config.h`:

```cpp
#define ANTIDETECT_BLOCKED_PATHS \
    "Cydia", \
    "Sileo", \
    "MeuPathCustomizado"  // Adicione aqui
```

---

## 📱 Compatibilidade

| iOS Version | Status | Notas |
|-------------|--------|-------|
| iOS 15 | ✅ Testado | Totalmente funcional |
| iOS 16 | ✅ Testado | Totalmente funcional |
| iOS 17 | ⚠️ Parcial | Alguns hooks podem falhar |
| iOS 18 | ❓ Não testado | Use por sua conta e risco |

---

## ⚠️ AVISOS LEGAIS

1. Este sistema é para **fins educacionais**
2. Uso em jogos online pode violar ToS
3. Nenhuma garantia de não-detecção
4. Use por **sua conta e risco**
5. Desenvolvedores não são responsáveis por bans

---

## 📚 Documentação Completa

Veja `AntiDetection/README.md` para:
- Detalhes técnicos de cada módulo
- Exemplos de código avançado
- Explicação das técnicas usadas
- Troubleshooting detalhado

---

## 🤝 Contribuindo

Encontrou um bypass? Implementou nova técnica?

1. Teste thoroughly
2. Documente as mudanças
3. Submeta PR com descrição clara

---

## 🔄 Atualizações

**Versão atual:** 1.0.0

**Próximas features planejadas:**
- [ ] Anti-emulator detection
- [ ] Server-side communication encryption
- [ ] Advanced control flow obfuscation
- [ ] Hardware ID spoofing
- [ ] Network traffic obfuscation

---

## 📞 Suporte

Para questões sobre anti-detecção:
1. Leia a documentação completa
2. Verifique issues existentes
3. Teste com diferentes configurações
4. Reporte bugs com logs detalhados

---

**Boa sorte e use com responsabilidade! 🛡️**
