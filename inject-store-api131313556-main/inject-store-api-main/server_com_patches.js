const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const DB = './keys.json';
const PATCHES_DB = './patches.json';
const PATCHES_DIR = './patches';
const PASS = '126620';

if (!fs.existsSync(DB)) fs.writeFileSync(DB, '[]');
if (!fs.existsSync(PATCHES_DB)) fs.writeFileSync(PATCHES_DB, JSON.stringify({ version: "1.0", patches: [] }, null, 2));
if (!fs.existsSync(PATCHES_DIR)) fs.mkdirSync(PATCHES_DIR);

const ler = () => JSON.parse(fs.readFileSync(DB));
const salvar = (d) => fs.writeFileSync(DB, JSON.stringify(d, null, 2));
const lerPatches = () => JSON.parse(fs.readFileSync(PATCHES_DB));
const salvarPatches = (d) => fs.writeFileSync(PATCHES_DB, JSON.stringify(d, null, 2));

// ========================================
// ENDPOINTS DE PATCHES (NOVO!)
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
  const { key, hwid } = req.body;
  
  const dados = ler();
  const idx = dados.findIndex(k => k.key === key);
  
  if (idx === -1) {
    return res.json({ valid: false, message: "Key não encontrada" });
  }
  
  const item = dados[idx];
  
  if (!item.ativa) {
    return res.json({ valid: false, message: "Key desativada ou revogada" });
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
  const { key, hwid } = req.body;
  const dados = ler();
  const idx = dados.findIndex(k => k.key === key);

  if (idx === -1) return res.json({ valida: false, msg: 'Key nao encontrada' });

  const item = dados[idx];

  if (!item.ativa) {
    return res.json({ valida: false, msg: item.motivoRevogacao || 'Key desativada ou revogada' });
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

  res.json({ valida: true, cliente: item.cliente, expiraEm: item.expiraEm });
});

app.get('/admin', (req, res) => {
  if (req.query.senha !== PASS) {
    return res.send('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inject Store - Login</title><style>body{background:#090514;color:#fff;font-family:system-ui,sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0}.box{background:#130b29;border:1px solid #4c1d95;padding:28px;border-radius:16px;width:90%;max-width:340px;box-shadow:0 0 30px rgba(139,92,246,.25);text-align:center}h2{margin:0 0 6px;background:linear-gradient(90deg,#c084fc,#7c3aed);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:26px}p{color:#94a3b8;font-size:13px;margin:0 0 20px}input,button{width:100%;padding:13px;margin-top:10px;border-radius:10px;border:none;box-sizing:border-box;font-size:15px}input{background:#1e133d;color:#fff;border:1px solid #3b0764;outline:none}button{background:linear-gradient(90deg,#7c3aed,#9333ea);color:#fff;font-weight:bold;cursor:pointer}</style></head><body><form class="box" method="GET"><h2>INJECT STORE</h2><p>Painel Administrativo de Licencas</p><input type="password" name="senha" placeholder="Digite sua senha" required><button>ACESSAR PAINEL</button></form></body></html>');
  }

  const dados = ler();
  const patchesData = lerPatches();
  const agora = new Date();
  const ativas = dados.filter(k => k.ativa && (!k.primeiroUsoEm || new Date(k.expiraEm) >= agora)).length;
  const vinc = dados.filter(k => k.hwid).length;
  const aguardando = dados.filter(k => k.ativa && !k.primeiroUsoEm).length;

  const cards = dados.map(k => {
    const exp = k.primeiroUsoEm && new Date(k.expiraEm) < agora;
    const aguardandoUso = !k.primeiroUsoEm;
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
    return `<div class="card" data-s="${k.cliente.toLowerCase()} ${k.key.toLowerCase()}"><div class="row"><b>${k.cliente}</b>${st}</div><div class="keybox" onclick="navigator.clipboard.writeText('${k.key}');this.innerText='COPIADO!';setTimeout(()=>this.innerText='${k.key} 📋',1500)">${k.key} 📋</div><div class="info"><span>🚀 1º Uso: ${dtPrimeiroUso}</span><span>⏳ Expira: ${dt}</span><span>📱 Device: ${k.hwid ? k.hwid.slice(0,10)+'...' : 'Livre (0/1)'}</span></div><div class="actions"><a class="act" href="/reset?senha=${PASS}&key=${k.key}">🔄 Reset HWID</a><a class="act" href="/toggle?senha=${PASS}&key=${k.key}">${k.ativa ? '⏸ Desativar' : '▶ Ativar'}</a><a class="act del" href="/del?senha=${PASS}&key=${k.key}">🗑 Revogar</a></div></div>`;
  }).join('');

  res.send('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inject Store</title><style>body{background:#090514;color:#f3e8ff;font-family:system-ui,sans-serif;margin:0;padding:16px;padding-bottom:40px}.hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;border-bottom:1px solid #2e1065;padding-bottom:12px}.hdr h1{margin:0;font-size:22px;background:linear-gradient(90deg,#d8b4fe,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:1px}.nav{display:flex;gap:8px;margin-bottom:16px}.nav a{background:#1e133d;color:#e9d5ff;padding:10px 16px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600}.nav a:hover{background:#2e1f4d}.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:18px}.stat{background:#130b29;border:1px solid #3b0764;padding:12px 6px;border-radius:12px;text-align:center}.stat b{font-size:20px;display:block;color:#c084fc}.stat span{font-size:11px;color:#a78bfa}form{background:#130b29;border:1px solid #4c1d95;padding:16px;border-radius:14px;margin-bottom:18px;box-shadow:0 4px 20px rgba(124,58,237,.15)}.rowf{display:flex;gap:8px;margin-top:10px}input,select,button{padding:12px;border-radius:10px;border:1px solid #3b0764;background:#1e133d;color:#fff;font-size:14px;width:100%;box-sizing:border-box;outline:none}button{background:linear-gradient(90deg,#7c3aed,#9333ea);border:none;font-weight:bold;margin-top:12px;cursor:pointer;font-size:15px}.search{margin-bottom:14px;background:#130b29}.card{background:#130b29;border:1px solid #3b0764;border-left:4px solid #9333ea;padding:14px;border-radius:12px;margin-bottom:12px}.row{display:flex;justify-content:space-between;align-items:center}.keybox{background:#090514;border:1px dashed #6d28d9;padding:10px;border-radius:8px;margin:10px 0;font-family:monospace;font-size:14px;color:#d8b4fe;text-align:center;cursor:pointer}.info{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#a78bfa;margin-bottom:10px}.actions{display:flex;gap:6px;border-top:1px solid #2e1065;padding-top:10px}.act{flex:1;text-align:center;background:#1e133d;color:#e9d5ff;text-decoration:none;padding:8px 4px;border-radius:8px;font-size:12px;font-weight:600}.del{background:#3f1224;color:#fda4af}.badge{padding:3px 8px;border-radius:6px;font-size:11px;font-weight:bold}.grn{background:#064e3b;color:#6ee7b7}.red{background:#4c0519;color:#fda4af}.yel{background:#451a03;color:#fde68a}.blu{background:#0c4a6e;color:#7dd3fc}.massa{background:linear-gradient(90deg,#581c87,#6d28d9);margin-top:10px}</style></head><body><div class="hdr"><h1>⚡ INJECT STORE</h1><span style="font-size:12px;color:#a78bfa">v2.1 PRO + PATCHES</span></div><div class="nav"><a href="/admin?senha=' + PASS + '">🔑 KEYS</a><a href="/admin/patches?senha=' + PASS + '">🎮 PATCHES (' + patchesData.patches.length + ')</a></div><div class="grid"><div class="stat"><b>' + dados.length + '</b><span>TOTAL</span></div><div class="stat"><b>' + ativas + '</b><span>ATIVAS</span></div><div class="stat"><b>' + aguardando + '</b><span>AGUARDANDO</span></div><div class="stat"><b>' + vinc + '</b><span>DEVICES</span></div><div class="stat"><b>' + patchesData.patches.length + '</b><span>PATCHES</span></div></div><form method="POST" action="/criar?senha=' + PASS + '"><input name="cliente" placeholder="Nome ou @ do Cliente" required><div class="rowf"><input name="qtd" type="number" value="30" min="1" required><select name="unidade"><option value="minutos">Minutos</option><option value="horas">Horas</option><option value="dias" selected>Dias</option><option value="meses">Meses</option><option value="anos">Anos</option></select></div><button>+ GERAR NOVA LICENCA</button></form><form method="POST" action="/criar-massa?senha=' + PASS + '"><input name="cliente" placeholder="Nome do Lote (ex: Revenda VIP)" required><div class="rowf"><input name="quantidade" type="number" value="50" min="1" max="500" required placeholder="Quantas keys?" style="flex:1"><input name="qtd" type="number" value="30" min="1" required style="flex:1"><select name="unidade" style="flex:1"><option value="minutos">Min</option><option value="horas">Hrs</option><option value="dias" selected>Dias</option><option value="meses">Meses</option><option value="anos">Anos</option></select></div><button class="massa">📦 GERAR KEYS EM MASSA</button></form><input class="search" placeholder="🔍 Buscar cliente ou key..." onkeyup="let v=this.value.toLowerCase();document.querySelectorAll(\'.card\').forEach(c=>c.style.display=c.dataset.s.includes(v)?\'block\':\'none\')">' + cards + '</body></html>');
});

app.post('/criar', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  const key = `INJECT-${seg()}-${seg()}`;
  const mult = { minutos: 60000, horas: 3600000, dias: 86400000, meses: 2592000000, anos: 31536000000 };
  const ms = Number(req.body.qtd) * (mult[req.body.unidade] || 86400000);
  const dados = ler();
  dados.unshift({ 
    key, 
    cliente: req.body.cliente, 
    expiraEm: null, // Será definido no primeiro uso
    primeiroUsoEm: null,
    duracaoMs: ms,
    ativa: true, 
    hwid: null 
  });
  salvar(dados);
  res.redirect('/admin?senha=' + PASS);
});

// NOVO: Criar keys em massa
app.post('/criar-massa', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  
  const quantidade = Number(req.body.quantidade) || 50;
  const cliente = req.body.cliente || 'Lote';
  const mult = { minutos: 60000, horas: 3600000, dias: 86400000, meses: 2592000000, anos: 31536000000 };
  const ms = Number(req.body.qtd) * (mult[req.body.unidade] || 86400000);
  
  const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  const dados = ler();
  const novasKeys = [];
  
  for (let i = 0; i < quantidade; i++) {
    const key = `INJECT-${seg()}-${seg()}`;
    const novaKey = {
      key,
      cliente: `${cliente} #${i + 1}`,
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
  const nomeArquivo = `keys_${cliente.replace(/\s+/g, '_')}_${timestamp}.txt`;
  const conteudo = `═══════════════════════════════════════════════════
📦 INJECT STORE - LOTE DE LICENÇAS
═══════════════════════════════════════════════════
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
  
  res.send(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Keys Geradas</title><style>body{background:#090514;color:#f3e8ff;font-family:system-ui,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;padding:20px;margin:0}.box{background:#130b29;border:1px solid #4c1d95;padding:30px;border-radius:16px;max-width:600px;width:100%;box-shadow:0 0 40px rgba(139,92,246,.3);text-align:center}h2{margin:0 0 10px;background:linear-gradient(90deg,#c084fc,#7c3aed);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:28px}.success{background:#064e3b;color:#6ee7b7;padding:15px;border-radius:10px;margin:20px 0;font-weight:bold;font-size:18px}.info{background:#1e133d;border:1px solid #3b0764;padding:15px;border-radius:10px;margin:20px 0;text-align:left;line-height:1.8}.btn{display:inline-block;background:linear-gradient(90deg,#7c3aed,#9333ea);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold;margin:10px 5px;font-size:16px}.btn:hover{opacity:.9}</style></head><body><div class="box"><h2>✅ Keys Geradas com Sucesso!</h2><div class="success">📦 ${quantidade} licenças criadas</div><div class="info"><b>📄 Arquivo gerado:</b> ${nomeArquivo}<br><b>👥 Lote:</b> ${cliente}<br><b>⏱️ Duração:</b> ${req.body.qtd} ${req.body.unidade}<br><b>🔐 Segurança:</b> 1 device por key</div><a href="/download-keys?arquivo=${nomeArquivo}&senha=${PASS}" class="btn">📥 BAIXAR ARQUIVO TXT</a><a href="/admin?senha=${PASS}" class="btn">🏠 VOLTAR</a></div></body></html>`);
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
  salvar(ler().map(k => k.key === req.query.key ? { 
    ...k, 
    hwid: null, 
    primeiroUsoEm: null, 
    expiraEm: null, 
    motivoRevogacao: null,
    ativa: true 
  } : k));
  res.redirect('/admin?senha=' + PASS);
});

app.get('/toggle', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  salvar(ler().map(k => k.key === req.query.key ? { ...k, ativa: !k.ativa } : k));
  res.redirect('/admin?senha=' + PASS);
});

app.get('/del', (req, res) => {
  if (req.query.senha !== PASS) return res.sendStatus(403);
  salvar(ler().filter(k => k.key !== req.query.key));
  res.redirect('/admin?senha=' + PASS);
});

app.listen(process.env.PORT || 3000, () => console.log('INJECT STORE rodando com suporte a PATCHES!'));
