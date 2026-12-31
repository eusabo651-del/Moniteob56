// Carrega variáveis do arquivo .env
require('dotenv').config();

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const app = express();

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const DB = './keys.json';
const PATCHES_DB = './patches.json';
const PATCHES_DIR = './patches';
const PASS = '126620';

// NOVO: Configurações para Zero-Asset Client
const ED25519_PRIVATE_KEY = process.env.ED25519_PRIVATE_KEY || '';
const ED25519_PUBLIC_KEY = process.env.ED25519_PUBLIC_KEY || '';
const sessions = new Map(); // Cache de sessões efêmeras
const SESSION_TTL = 3600000; // 1 hora

if (!fs.existsSync(DB)) fs.writeFileSync(DB, '[]');
if (!fs.existsSync(PATCHES_DB)) fs.writeFileSync(PATCHES_DB, JSON.stringify({ version: "1.0", patches: [] }, null, 2));
if (!fs.existsSync(PATCHES_DIR)) fs.mkdirSync(PATCHES_DIR);

const ler = () => JSON.parse(fs.readFileSync(DB));
const salvar = (d) => fs.writeFileSync(DB, JSON.stringify(d, null, 2));
const lerPatches = () => JSON.parse(fs.readFileSync(PATCHES_DB));
const salvarPatches = (d) => fs.writeFileSync(PATCHES_DB, JSON.stringify(d, null, 2));

// ========================================
// CRIPTOGRAFIA: ECDH + AES-256-GCM + Ed25519
// ========================================

function deriveSharedKey(serverPrivHex, clientPubHex, nonceHex) {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.setPrivateKey(Buffer.from(serverPrivHex, 'hex'));
  const clientPub = Buffer.from(clientPubHex, 'hex');
  const shared = ecdh.computeSecret(clientPub);
  
  // HKDF-SHA256
  const salt = Buffer.from(nonceHex, 'hex');
  const info = Buffer.from('InjectBypass.PayloadEncryption.v1');
  return crypto.hkdfSync('sha256', shared, salt, info, 32);
}

function encryptAESGCM(data, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return { encrypted, iv, tag };
}

function signEd25519(data) {
  if (!ED25519_PRIVATE_KEY) {
    console.warn('[CRYPTO] ED25519_PRIVATE_KEY não configurada - gerando temporária');
    return crypto.randomBytes(64);
  }
  try {
    const privKey = crypto.createPrivateKey({
      key: Buffer.from(ED25519_PRIVATE_KEY, 'hex'),
      format: 'der',
      type: 'pkcs8'
    });
    return crypto.sign(null, data, privKey);
  } catch (err) {
    console.error('[CRYPTO] Erro ao assinar:', err.message);
    return crypto.randomBytes(64);
  }
}

function loadAllPayloads() {
  try {
    const files = fs.readdirSync(PATCHES_DIR).filter(f => f.endsWith('.3105'));
    return files.map(filename => ({
      filename,
      data: fs.readFileSync(path.join(PATCHES_DIR, filename)).toString('base64')
    }));
  } catch (err) {
    console.error('[PAYLOADS] Erro ao carregar:', err.message);
    return [];
  }
}

function cleanExpiredSessions() {
  const now = Date.now();
  for (const [sid, sess] of sessions) {
    if (now > sess.exp) sessions.delete(sid);
  }
}

setInterval(cleanExpiredSessions, 300000); // 5min

// ========================================
// ZERO-ASSET CLIENT ENDPOINTS (NOVO!)
// ========================================

// GET /health - UptimeRobot keepalive (Render Free 24/7)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: Date.now(),
    payloads_count: loadAllPayloads().length
  });
});

// POST /api/v1/login-and-fetch - Autenticação + Entrega Dinâmica de Payloads
app.post('/api/v1/login-and-fetch', (req, res) => {
  try {
    const { license_key, hwid, client_public_key, nonce, plataforma } = req.body;
    
    if (!license_key || !hwid || !client_public_key || !nonce) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    console.log(`[ZERO-ASSET] Auth: ${license_key.substring(0, 12)}... | HWID: ${hwid.substring(0, 8)}...`);
    
    // Valida licença usando sistema existente
    const dados = ler();
    const idx = dados.findIndex(k => k.key === license_key);
    
    if (idx === -1) {
      console.log('[ZERO-ASSET] REJECTED: Key não encontrada');
      return res.status(403).json({ error: 'Invalid license key' });
    }
    
    const item = dados[idx];
    
    if (!item.ativa) {
      console.log('[ZERO-ASSET] REJECTED: Key desativada');
      return res.status(403).json({ error: item.motivoRevogacao || 'License inactive' });
    }

    if (plataforma && item.plataforma && item.plataforma !== 'all' && item.plataforma !== plataforma.toLowerCase()) {
      console.log(`[ZERO-ASSET] REJECTED: Plataforma incorreta (${plataforma} != ${item.plataforma})`);
      return res.status(403).json({ error: `Key exclusiva para ${item.plataforma.toUpperCase()}` });
    }
    
    // Ativar no primeiro uso
    if (!item.primeiroUsoEm) {
      const ms = item.duracaoMs || 2592000000; // 30 dias default
      dados[idx].primeiroUsoEm = new Date().toISOString();
      dados[idx].expiraEm = new Date(Date.now() + ms).toISOString();
      salvar(dados);
      console.log('[ZERO-ASSET] Primeira ativação - timer iniciado');
    }
    
    // Verificar expiração
    if (item.primeiroUsoEm && new Date(item.expiraEm) < new Date()) {
      console.log('[ZERO-ASSET] REJECTED: Key expirada');
      return res.status(403).json({ error: 'License expired' });
    }
    
    // Validar/vincular HWID
    if (!item.hwid) {
      dados[idx].hwid = hwid;
      salvar(dados);
      console.log('[ZERO-ASSET] HWID vinculado');
    } else if (item.hwid !== hwid) {
      dados[idx].ativa = false;
      dados[idx].motivoRevogacao = 'Multiplos dispositivos detectados';
      salvar(dados);
      console.log('[ZERO-ASSET] REJECTED: HWID mismatch - KEY REVOGADA');
      return res.status(403).json({ error: 'Device not authorized - License revoked' });
    }
    
    // Gera par ECDH servidor
    const ecdh = crypto.createECDH('prime256v1');
    ecdh.generateKeys();
    const serverPub = ecdh.getPublicKey('hex');
    const serverPriv = ecdh.getPrivateKey('hex');
    
    // Deriva chave compartilhada
    const sharedKey = deriveSharedKey(serverPriv, client_public_key, nonce);
    
    // Carrega todos os payloads .3105 do diretório
    const payloads = loadAllPayloads();
    
    if (payloads.length === 0) {
      console.log('[ZERO-ASSET] WARNING: Nenhum payload disponível');
      return res.status(500).json({ error: 'No payloads available on server' });
    }
    
    // Serializa payload
    const payload = JSON.stringify({
      assets: payloads,
      timestamp: Date.now(),
      license_key,
      expires_at: item.expiraEm
    });
    
    // Encripta com AES-256-GCM
    const { encrypted, iv, tag } = encryptAESGCM(Buffer.from(payload), sharedKey);
    
    // Assina com Ed25519
    const dataToSign = Buffer.concat([
      encrypted,
      iv,
      tag,
      Buffer.from(serverPub, 'hex')
    ]);
    const signature = signEd25519(dataToSign);
    
    // Cria sessão efêmera
    const sessionId = crypto.randomBytes(16).toString('hex');
    sessions.set(sessionId, {
      license_key,
      hwid,
      created: Date.now(),
      exp: Date.now() + SESSION_TTL
    });
    
    console.log(`[ZERO-ASSET] ✓ SUCCESS | Payloads: ${payloads.length} | Session: ${sessionId.substring(0, 8)}...`);
    
    res.json({
      encrypted_payload: encrypted.toString('hex'),
      iv: iv.toString('hex'),
      auth_tag: tag.toString('hex'),
      server_public_key: serverPub,
      signature: signature.toString('hex'),
      server_timestamp: Date.now(),
      session_id: sessionId,
      assets_count: payloads.length
    });
    
  } catch (err) {
    console.error('[ZERO-ASSET] ERROR:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/v1/heartbeat - Validação periódica de sessão
app.post('/api/v1/heartbeat', (req, res) => {
  try {
    const { session_id, license_key, hwid } = req.body;
    
    if (!session_id || !license_key || !hwid) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Verifica sessão
    const sess = sessions.get(session_id);
    if (!sess || Date.now() > sess.exp) {
      sessions.delete(session_id);
      return res.status(401).json({ error: 'Session expired' });
    }
    
    // Valida licença
    const dados = ler();
    const item = dados.find(k => k.key === license_key);
    
    if (!item || !item.ativa) {
      return res.status(403).json({ error: 'License inactive or revoked' });
    }
    
    // Verifica expiração
    if (item.primeiroUsoEm && new Date(item.expiraEm) < new Date()) {
      return res.status(403).json({ error: 'License expired' });
    }
    
    // Verifica HWID
    if (item.hwid && item.hwid !== hwid) {
      return res.status(403).json({ error: 'Device not authorized' });
    }
    
    res.json({
      ok: true,
      expires_at: item.expiraEm,
      timestamp: Date.now()
    });
    
  } catch (err) {
    console.error('[HEARTBEAT] ERROR:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ========================================
// ENDPOINTS DE PATCHES (LEGADO)
// ========================================

// Listar patches disponíveis
app.get('/patches/list', (req, res) => {
  const data = lerPatches();
  res.json(data);
});

// Download de patch
app.get('/patches/download/:id', (req, res) => {
  const { id } = req.params;
  const data = lerPatches();
  
  // Busca patch no metadata
  const patch = data.patches.find(p => p.id === id);
  if (!patch) {
    return res.status(404).json({ error: 'Patch não encontrado' });
  }
  
  // Busca arquivo
  const patchPath = path.join(PATCHES_DIR, `${id}.3105`);
  
  if (!fs.existsSync(patchPath)) {
    return res.status(404).json({ error: 'Arquivo do patch não encontrado' });
  }
  
  // Envia arquivo
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${patch.name}.3105"`);
  
  const fileStream = fs.createReadStream(patchPath);
  fileStream.pipe(res);
});

// Admin: Upload de novo patch
app.post('/admin/patches/upload', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  
  // Este endpoint requer multer ou outro middleware para upload
  // Por enquanto, adiciona patch manualmente via formulário
  res.send('Upload via formulário - implementar com multer se necessário');
});

// Admin: Adicionar patch ao metadata
app.post('/admin/patches/add', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  
  const { id, name, category, description, version } = req.body;
  
  if (!id || !name || !category) {
    return res.status(400).json({ error: 'Campos obrigatórios: id, name, category' });
  }
  
  const patchPath = path.join(PATCHES_DIR, `${id}.3105`);
  
  if (!fs.existsSync(patchPath)) {
    return res.status(404).json({ error: 'Arquivo .3105 não encontrado. Faça upload primeiro!' });
  }
  
  const fileSize = fs.statSync(patchPath).size;
  const baseURL = req.protocol + '://' + req.get('host');
  
  const data = lerPatches();
  
  const novoPatch = {
    id,
    name,
    category,
    version: version || "1.0",
    size: fileSize,
    downloadURL: `${baseURL}/patches/download/${id}`,
    description: description || "",
    icon: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  // Remove se já existe
  data.patches = data.patches.filter(p => p.id !== id);
  
  // Adiciona
  data.patches.unshift(novoPatch);
  
  salvarPatches(data);
  
  res.json({ success: true, patch: novoPatch });
});

// Admin: Remover patch
app.get('/admin/patches/delete', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  
  const { id } = req.query;
  const data = lerPatches();
  
  data.patches = data.patches.filter(p => p.id !== id);
  salvarPatches(data);
  
  // Remove arquivo
  const patchPath = path.join(PATCHES_DIR, `${id}.3105`);
  if (fs.existsSync(patchPath)) {
    fs.unlinkSync(patchPath);
  }
  
  res.redirect('/admin/patches?senha=' + PASS);
});

// Admin: Painel de patches
app.get('/admin/patches', (req, res) => {
  if (req.query.senha !== PASS) {
    return res.redirect('/admin?senha=' + req.query.senha);
  }
  
  const data = lerPatches();
  
  const cards = data.patches.map(p => {
    const catColor = {
      'ff_normal': '#10b981',
      'ff_max': '#3b82f6',
      'texturas': '#f59e0b',
      'holograma': '#8b5cf6'
    }[p.category] || '#6b7280';
    
    const sizeKB = (p.size / 1024).toFixed(2);
    
    return `<div class="patch-card"><div class="patch-header"><h3>${p.name}</h3><span class="badge" style="background:${catColor}">${p.category}</span></div><div class="patch-info"><span>📦 ID: ${p.id}</span><span>📏 Tamanho: ${sizeKB} KB</span><span>🔖 Versão: ${p.version}</span></div><p>${p.description || 'Sem descrição'}</p><div class="patch-actions"><a class="btn-small" href="${p.downloadURL}">⬇️ Download</a><a class="btn-small del" href="/admin/patches/delete?senha=${PASS}&id=${p.id}">🗑️ Remover</a></div></div>`;
  }).join('');
  
  res.send(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gerenciar Patches</title><style>body{background:#090514;color:#f3e8ff;font-family:system-ui,sans-serif;margin:0;padding:20px}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;border-bottom:1px solid #2e1065;padding-bottom:15px}.header h1{margin:0;font-size:24px;background:linear-gradient(90deg,#d8b4fe,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent}.btn{background:linear-gradient(90deg,#7c3aed,#9333ea);color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px}.form-box{background:#130b29;border:1px solid #4c1d95;padding:20px;border-radius:12px;margin-bottom:20px}input,select,textarea{width:100%;padding:12px;margin-top:8px;border-radius:8px;border:1px solid #3b0764;background:#1e133d;color:#fff;box-sizing:border-box;outline:none}textarea{resize:vertical;min-height:60px}button{width:100%;background:linear-gradient(90deg,#7c3aed,#9333ea);color:#fff;padding:14px;border:none;border-radius:8px;font-weight:bold;margin-top:12px;cursor:pointer}.patches-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:15px}.patch-card{background:#130b29;border:1px solid #3b0764;border-left:4px solid #9333ea;padding:16px;border-radius:12px}.patch-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.patch-header h3{margin:0;font-size:18px;color:#c084fc}.badge{padding:4px 10px;border-radius:6px;font-size:11px;font-weight:bold;color:#fff}.patch-info{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#a78bfa;margin-bottom:10px}.patch-card p{color:#94a3b8;font-size:13px;margin:10px 0}.patch-actions{display:flex;gap:8px;margin-top:12px}.btn-small{flex:1;text-align:center;background:#1e133d;color:#e9d5ff;text-decoration:none;padding:8px;border-radius:6px;font-size:12px;font-weight:600}.del{background:#3f1224;color:#fda4af}</style></head><body><div class="header"><h1>🎮 Gerenciar Patches</h1><a class="btn" href="/admin?senha=${PASS}">◀ Voltar</a></div><div class="form-box"><h2 style="margin-top:0;color:#c084fc">📤 Adicionar Novo Patch</h2><form method="POST" action="/admin/patches/add?senha=${PASS}"><label style="color:#a78bfa">ID do Patch (mesmo nome do arquivo sem .3105):</label><input name="id" placeholder="ex: aim-body-v1" required><label style="color:#a78bfa;margin-top:10px">Nome para Exibição:</label><input name="name" placeholder="ex: Aim Body" required><label style="color:#a78bfa;margin-top:10px">Categoria:</label><select name="category" required><option value="ff_normal">FF Normal</option><option value="ff_max">FF MAX</option><option value="texturas">Texturas</option><option value="holograma">Holograma</option></select><label style="color:#a78bfa;margin-top:10px">Versão:</label><input name="version" placeholder="ex: 1.0" value="1.0" required><label style="color:#a78bfa;margin-top:10px">Descrição:</label><textarea name="description" placeholder="Descrição do patch..."></textarea><button>➕ ADICIONAR PATCH</button></form><p style="color:#94a3b8;font-size:12px;margin-top:12px">⚠️ <b>IMPORTANTE:</b> Antes de adicionar, faça upload manual do arquivo .3105 na pasta <code>/patches/</code> no servidor!</p></div><h2 style="color:#c084fc;margin-bottom:15px">📦 Patches Cadastrados (${data.patches.length})</h2><div class="patches-grid">${cards || '<p style="color:#94a3b8">Nenhum patch cadastrado ainda.</p>'}</div></body></html>`);
});

// ========================================
// ENDPOINT /v PARA EVERGARDEN
// ========================================
app.post('/v', (req, res) => {
  const { key, hwid, plataforma } = req.body;
  
  const dados = ler();
  const idx = dados.findIndex(k => k.key === key);
  
  if (idx === -1) {
    return res.json({ valid: false, message: "Key não encontrada" });
  }
  
  const item = dados[idx];
  
  if (!item.ativa) {
    return res.json({ valid: false, message: "Key desativada ou revogada" });
  }

  if (plataforma && item.plataforma && item.plataforma !== 'all' && item.plataforma !== plataforma.toLowerCase()) {
    return res.json({ valid: false, message: `Key exclusiva para ${item.plataforma.toUpperCase()}` });
  }

  // NOVO: Ativar key no primeiro uso (começar contagem)
  if (!item.primeiroUsoEm && hwid) {
    const mult = { minutos: 60000, horas: 3600000, dias: 86400000, meses: 2592000000, anos: 31536000000 };
    const ms = item.duracaoMs || 2592000000; // padrão 30 dias
    dados[idx].primeiroUsoEm = new Date().toISOString();
    dados[idx].expiraEm = new Date(Date.now() + ms).toISOString();
    salvar(dados);
  }

  // NOVO: Detectar múltiplos dispositivos
  if (hwid) {
    if (!item.hwid) {
      dados[idx].hwid = hwid;
      salvar(dados);
    } else if (item.hwid !== hwid) {
      // 2º dispositivo detectado - REVOGAR KEY
      dados[idx].ativa = false;
      dados[idx].motivoRevogacao = 'Multiplos dispositivos detectados';
      salvar(dados);
      return res.json({ valid: false, message: "Key revogada: detectado uso em múltiplos dispositivos" });
    }
  }
  
  // Verificar expiração (só se já foi ativada)
  if (item.primeiroUsoEm && new Date(item.expiraEm) < new Date()) {
    return res.json({ valid: false, message: "Key expirada" });
  }
  
  return res.json({ valid: true, status: "active" });
});
// ========================================

app.post('/validar-key', (req, res) => {
  const { key, hwid, plataforma } = req.body;
  const dados = ler();
  const idx = dados.findIndex(k => k.key === key);

  if (idx === -1) return res.json({ valida: false, msg: 'Key nao encontrada' });

  const item = dados[idx];

  if (!item.ativa) {
    return res.json({ valida: false, msg: item.motivoRevogacao || 'Key desativada ou revogada' });
  }

  if (plataforma && item.plataforma && item.plataforma !== 'all' && item.plataforma !== plataforma.toLowerCase()) {
    return res.json({ valida: false, msg: `Key exclusiva para ${item.plataforma.toUpperCase()}` });
  }

  // NOVO: Ativar key no primeiro uso (começar contagem)
  if (!item.primeiroUsoEm && hwid) {
    const ms = item.duracaoMs || 2592000000; // padrão 30 dias
    dados[idx].primeiroUsoEm = new Date().toISOString();
    dados[idx].expiraEm = new Date(Date.now() + ms).toISOString();
    salvar(dados);
  }

  // Verificar expiração (só se já foi ativada)
  if (item.primeiroUsoEm && new Date(item.expiraEm) < new Date()) {
    return res.json({ valida: false, msg: 'Key expirada' });
  }

  // NOVO: Detectar múltiplos dispositivos
  if (hwid) {
    if (!item.hwid) {
      dados[idx].hwid = hwid;
      salvar(dados);
    } else if (item.hwid !== hwid) {
      // 2º dispositivo detectado - REVOGAR KEY
      dados[idx].ativa = false;
      dados[idx].motivoRevogacao = 'Multiplos dispositivos detectados';
      salvar(dados);
      return res.json({ valida: false, msg: 'Key revogada: detectado uso em múltiplos dispositivos' });
    }
  }

  res.json({ valida: true, cliente: item.cliente, expiraEm: item.expiraEm, plataforma: item.plataforma || 'all' });
});

const PLATFORMS = {
  ios: { id: 'ios', label: 'iOS', icon: '🍎', prefix: 'IOS', color: '#38bdf8' },
  android: { id: 'android', label: 'Android', icon: '🤖', prefix: 'AND', color: '#4ade80' },
  emulador: { id: 'emulador', label: 'Emulador', icon: '🖥️', prefix: 'EMU', color: '#f43f5e' }
};

function normalizePlatform(p) {
  const val = String(p || 'ios').toLowerCase();
  return PLATFORMS[val] ? val : 'ios';
}

app.get('/admin', (req, res) => {
  if (req.query.senha !== PASS) {
    return res.send('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inject Store - Login</title><style>body{background:#090514;color:#fff;font-family:system-ui,sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0}.box{background:#130b29;border:1px solid #4c1d95;padding:28px;border-radius:16px;width:90%;max-width:340px;box-shadow:0 0 30px rgba(139,92,246,.25);text-align:center}h2{margin:0 0 6px;background:linear-gradient(90deg,#c084fc,#7c3aed);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:26px}p{color:#94a3b8;font-size:13px;margin:0 0 20px}input,button{width:100%;padding:13px;margin-top:10px;border-radius:10px;border:none;box-sizing:border-box;font-size:15px}input{background:#1e133d;color:#fff;border:1px solid #3b0764;outline:none}button{background:linear-gradient(90deg,#7c3aed,#9333ea);color:#fff;font-weight:bold;cursor:pointer}</style></head><body><form class="box" method="GET"><h2>INJECT STORE</h2><p>Painel Administrativo de Licencas</p><input type="password" name="senha" placeholder="Digite sua senha" required><button>ACESSAR PAINEL</button></form></body></html>');
  }

  const activeTab = normalizePlatform(req.query.tab || 'ios');
  const platInfo = PLATFORMS[activeTab];

  const dados = ler();
  const patchesData = lerPatches();
  const agora = new Date();

  const dadosTab = dados.filter(k => {
    const p = (k.plataforma || 'ios').toLowerCase();
    return p === activeTab;
  });

  const ativas = dadosTab.filter(k => k.ativa && (!k.primeiroUsoEm || new Date(k.expiraEm) >= agora)).length;
  const vinc = dadosTab.filter(k => k.hwid).length;
  const aguardando = dadosTab.filter(k => k.ativa && !k.primeiroUsoEm).length;

  const countIos = dados.filter(k => (k.plataforma || 'ios').toLowerCase() === 'ios').length;
  const countAnd = dados.filter(k => (k.plataforma || '').toLowerCase() === 'android').length;
  const countEmu = dados.filter(k => (k.plataforma || '').toLowerCase() === 'emulador').length;

  const cards = dadosTab.map(k => {
    const exp = k.primeiroUsoEm && new Date(k.expiraEm) < agora;
    const aguardandoUso = !k.primeiroUsoEm;
    const kPlat = PLATFORMS[(k.plataforma || 'ios').toLowerCase()] || PLATFORMS.ios;
    let st;
    if (!k.ativa) {
      st = '<span class="badge red">Revogada</span>';
      if (k.motivoRevogacao) st += `<span class="badge red" style="font-size:10px;margin-left:4px">${k.motivoRevogacao}</span>`;
    } else if (aguardandoUso) {
      st = '<span class="badge blu">Aguardando Uso</span>';
    } else if (exp) {
      st = '<span class="badge yel">Expirada</span>';
    } else {
      st = '<span class="badge grn">Ativa</span>';
    }
    const dt = k.primeiroUsoEm ? new Date(k.expiraEm).toLocaleString('pt-BR') : 'Aguardando 1º uso';
    const dtPrimeiroUso = k.primeiroUsoEm ? new Date(k.primeiroUsoEm).toLocaleString('pt-BR') : '-';
    return `<div class="card" style="border-left-color:${kPlat.color}" data-s="${k.cliente.toLowerCase()} ${k.key.toLowerCase()}"><div class="row"><div><b>${k.cliente}</b> <span class="badge plat" style="border:1px solid ${kPlat.color};color:${kPlat.color}">${kPlat.icon} ${kPlat.label}</span></div><div>${st}</div></div><div class="keybox" onclick="navigator.clipboard.writeText('${k.key}');this.innerText='COPIADO!';setTimeout(()=>this.innerText='${k.key} 📋',1500)">${k.key} 📋</div><div class="info"><span>🚀 1º Uso: ${dtPrimeiroUso}</span><span>⏳ Expira: ${dt}</span><span>📱 Device: ${k.hwid ? k.hwid.slice(0,10)+'...' : 'Livre (0/1)'}</span></div><div class="actions"><a class="act" href="/reset?senha=${PASS}&key=${k.key}&tab=${activeTab}">🔄 Reset HWID</a><a class="act" href="/toggle?senha=${PASS}&key=${k.key}&tab=${activeTab}">${k.ativa ? '⏸ Desativar' : '▶ Ativar'}</a><a class="act del" href="/del?senha=${PASS}&key=${k.key}&tab=${activeTab}">🗑 Revogar</a></div></div>`;
  }).join('');

  res.send('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inject Store</title><style>body{background:#090514;color:#f3e8ff;font-family:system-ui,sans-serif;margin:0;padding:16px;padding-bottom:40px}.hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;border-bottom:1px solid #2e1065;padding-bottom:12px}.hdr h1{margin:0;font-size:22px;background:linear-gradient(90deg,#d8b4fe,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:1px}.nav{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}.nav a{background:#1e133d;color:#e9d5ff;padding:10px 16px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600}.nav a:hover{background:#2e1f4d}.tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}.tab{background:#130b29;border:1px solid #3b0764;color:#cbd5e1;padding:12px 8px;border-radius:12px;text-decoration:none;text-align:center;font-weight:700;font-size:13px;transition:.15s}.tab.active{background:#1e133d;color:#fff;box-shadow:0 0 18px rgba(139,92,246,.28)}.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:18px}.stat{background:#130b29;border:1px solid #3b0764;padding:12px 6px;border-radius:12px;text-align:center}.stat b{font-size:20px;display:block;color:#c084fc}.stat span{font-size:11px;color:#a78bfa}form{background:#130b29;border:1px solid #4c1d95;padding:16px;border-radius:14px;margin-bottom:18px;box-shadow:0 4px 20px rgba(124,58,237,.15)}.form-title{font-size:14px;font-weight:700;margin-bottom:10px;display:flex;align-items:center;gap:6px}.rowf{display:flex;gap:8px;margin-top:10px}input,select,button{padding:12px;border-radius:10px;border:1px solid #3b0764;background:#1e133d;color:#fff;font-size:14px;width:100%;box-sizing:border-box;outline:none}button{background:linear-gradient(90deg,#7c3aed,#9333ea);border:none;font-weight:bold;margin-top:12px;cursor:pointer;font-size:15px}.search{margin-bottom:14px;background:#130b29}.card{background:#130b29;border:1px solid #3b0764;border-left:4px solid #9333ea;padding:14px;border-radius:12px;margin-bottom:12px}.row{display:flex;justify-content:space-between;align-items:center;gap:8px}.keybox{background:#090514;border:1px dashed #6d28d9;padding:10px;border-radius:8px;margin:10px 0;font-family:monospace;font-size:14px;color:#d8b4fe;text-align:center;cursor:pointer}.info{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#a78bfa;margin-bottom:10px}.actions{display:flex;gap:6px;border-top:1px solid #2e1065;padding-top:10px}.act{flex:1;text-align:center;background:#1e133d;color:#e9d5ff;text-decoration:none;padding:8px 4px;border-radius:8px;font-size:12px;font-weight:600}.del{background:#3f1224;color:#fda4af}.badge{padding:3px 8px;border-radius:6px;font-size:11px;font-weight:bold}.plat{background:transparent;font-size:10px;margin-left:6px}.grn{background:#064e3b;color:#6ee7b7}.red{background:#4c0519;color:#fda4af}.yel{background:#451a03;color:#fde68a}.blu{background:#0c4a6e;color:#7dd3fc}.massa{background:linear-gradient(90deg,#581c87,#6d28d9);margin-top:10px}</style></head><body><div class="hdr"><h1>⚡ INJECT STORE</h1><span style="font-size:12px;color:#a78bfa">v2.2 MULTI-PLATAFORMA</span></div><div class="nav"><a href="/admin?senha=' + PASS + '&tab=' + activeTab + '">🔑 KEYS</a><a href="/admin/patches?senha=' + PASS + '">🎮 PATCHES (' + patchesData.patches.length + ')</a></div><div class="tabs"><a class="tab ' + (activeTab === 'ios' ? 'active' : '') + '" style="' + (activeTab === 'ios' ? 'border-color:#38bdf8' : '') + '" href="/admin?senha=' + PASS + '&tab=ios">🍎 iOS (' + countIos + ')</a><a class="tab ' + (activeTab === 'android' ? 'active' : '') + '" style="' + (activeTab === 'android' ? 'border-color:#4ade80' : '') + '" href="/admin?senha=' + PASS + '&tab=android">🤖 Android (' + countAnd + ')</a><a class="tab ' + (activeTab === 'emulador' ? 'active' : '') + '" style="' + (activeTab === 'emulador' ? 'border-color:#f43f5e' : '') + '" href="/admin?senha=' + PASS + '&tab=emulador">🖥️ Emulador (' + countEmu + ')</a></div><div class="grid"><div class="stat"><b>' + dadosTab.length + '</b><span>' + platInfo.label.toUpperCase() + '</span></div><div class="stat"><b>' + ativas + '</b><span>ATIVAS</span></div><div class="stat"><b>' + aguardando + '</b><span>AGUARDANDO</span></div><div class="stat"><b>' + vinc + '</b><span>DEVICES</span></div><div class="stat"><b>' + dados.length + '</b><span>TOTAL GERAL</span></div></div><form method="POST" action="/criar?senha=' + PASS + '"><div class="form-title" style="color:' + platInfo.color + '">' + platInfo.icon + ' Gerar Licenca ' + platInfo.label + '</div><input type="hidden" name="plataforma" value="' + activeTab + '"><input name="cliente" placeholder="Nome ou @ do Cliente" required><div class="rowf"><input name="qtd" type="number" value="30" min="1" required><select name="unidade"><option value="minutos">Minutos</option><option value="horas">Horas</option><option value="dias" selected>Dias</option><option value="meses">Meses</option><option value="anos">Anos</option></select></div><button style="background:' + platInfo.color + ';color:#090514">+ GERAR KEY ' + platInfo.label.toUpperCase() + '</button></form><form method="POST" action="/criar-massa?senha=' + PASS + '"><div class="form-title" style="color:' + platInfo.color + '">📦 Gerar Lote ' + platInfo.label + '</div><input type="hidden" name="plataforma" value="' + activeTab + '"><input name="cliente" placeholder="Nome do Lote (ex: Revenda ' + platInfo.label + ')" required><div class="rowf"><input name="quantidade" type="number" value="50" min="1" max="500" required placeholder="Quantas keys?" style="flex:1"><input name="qtd" type="number" value="30" min="1" required style="flex:1"><select name="unidade" style="flex:1"><option value="minutos">Min</option><option value="horas">Hrs</option><option value="dias" selected>Dias</option><option value="meses">Meses</option><option value="anos">Anos</option></select></div><button class="massa">📦 GERAR KEYS EM MASSA (' + platInfo.label.toUpperCase() + ')</button></form><input class="search" placeholder="🔍 Buscar cliente ou key em ' + platInfo.label + '..." onkeyup="let v=this.value.toLowerCase();document.querySelectorAll(\'.card\').forEach(c=>c.style.display=c.dataset.s.includes(v)?\'block\':\'none\')">' + (cards || '<div class="card" style="text-align:center;color:#94a3b8">Nenhuma key cadastrada para ' + platInfo.label + ' ainda.</div>') + '</body></html>');
});

app.post('/criar', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  const plataforma = normalizePlatform(req.body.plataforma);
  const prefix = PLATFORMS[plataforma].prefix;
  const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  const key = `${prefix}-${seg()}-${seg()}`;
  const mult = { minutos: 60000, horas: 3600000, dias: 86400000, meses: 2592000000, anos: 31536000000 };
  const ms = Number(req.body.qtd) * (mult[req.body.unidade] || 86400000);
  const dados = ler();
  dados.unshift({ 
    key, 
    cliente: req.body.cliente,
    plataforma,
    expiraEm: null, // Será definido no primeiro uso
    primeiroUsoEm: null,
    duracaoMs: ms,
    ativa: true, 
    hwid: null 
  });
  salvar(dados);
  res.redirect('/admin?senha=' + PASS + '&tab=' + plataforma);
});

// NOVO: Criar keys em massa
app.post('/criar-massa', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  
  const plataforma = normalizePlatform(req.body.plataforma);
  const platInfo = PLATFORMS[plataforma];
  const quantidade = Number(req.body.quantidade) || 50;
  const cliente = req.body.cliente || 'Lote';
  const mult = { minutos: 60000, horas: 3600000, dias: 86400000, meses: 2592000000, anos: 31536000000 };
  const ms = Number(req.body.qtd) * (mult[req.body.unidade] || 86400000);
  
  const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  const dados = ler();
  const novasKeys = [];
  
  for (let i = 0; i < quantidade; i++) {
    const key = `${platInfo.prefix}-${seg()}-${seg()}`;
    const novaKey = {
      key,
      cliente: `${cliente} #${i + 1}`,
      plataforma,
      expiraEm: null, // Será definido no primeiro uso
      primeiroUsoEm: null,
      duracaoMs: ms,
      ativa: true,
      hwid: null
    };
    dados.unshift(novaKey);
    novasKeys.push(key);
  }
  
  salvar(dados);
  
  // Gerar arquivo .txt com as keys
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const nomeArquivo = `keys_${plataforma}_${cliente.replace(/\s+/g, '_')}_${timestamp}.txt`;
  const conteudo = `═══════════════════════════════════════════════════
📦 INJECT STORE - LOTE DE LICENÇAS (${platInfo.label.toUpperCase()})
═══════════════════════════════════════════════════
Plataforma: ${platInfo.icon} ${platInfo.label}
Lote: ${cliente}
Quantidade: ${quantidade} keys
Duração: ${req.body.qtd} ${req.body.unidade}
Gerado em: ${new Date().toLocaleString('pt-BR')}
═══════════════════════════════════════════════════

${novasKeys.join('\n')}

═══════════════════════════════════════════════════
⚠️  IMPORTANTE:
• Cada key pode ser usada em apenas 1 dispositivo
• O tempo começa a contar no primeiro uso
• Se detectar 2 dispositivos, a key será revogada
═══════════════════════════════════════════════════
`;
  
  fs.writeFileSync(`./${nomeArquivo}`, conteudo, 'utf8');
  
  res.send(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Keys Geradas</title><style>body{background:#090514;color:#f3e8ff;font-family:system-ui,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;padding:20px;margin:0}.box{background:#130b29;border:1px solid #4c1d95;padding:30px;border-radius:16px;max-width:600px;width:100%;box-shadow:0 0 40px rgba(139,92,246,.3);text-align:center}h2{margin:0 0 10px;background:linear-gradient(90deg,#c084fc,#7c3aed);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:28px}.success{background:#064e3b;color:#6ee7b7;padding:15px;border-radius:10px;margin:20px 0;font-weight:bold;font-size:18px}.info{background:#1e133d;border:1px solid #3b0764;padding:15px;border-radius:10px;margin:20px 0;text-align:left;line-height:1.8}.btn{display:inline-block;background:linear-gradient(90deg,#7c3aed,#9333ea);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold;margin:10px 5px;font-size:16px}.btn:hover{opacity:.9}</style></head><body><div class="box"><h2>✅ Keys Geradas com Sucesso!</h2><div class="success">📦 ${quantidade} licenças ${platInfo.label} criadas</div><div class="info"><b>${platInfo.icon} Plataforma:</b> ${platInfo.label}<br><b>📄 Arquivo gerado:</b> ${nomeArquivo}<br><b>👥 Lote:</b> ${cliente}<br><b>⏱️ Duração:</b> ${req.body.qtd} ${req.body.unidade}<br><b>🔐 Segurança:</b> 1 device por key</div><a href="/download-keys?arquivo=${nomeArquivo}&senha=${PASS}" class="btn">📥 BAIXAR ARQUIVO TXT</a><a href="/admin?senha=${PASS}&tab=${plataforma}" class="btn">🏠 VOLTAR</a></div></body></html>`);
});

// Endpoint para download do arquivo
app.get('/download-keys', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  const arquivo = req.query.arquivo;
  if (!arquivo || !fs.existsSync(`./${arquivo}`)) return res.status(404).send('Arquivo não encontrado');
  res.download(`./${arquivo}`);
});

app.get('/reset', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  const tab = normalizePlatform(req.query.tab || 'ios');
  salvar(ler().map(k => k.key === req.query.key ? { 
    ...k, 
    hwid: null, 
    primeiroUsoEm: null, 
    expiraEm: null, 
    motivoRevogacao: null,
    ativa: true 
  } : k));
  res.redirect('/admin?senha=' + PASS + '&tab=' + tab);
});

app.get('/toggle', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  const tab = normalizePlatform(req.query.tab || 'ios');
  salvar(ler().map(k => k.key === req.query.key ? { ...k, ativa: !k.ativa } : k));
  res.redirect('/admin?senha=' + PASS + '&tab=' + tab);
});

app.get('/del', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  const tab = normalizePlatform(req.query.tab || 'ios');
  salvar(ler().filter(k => k.key !== req.query.key));
  res.redirect('/admin?senha=' + PASS + '&tab=' + tab);
});

app.listen(process.env.PORT || 3000, () => {
  const payloadCount = loadAllPayloads().length;
  const licenseCount = ler().length;
  
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║   INJECT STORE - SaaS + Zero-Asset Client v2.0      ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log(`║  Port: ${process.env.PORT || 3000}`);
  console.log(`║  Payloads: ${payloadCount} arquivos .3105`);
  console.log(`║  Licenses: ${licenseCount} cadastradas`);
  console.log(`║  Ed25519: ${ED25519_PUBLIC_KEY ? '✓ Configurado' : '⚠ NÃO configurado'}`);
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log('║  ZERO-ASSET ENDPOINTS:');
  console.log('║   GET  /health (UptimeRobot keepalive)');
  console.log('║   POST /api/v1/login-and-fetch');
  console.log('║   POST /api/v1/heartbeat');
  console.log('║  ');
  console.log('║  LEGADO (iOS antigo):');
  console.log('║   POST /v');
  console.log('║   POST /validar-key');
  console.log('║   GET  /admin');
  console.log('╚══════════════════════════════════════════════════════╝');
});
