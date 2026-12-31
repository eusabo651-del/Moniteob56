# ✅ CORREÇÃO DO ERRO "Cannot find module 'dotenv'"

## ⚠️ PROBLEMA
O package-lock.json não tem o dotenv instalado, causando erro 502.

## 🔧 SOLUÇÃO RÁPIDA

### **Opção 1: Forçar reinstalação no Campo Cloud**

1. Vá para o painel do Campo Cloud
2. Clique em **"Configurações"** ou **"Settings"**
3. Adicione variável de ambiente:
   - Nome: `CAMPOS_ALWAYS_INSTALL`
   - Valor: `1`
4. Clique em **"Reiniciar aplicação"**

### **Opção 2: Deletar package-lock.json do GitHub**

1. Vá para seu repositório no GitHub
2. Delete o arquivo `package-lock.json`
3. No Campo Cloud, clique em **"Reiniciar"** ou **"Religar"**
4. Ele vai criar um novo package-lock.json correto

### **Opção 3: Atualizar manualmente no GitHub**

1. Abra o `package-lock.json` no GitHub
2. Clique em "Edit"
3. Substitua TODO o conteúdo pelo arquivo corrigido que está nesta pasta
4. Commit as alterações
5. No Campo Cloud, clique em "Reiniciar"

---

## 📝 ALTERNATIVA: Usar arquivo corrigido

Os arquivos `package.json` e `package-lock.json` nesta pasta já estão corrigidos.

Faça upload deles para o GitHub para substituir os antigos.

---

## ✅ TESTE

Após a correção, acesse:
```
https://inject-store-api.campocloud.app/health
```

Deve retornar JSON com status "ok"!
