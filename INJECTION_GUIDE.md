# 📱 Guia Completo de Injeção do FF Panel 5656

## 🎯 **3 MÉTODOS DE INJEÇÃO**

---

## 🚀 **MÉTODO 1: Script Automático (Recomendado)**

### **No Mac/Linux:**
```bash
cd Moniteob56
chmod +x tools/inject_ipa.sh
./tools/inject_ipa.sh /caminho/para/FreeFire_OB56.ipa
```

### **No Windows (WSL):**
```powershell
wsl
cd /mnt/c/Users/Administrator/Downloads/Moniteob56
bash tools/inject_ipa.sh /path/to/FreeFire_OB56.ipa
```

### **Resultado:**
✅ IPA modificado em: `./output/FreeFire_Modded.ipa`

---

## 🛠️ **MÉTODO 2: Manual (Passo a Passo)**

### **Ferramentas Necessárias:**
```bash
# Mac
brew install insert_dylib
brew install ldid

# Linux
apt-get install insert-dylib ldid

# Windows
# Use WSL ou baixe binários manualmente
```

---

### **Passo 1: Compile o Dylib**
```bash
cd Moniteob56
make clean
make package
```
✅ Output: `out/FFPanel5656.dylib`

---

### **Passo 2: Extraia o IPA**
```bash
mkdir temp_ipa
unzip FreeFire_OB56.ipa -d temp_ipa
```

---

### **Passo 3: Localize o App**
```bash
cd temp_ipa/Payload
ls -la
# Resultado: FreeFire.app (ou similar)
```

---

### **Passo 4: Copie o Dylib**
```bash
cp ../../out/FFPanel5656.dylib FreeFire.app/Frameworks/
```

---

### **Passo 5: Injete no Executável**

**Opção A: insert_dylib**
```bash
insert_dylib --all-yes --inplace \
  "@executable_path/Frameworks/FFPanel5656.dylib" \
  FreeFire.app/FreeFire
```

**Opção B: optool**
```bash
optool install -c load \
  -p "@executable_path/Frameworks/FFPanel5656.dylib" \
  -t FreeFire.app/FreeFire

chmod +x FreeFire.app/FreeFire
```

**Opção C: install_name_tool (manual)**
```bash
install_name_tool -add_rpath "@executable_path/Frameworks" \
  FreeFire.app/FreeFire
```

---

### **Passo 6: Remova Assinatura Antiga**
```bash
rm -rf FreeFire.app/_CodeSignature
rm -rf FreeFire.app/Frameworks/*/_CodeSignature
```

---

### **Passo 7: Reempacote o IPA**
```bash
cd ..
zip -r FreeFire_Modded.ipa Payload
mv FreeFire_Modded.ipa ../
```

---

### **Passo 8: Assine o IPA**

**Opção A: zsign (Recomendado)**
```bash
zsign -k certificate.p12 -p password \
      -m provisioning.mobileprovision \
      -o FreeFire_Signed.ipa \
      FreeFire_Modded.ipa
```

**Opção B: ldid (Jailbreak)**
```bash
# Descompacte novamente
unzip FreeFire_Modded.ipa -d signed_temp
cd signed_temp/Payload/FreeFire.app

# Assine todos os binários
ldid -S FreeFire
ldid -S Frameworks/*.dylib
ldid -S Frameworks/*.framework/*

# Reempacote
cd ../..
zip -r ../../FreeFire_Signed.ipa Payload
```

**Opção C: iOS App Signer (GUI Mac)**
1. Abra iOS App Signer
2. Arraste `FreeFire_Modded.ipa`
3. Selecione seu certificado
4. Selecione provisioning profile
5. Clique em "Start"

---

### **Passo 9: Instale no Dispositivo**

**Opção A: Sideloadly (Recomendado)**
1. Abra Sideloadly
2. Conecte o iPhone
3. Arraste o IPA assinado
4. Digite Apple ID
5. Clique em "Start"

**Opção B: AltStore**
1. Instale AltStore no PC/Mac
2. Conecte o iPhone
3. Abra AltStore no iPhone
4. "My Apps" → "+" → Selecione IPA
5. Aguarde instalação

**Opção C: Cydia Impactor**
```bash
# Arraste o IPA para o Impactor
# Digite Apple ID
# Digite senha específica do app
```

**Opção D: ideviceinstaller (CLI)**
```bash
ideviceinstaller -i FreeFire_Signed.ipa
```

---

## 🔧 **MÉTODO 3: Via Theos (Avançado)**

### **1. Configure o Theos**
```bash
export THEOS=/opt/theos
export THEOS_DEVICE_IP=192.168.1.100  # IP do seu iPhone
export THEOS_DEVICE_PORT=22
```

### **2. Compile e Instale Direto**
```bash
make clean
make package
make install
```

Isso instala direto no dispositivo via SSH (requer jailbreak).

---

## 📝 **NOTAS IMPORTANTES**

### ⚠️ **UUID do UnityFramework**
O hack **APENAS funciona** com o UUID correto:
```
58BED749-D178-303A-A66E-5B9B513B92BC
```

Verifique com:
```bash
otool -l FreeFire.app/Frameworks/UnityFramework.framework/UnityFramework | grep uuid
```

---

### 🔐 **Assinatura de Código**

**Free Developer Account:**
- ✅ Funciona
- ⚠️ Expira em 7 dias
- ⚠️ Máximo 3 apps

**Apple Developer Account ($99/ano):**
- ✅ Válido por 1 ano
- ✅ Sem limite de apps
- ✅ TestFlight disponível

**Jailbreak:**
- ✅ Sem expiração
- ✅ Assine com `ldid -S`
- ✅ Instale via Filza

---

## 🚨 **TROUBLESHOOTING**

### **Problema: "Failed to verify code signature"**
**Solução:**
```bash
# Remova TODAS as assinaturas
find FreeFire.app -name "_CodeSignature" -exec rm -rf {} +

# Re-assine
codesign --force --deep --sign - FreeFire.app
```

---

### **Problema: "Untrusted Developer"**
**Solução:**
1. Ajustes → Geral → VPN e Gerenciamento de Dispositivos
2. Confie no seu Apple ID
3. Abra o app novamente

---

### **Problema: App crasha ao abrir**
**Verificar:**
1. UUID do UnityFramework correto?
2. Dylib foi copiado para Frameworks/?
3. Load command foi injetado? (`otool -L FreeFire`)
4. Arquitetura correta? (arm64)

**Verificar load commands:**
```bash
otool -L FreeFire.app/FreeFire | grep FFPanel
# Deve aparecer: @executable_path/Frameworks/FFPanel5656.dylib
```

---

### **Problema: insert_dylib não encontrado**
**Mac:**
```bash
brew tap xerub/insert_dylib
brew install insert_dylib
```

**Linux:**
```bash
git clone https://github.com/Tyilo/insert_dylib
cd insert_dylib
make
sudo cp insert_dylib /usr/local/bin/
```

**Windows:**
Use WSL ou baixe binário pré-compilado.

---

## 📊 **VERIFICAÇÃO FINAL**

Antes de instalar, verifique:

```bash
# 1. Dylib existe na pasta Frameworks
ls -la FreeFire.app/Frameworks/FFPanel5656.dylib

# 2. Load command foi injetado
otool -L FreeFire.app/FreeFire | grep FFPanel

# 3. UUID correto
otool -l FreeFire.app/Frameworks/UnityFramework.framework/UnityFramework | grep uuid

# 4. Arquitetura arm64
file FreeFire.app/FreeFire
# Deve mostrar: Mach-O 64-bit executable arm64

# 5. Sem assinatura antiga
ls FreeFire.app/_CodeSignature
# Deve dar erro: No such file or directory
```

---

## 🎮 **TESTANDO**

Após instalação:

1. ✅ Abra o Free Fire
2. ✅ Entre em uma partida
3. ✅ Faça **3 toques com 3 dedos** (menu abre)
4. ✅ Ative ESP ou Aimbot
5. ✅ Teste funcionalidades

**Menu não abre?**
- Verifique se dylib foi carregado: `ps aux | grep FreeFire`
- Veja logs: Console app → Dispositivo → FreeFire

---

## 📱 **INSTALAÇÃO PERMANENTE (Jailbreak)**

Se tem jailbreak, instale permanentemente:

```bash
# 1. SSH no dispositivo
ssh root@<ip_do_iphone>

# 2. Copie dylib
scp out/FFPanel5656.dylib root@<ip>:/Library/MobileSubstrate/DynamicLibraries/

# 3. Crie plist
cat > /Library/MobileSubstrate/DynamicLibraries/FFPanel5656.plist << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Filter</key>
    <dict>
        <key>Bundles</key>
        <array>
            <string>com.dts.freefireth</string>
            <string>com.dts.freefiremax</string>
        </array>
    </dict>
</dict>
</plist>
EOF

# 4. Respring
killall -9 SpringBoard
```

Pronto! Agora carrega automaticamente sempre que abrir o Free Fire!

---

## ✅ **CHECKLIST FINAL**

Antes de usar:

- [ ] Dylib compilado (`out/FFPanel5656.dylib` existe)
- [ ] UUID do UnityFramework verificado
- [ ] Dylib copiado para `Frameworks/`
- [ ] Load command injetado no executável
- [ ] Assinatura antiga removida
- [ ] IPA reempacotado
- [ ] IPA assinado com certificado válido
- [ ] App instalado no dispositivo
- [ ] App abre sem crashear
- [ ] Menu abre com 3 toques de 3 dedos
- [ ] Sistema anti-detecção ativo (veja console)

---

## 🆘 **SUPORTE**

**Problemas?**
1. Verifique logs do sistema: Console.app (Mac) ou `idevicesyslog` (CLI)
2. Verifique UUID do UnityFramework
3. Recompile com `make clean && make package`
4. Teste em outro dispositivo/versão iOS

**Logs úteis:**
```bash
# Ver logs em tempo real
idevicesyslog | grep FreeFire
idevicesyslog | grep FFPanel
idevicesyslog | grep AntiDetection
```

---

**Boa sorte! 🚀 Use com responsabilidade! ⚠️**
