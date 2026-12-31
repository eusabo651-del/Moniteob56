# 🎮 Sistema de Patches via API - Guia Completo

## 📋 O que foi adicionado?

Sistema completo de gerenciamento de patches via API! Agora você pode:

✅ **Adicionar patches sem refazer IPA**  
✅ **Clientes baixam automaticamente do servidor**  
✅ **Gerenciar patches pelo painel admin**  
✅ **Atualizar patches instantaneamente**

---

## 🚀 Como Instalar

### 1. **Substituir server.js**

```bash
# Faça backup do server.js original
cp server.js server.js.backup

# Substitua pelo novo
cp server_com_patches.js server.js
```

### 2. **Criar pasta de patches**

```bash
mkdir patches
```

### 3. **Reiniciar servidor**

```bash
npm start
# ou
node server.js
```

---

## 📤 Como Adicionar Patches

### **Passo 1: Upload Manual do Arquivo**

Coloque o arquivo `.3105` na pasta `/patches/` do servidor:

```bash
# Exemplo: copiar patch para servidor
scp "Aim Body.3105" usuario@servidor:/caminho/inject-store-api/patches/aim-body-v1.3105
```

**IMPORTANTE:** 
- Remova espaços do nome: `Aim Body.3105` → `aim-body-v1.3105`
- Use um ID único para cada patch

### **Passo 2: Registrar no Painel Admin**

1. Acesse: `https://inject-store-api.onrender.com/admin/patches?senha=126620`

2. Preencha o formulário:
   - **ID do Patch:** `aim-body-v1` (mesmo nome do arquivo sem .3105)
   - **Nome:** `Aim Body` (nome que aparece no app)
   - **Categoria:** `ff_normal` (ou ff_max, texturas, holograma)
   - **Versão:** `1.0`
   - **Descrição:** `Melhora precisão do aim no corpo`

3. Clique em **ADICIONAR PATCH**

4. **Pronto!** O patch já está disponível na API! 🎉

---

## 🔗 Endpoints da API

### 1️⃣ **Listar Patches**

```
GET https://inject-store-api.onrender.com/patches/list
```

**Resposta:**
```json
{
  "version": "1.0",
  "patches": [
    {
      "id": "aim-body-v1",
      "name": "Aim Body",
      "category": "ff_normal",
      "version": "1.0",
      "size": 245680,
      "downloadURL": "https://inject-store-api.onrender.com/patches/download/aim-body-v1",
      "description": "Melhora precisão do aim",
      "icon": null,
      "createdAt": "2024-12-26T10:00:00Z",
      "updatedAt": "2024-12-26T10:00:00Z"
    }
  ]
}
```

### 2️⃣ **Download de Patch**

```
GET https://inject-store-api.onrender.com/patches/download/{id}
```

**Exemplo:**
```
GET https://inject-store-api.onrender.com/patches/download/aim-body-v1
```

Retorna o arquivo `.3105` para download.

---

## 🎯 Workflow Completo

### **Para Você (Admin):**

1. ✅ Recebe novo patch `.3105`
2. ✅ Faz upload na pasta `/patches/` do servidor
3. ✅ Registra no painel admin
4. ✅ **PRONTO!** Patch disponível instantaneamente

### **Para Seus Clientes:**

1. ✅ Abrem o app
2. ✅ App busca lista de patches da API
3. ✅ Veem novos patches disponíveis
4. ✅ Clicam em "Baixar"
5. ✅ App baixa e instala automaticamente
6. ✅ Ativam o patch

**SEM PRECISAR ATUALIZAR A IPA!** 🔥

---

## 📂 Estrutura de Arquivos

```
inject-store-api/
├── server.js (NOVO - com suporte a patches)
├── keys.json (suas licenças)
├── patches.json (NOVO - metadata dos patches)
├── patches/ (NOVO - pasta com arquivos .3105)
│   ├── aim-body-v1.3105
│   ├── aim-drag-v56.3105
│   ├── balas-magicas-v1.3105
│   ├── textura-1.3105
│   └── textura-2.3105
└── package.json
```

---

## 🛠️ Como Atualizar um Patch

### Opção 1: Substituir arquivo + atualizar versão

```bash
# 1. Substitui arquivo no servidor
cp "Aim Body v2.3105" /patches/aim-body-v1.3105

# 2. No painel admin, edita e muda versão para 2.0
```

### Opção 2: Criar novo ID

```bash
# 1. Upload com novo ID
cp "Aim Body v2.3105" /patches/aim-body-v2.3105

# 2. Registra no painel como novo patch
```

---

## 🔐 Segurança (Opcional)

Adicionar validação de key no download:

```javascript
app.get('/patches/download/:id', (req, res) => {
  const key = req.headers['x-license-key'];
  
  // Valida key
  const dados = ler();
  const userKey = dados.find(k => k.key === key && k.ativa);
  
  if (!userKey) {
    return res.status(403).json({ error: 'Key inválida ou expirada' });
  }
  
  // Continua com download...
});
```

---

## 📊 Painel Admin - Novas Funcionalidades

Acesse: `https://inject-store-api.onrender.com/admin/patches?senha=126620`

**Funções:**

✅ **Ver todos os patches cadastrados**  
✅ **Adicionar novos patches**  
✅ **Remover patches**  
✅ **Baixar patches do servidor**  
✅ **Ver tamanho e versão de cada patch**

---

## 🧪 Testar Endpoints

### Listar patches:
```bash
curl https://inject-store-api.onrender.com/patches/list
```

### Baixar patch:
```bash
curl -O https://inject-store-api.onrender.com/patches/download/aim-body-v1
```

---

## ⚠️ IMPORTANTE

### **Nomenclatura de Arquivos:**

❌ **ERRADO:**
- `Aim Body.3105` (tem espaço)
- `HS ALTO - ANTENA.3105` (tem espaço e hífen)

✅ **CORRETO:**
- `aim-body-v1.3105`
- `hs-alto-antena-v1.3105`

**Por quê?**  
URLs não suportam espaços. Use `-` ou `_` no lugar.

### **Categorias Válidas:**

- `ff_normal` - Free Fire Normal
- `ff_max` - Free Fire MAX
- `texturas` - Texturas customizadas
- `holograma` - Hologramas

---

## 🎉 Pronto!

Agora você tem um sistema completo de patches via API!

**Vantagens:**

✅ Adicionar patches sem refazer IPA  
✅ Atualizar patches instantaneamente  
✅ Controlar versões pelo servidor  
✅ Clientes recebem updates automáticos  
✅ Gerenciar tudo pelo painel admin  

**Seus clientes vão amar!** 🚀
