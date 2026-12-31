#!/usr/bin/env python3
"""
Script para upload de assets .3105 para o backend Render
"""

import os
import sys
import requests
from pathlib import Path

# CONFIGURAÇÃO
BACKEND_URL = "https://your-app.onrender.com"  # ALTERE PARA SUA URL DO RENDER
ADMIN_SECRET = "your-admin-secret-here"  # ALTERE PARA SEU ADMIN_SECRET

# Diretório com os arquivos .3105
ASSETS_DIR = Path(__file__).parent.parent / "project_updated" / "ThreeOneOSFive" / "Patches"

def upload_assets():
    """Faz upload de todos os arquivos .3105 para o servidor"""
    
    if not ASSETS_DIR.exists():
        print(f"❌ Erro: Diretório não encontrado: {ASSETS_DIR}")
        return False
    
    # Lista todos os arquivos .3105
    asset_files = list(ASSETS_DIR.glob("*.3105"))
    
    if not asset_files:
        print(f"❌ Nenhum arquivo .3105 encontrado em {ASSETS_DIR}")
        return False
    
    print(f"\n📦 Encontrados {len(asset_files)} assets:")
    for f in asset_files:
        size_kb = f.stat().st_size / 1024
        print(f"   - {f.name} ({size_kb:.1f} KB)")
    
    print(f"\n🚀 Enviando para: {BACKEND_URL}/api/v1/admin/upload-assets")
    print(f"🔑 Admin Secret: {ADMIN_SECRET[:10]}...")
    
    # Prepara arquivos para upload
    files = []
    for asset_file in asset_files:
        files.append(('files', (asset_file.name, open(asset_file, 'rb'), 'application/octet-stream')))
    
    # Envia request
    try:
        response = requests.post(
            f"{BACKEND_URL}/api/v1/admin/upload-assets",
            headers={"x-admin-secret": ADMIN_SECRET},
            files=files,
            timeout=120
        )
        
        # Fecha todos os arquivos
        for _, (_, file_obj, _) in files:
            file_obj.close()
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                print(f"\n✅ Upload concluído com sucesso!")
                print(f"📊 {data['uploaded_count']} arquivos enviados:")
                for filename in data.get("files", []):
                    print(f"   ✓ {filename}")
                return True
            else:
                print(f"\n❌ Erro no upload: {data.get('error', 'Unknown error')}")
                return False
        else:
            print(f"\n❌ Erro HTTP {response.status_code}: {response.text}")
            return False
            
    except requests.exceptions.Timeout:
        print(f"\n⏱️ Timeout: O servidor demorou muito para responder")
        print(f"💡 Dica: Se este é o cold start do Render (Free tier), tente novamente em 30s")
        return False
    except Exception as e:
        print(f"\n❌ Erro: {e}")
        return False

def verify_upload():
    """Verifica quais assets estão no servidor"""
    
    print(f"\n🔍 Verificando assets no servidor...")
    
    try:
        response = requests.get(
            f"{BACKEND_URL}/api/v1/admin/list-assets",
            headers={"x-admin-secret": ADMIN_SECRET},
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                count = data.get("count", 0)
                print(f"\n📊 {count} assets no servidor:")
                for asset in data.get("assets", []):
                    size_kb = asset["size"] / 1024
                    print(f"   - {asset['filename']} ({size_kb:.1f} KB)")
                return True
            else:
                print(f"\n❌ Erro: {data.get('error', 'Unknown error')}")
                return False
        else:
            print(f"\n❌ Erro HTTP {response.status_code}: {response.text}")
            return False
            
    except Exception as e:
        print(f"\n❌ Erro: {e}")
        return False

def main():
    print("╔═══════════════════════════════════════════════╗")
    print("║   INJECT BYPASS - Asset Uploader             ║")
    print("╚═══════════════════════════════════════════════╝")
    
    if len(sys.argv) > 1 and sys.argv[1] == "verify":
        verify_upload()
        return
    
    # Validação de configuração
    if "your-app.onrender.com" in BACKEND_URL:
        print("\n⚠️  ATENÇÃO: Você precisa configurar BACKEND_URL no script!")
        print("   Edite upload_assets.py e altere a URL para sua URL do Render")
        return
    
    if "your-admin-secret-here" in ADMIN_SECRET:
        print("\n⚠️  ATENÇÃO: Você precisa configurar ADMIN_SECRET no script!")
        print("   Edite upload_assets.py e altere para o secret do seu servidor")
        return
    
    # Upload
    if upload_assets():
        print("\n✅ Processo concluído!")
        print("\n💡 Para verificar o que está no servidor, execute:")
        print(f"   python {Path(__file__).name} verify")
    else:
        print("\n❌ Upload falhou!")
        sys.exit(1)

if __name__ == "__main__":
    main()
