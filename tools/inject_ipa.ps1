# ════════════════════════════════════════════════════════════════
#  Script de Injeção Automática - FF Panel 5656 (Windows)
#  Injeta FFPanel5656.dylib no IPA do Free Fire OB56
# ════════════════════════════════════════════════════════════════

param(
    [Parameter(Mandatory=$true)]
    [string]$IpaPath
)

$ErrorActionPreference = "Stop"

Write-Host "╔════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   FF Panel 5656 - IPA Injection Tool      ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$DylibPath = ".\out\FFPanel5656.dylib"
$TempDir = ".\temp_ipa"
$OutputDir = ".\output"

# Verifica arquivos
if (-not (Test-Path $IpaPath)) {
    Write-Host "❌ IPA não encontrado: $IpaPath" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $DylibPath)) {
    Write-Host "❌ Dylib não encontrado: $DylibPath" -ForegroundColor Red
    Write-Host "⚠️  Compile primeiro: make package" -ForegroundColor Yellow
    exit 1
}

# Limpa temporários
Write-Host "[1/8] Limpando arquivos temporários..." -ForegroundColor Blue
if (Test-Path $TempDir) { Remove-Item -Recurse -Force $TempDir }
if (Test-Path $OutputDir) { Remove-Item -Recurse -Force $OutputDir }
New-Item -ItemType Directory -Force -Path $TempDir | Out-Null
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

# Extrai IPA
Write-Host "[2/8] Extraindo IPA..." -ForegroundColor Blue
Expand-Archive -Path $IpaPath -DestinationPath $TempDir -Force

# Encontra App
Write-Host "[3/8] Localizando executável..." -ForegroundColor Blue
$AppPath = Get-ChildItem -Path "$TempDir\Payload" -Filter "*.app" -Directory | Select-Object -First 1

if (-not $AppPath) {
    Write-Host "❌ App não encontrado no IPA" -ForegroundColor Red
    exit 1
}

$AppName = $AppPath.BaseName
$Executable = Join-Path $AppPath.FullName $AppName

if (-not (Test-Path $Executable)) {
    Write-Host "❌ Executável não encontrado: $Executable" -ForegroundColor Red
    exit 1
}

Write-Host "✓ App encontrado: $AppName" -ForegroundColor Green

# Copia dylib
Write-Host "[4/8] Copiando dylib..." -ForegroundColor Blue
$FrameworksDir = Join-Path $AppPath.FullName "Frameworks"
if (-not (Test-Path $FrameworksDir)) {
    New-Item -ItemType Directory -Force -Path $FrameworksDir | Out-Null
}
Copy-Item $DylibPath -Destination $FrameworksDir -Force
Write-Host "✓ Dylib copiado" -ForegroundColor Green

# Verifica insert_dylib
Write-Host "[5/8] Verificando ferramentas..." -ForegroundColor Blue
$InsertDylib = Get-Command insert_dylib -ErrorAction SilentlyContinue

if (-not $InsertDylib) {
    Write-Host "❌ insert_dylib não encontrado!" -ForegroundColor Red
    Write-Host "" -ForegroundColor Yellow
    Write-Host "COMO INSTALAR:" -ForegroundColor Yellow
    Write-Host "1. Instale WSL (Windows Subsystem for Linux)" -ForegroundColor Yellow
    Write-Host "2. No WSL, instale: brew install insert_dylib" -ForegroundColor Yellow
    Write-Host "" -ForegroundColor Yellow
    Write-Host "OU use o método manual descrito no README.md" -ForegroundColor Yellow
    exit 1
}

# Injeta
Write-Host "[6/8] Injetando dylib..." -ForegroundColor Blue
& insert_dylib --all-yes --inplace "@executable_path/Frameworks/FFPanel5656.dylib" $Executable

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Falha na injeção" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Injeção completa" -ForegroundColor Green

# Remove assinatura
Write-Host "[7/8] Removendo assinatura..." -ForegroundColor Blue
$CodeSignDir = Join-Path $AppPath.FullName "_CodeSignature"
if (Test-Path $CodeSignDir) {
    Remove-Item -Recurse -Force $CodeSignDir
}
Write-Host "✓ Assinatura removida" -ForegroundColor Green

# Reempacota
Write-Host "[8/8] Reempacotando IPA..." -ForegroundColor Blue
$OutputIpa = Join-Path $OutputDir "${AppName}_Modded.ipa"
Compress-Archive -Path "$TempDir\Payload" -DestinationPath $OutputIpa -Force
Write-Host "✓ IPA reempacotado" -ForegroundColor Green

# Limpa
Remove-Item -Recurse -Force $TempDir

# Resultado
Write-Host ""
Write-Host "╔════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║          ✅ INJEÇÃO COMPLETA!              ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "📦 IPA Modificado: " -ForegroundColor Yellow -NoNewline
Write-Host $OutputIpa -ForegroundColor White
Write-Host ""
Write-Host "📝 PRÓXIMOS PASSOS:" -ForegroundColor Blue
Write-Host "   1. Assine com Sideloadly ou AltStore"
Write-Host "   2. Instale no dispositivo jailbroken"
Write-Host ""
Write-Host "✨ Aproveite o FF Panel 5656!" -ForegroundColor Green
