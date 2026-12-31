# 🔐 INJECT STORE - Sistema de Licenças v2.1

Sistema avançado de gerenciamento de licenças com proteção contra múltiplos dispositivos.

## 🚀 Novas Funcionalidades (v2.1)

### ✨ 1. Contagem de Tempo no Primeiro Uso
- **Keys não expiram até serem usadas pela primeira vez**
- Quando um dispositivo usa a key, o tempo começa a contar automaticamente
- Perfeito para revenda - as keys ficam "congeladas" até o cliente ativar

### 🛡️ 2. Proteção Contra Múltiplos Dispositivos
- Cada key só pode ser vinculada a **1 dispositivo único**
- Se detectar uma segunda tentativa de uso em dispositivo diferente:
  - A key é **automaticamente revogada**
  - Aparece o motivo: "Multiplos dispositivos detectados"
  - Impede compartilhamento e pirataria

### 📦 3. Geração em Massa de Keys
- Gere até **500 keys de uma vez**
- Arquivo `.txt` gerado automaticamente com:
  - Todas as keys (uma por linha)
  - Informações do lote
  - Data e hora de geração
  - Instruções de uso
- Ideal para revendedores e distribuidores

## 📋 Como Usar

### Painel Admin
1. Acesse: `http://localhost:3000/admin`
2. Digite a senha (padrão: `126620`)

### Criar Key Individual
1. Preencha o nome do cliente
2. Escolha a duração (dias, horas, meses, etc)
3. Clique em "GERAR NOVA LICENÇA"

### Criar Keys em Massa
1. Digite o nome do lote (ex: "Revenda VIP")
2. Defina quantas keys quer gerar (ex: 50)
3. Escolha a duração
4. Clique em "GERAR KEYS EM MASSA"
5. Baixe o arquivo .txt com todas as keys

### Status das Keys
- 🟢 **Ativa**: Key funcionando normalmente
- 🔵 **Aguardando Uso**: Key criada mas ainda não foi usada (tempo não começou)
- 🟡 **Expirada**: Tempo da key esgotou
- 🔴 **Revogada**: Key desativada (manual ou múltiplos dispositivos)

## 🔧 Endpoints da API

### Validar Key (Evergarden)
```bash
POST /v
Body: { "key": "INJECT-XXXX-XXXX", "hwid": "device123" }
```

### Validar Key (Genérico)
```bash
POST /validar-key
Body: { "key": "INJECT-XXXX-XXXX", "hwid": "device123" }
```

## 📊 Painel - Estatísticas

- **Total**: Todas as keys criadas
- **Ativas**: Keys funcionando (usadas e não expiradas)
- **Aguardando**: Keys criadas mas ainda não usadas
- **Devices**: Quantidade de dispositivos vinculados

## ⚙️ Instalação

```bash
npm install
npm start
```

## 🔒 Segurança

- Senha do admin configurável em `PASS` no código
- Keys geradas aleatoriamente
- HWID binding para prevenir compartilhamento
- Revogação automática em caso de fraude

## 📝 Notas Importantes

- O arquivo `.txt` gerado fica na raiz do projeto
- Todos os arquivos `keys_*.txt` são ignorados pelo git
- Reset HWID também reseta o primeiro uso e reativa a key
- Keys revogadas por múltiplos dispositivos mostram o motivo

---

**Desenvolvido com ❤️ para INJECT STORE**
