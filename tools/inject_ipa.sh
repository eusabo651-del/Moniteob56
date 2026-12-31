#!/bin/bash
# ════════════════════════════════════════════════════════════════
#  Script de Injeção Automática - FF Panel 5656
#  Injeta FFPanel5656.dylib no IPA do Free Fire OB56
# ════════════════════════════════════════════════════════════════

set -e

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   FF Panel 5656 - IPA Injection Tool      ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════╝${NC}"
echo ""

# Verifica argumentos
if [ "$#" -ne 1 ]; then
    echo -e "${RED}❌ Uso: $0 <caminho_para_freefire.ipa>${NC}"
    exit 1
fi

IPA_PATH="$1"
DYLIB_PATH="./out/FFPanel5656.dylib"
TEMP_DIR="./temp_ipa"
OUTPUT_DIR="./output"

# Verifica se arquivos existem
if [ ! -f "$IPA_PATH" ]; then
    echo -e "${RED}❌ IPA não encontrado: $IPA_PATH${NC}"
    exit 1
fi

if [ ! -f "$DYLIB_PATH" ]; then
    echo -e "${RED}❌ Dylib não encontrado: $DYLIB_PATH${NC}"
    echo -e "${YELLOW}⚠️  Compile primeiro: make package${NC}"
    exit 1
fi

# Limpa diretórios temporários
echo -e "${BLUE}[1/8]${NC} Limpando arquivos temporários..."
rm -rf "$TEMP_DIR" "$OUTPUT_DIR"
mkdir -p "$TEMP_DIR" "$OUTPUT_DIR"

# Extrai IPA
echo -e "${BLUE}[2/8]${NC} Extraindo IPA..."
unzip -q "$IPA_PATH" -d "$TEMP_DIR"

# Encontra o executável principal
echo -e "${BLUE}[3/8]${NC} Localizando executável..."
APP_PATH=$(find "$TEMP_DIR/Payload" -name "*.app" -maxdepth 1 | head -n 1)

if [ -z "$APP_PATH" ]; then
    echo -e "${RED}❌ App não encontrado no IPA${NC}"
    exit 1
fi

APP_NAME=$(basename "$APP_PATH" .app)
EXECUTABLE="$APP_PATH/$APP_NAME"

if [ ! -f "$EXECUTABLE" ]; then
    echo -e "${RED}❌ Executável não encontrado: $EXECUTABLE${NC}"
    exit 1
fi

echo -e "${GREEN}✓ App encontrado: $APP_NAME${NC}"

# Verifica UUID do UnityFramework
echo -e "${BLUE}[4/8]${NC} Verificando UUID do UnityFramework..."
FRAMEWORK_PATH="$APP_PATH/Frameworks/UnityFramework.framework/UnityFramework"

if [ ! -f "$FRAMEWORK_PATH" ]; then
    echo -e "${YELLOW}⚠️  UnityFramework não encontrado em Frameworks${NC}"
else
    UUID=$(otool -l "$FRAMEWORK_PATH" | grep uuid | awk '{print $2}')
    echo -e "${GREEN}✓ UUID: $UUID${NC}"
    
    EXPECTED_UUID="58BED749-D178-303A-A66E-5B9B513B92BC"
    if [ "$UUID" != "$EXPECTED_UUID" ]; then
        echo -e "${RED}⚠️  UUID DIFERENTE! Esperado: $EXPECTED_UUID${NC}"
        echo -e "${YELLOW}   O hack pode não funcionar corretamente!${NC}"
        read -p "   Continuar mesmo assim? (s/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Ss]$ ]]; then
            exit 1
        fi
    fi
fi

# Copia dylib para o app
echo -e "${BLUE}[5/8]${NC} Copiando dylib..."
mkdir -p "$APP_PATH/Frameworks"
cp "$DYLIB_PATH" "$APP_PATH/Frameworks/"
echo -e "${GREEN}✓ Dylib copiado para: $APP_PATH/Frameworks/${NC}"

# Injeta dylib no executável
echo -e "${BLUE}[6/8]${NC} Injetando dylib no executável..."

if command -v insert_dylib &> /dev/null; then
    insert_dylib --all-yes --inplace \
        "@executable_path/Frameworks/FFPanel5656.dylib" \
        "$EXECUTABLE"
    echo -e "${GREEN}✓ Injeção completa (insert_dylib)${NC}"
elif command -v optool &> /dev/null; then
    optool install -c load -p "@executable_path/Frameworks/FFPanel5656.dylib" \
        -t "$EXECUTABLE"
    chmod +x "$EXECUTABLE"
    echo -e "${GREEN}✓ Injeção completa (optool)${NC}"
else
    echo -e "${RED}❌ Nenhuma ferramenta de injeção encontrada!${NC}"
    echo -e "${YELLOW}   Instale: brew install insert_dylib${NC}"
    echo -e "${YELLOW}   Ou: brew install optool${NC}"
    exit 1
fi

# Remove assinatura antiga
echo -e "${BLUE}[7/8]${NC} Removendo assinatura antiga..."
rm -rf "$APP_PATH/_CodeSignature"
find "$APP_PATH/Frameworks" -name "_CodeSignature" -exec rm -rf {} + 2>/dev/null || true
echo -e "${GREEN}✓ Assinatura removida${NC}"

# Reempacota IPA
echo -e "${BLUE}[8/8]${NC} Reempacotando IPA..."
OUTPUT_IPA="$OUTPUT_DIR/${APP_NAME}_Modded.ipa"

cd "$TEMP_DIR"
zip -qr "../$OUTPUT_IPA" Payload
cd ..

echo -e "${GREEN}✓ IPA reempacotado${NC}"

# Limpa temporários
rm -rf "$TEMP_DIR"

# Resultado
echo ""
echo -e "${GREEN}╔════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║          ✅ INJEÇÃO COMPLETA!              ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}📦 IPA Modificado: ${NC}$OUTPUT_IPA"
echo ""
echo -e "${BLUE}📝 PRÓXIMOS PASSOS:${NC}"
echo -e "   1. Assine o IPA com seu certificado:"
echo -e "      ${YELLOW}zsign -k <seu_certificado.p12> -m <provisioning.mobileprovision> -o signed.ipa $OUTPUT_IPA${NC}"
echo ""
echo -e "   2. Instale no dispositivo:"
echo -e "      ${YELLOW}ideviceinstaller -i signed.ipa${NC}"
echo -e "      ${YELLOW}ou use Sideloadly/AltStore${NC}"
echo ""
echo -e "${GREEN}✨ Aproveite o FF Panel 5656!${NC}"
