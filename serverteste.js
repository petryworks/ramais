const express = require('express');
const fs = require('fs');
const path = require('path');
const cookieParser = require('cookie-parser');

const app = express();

// Porta padrão (pode usar variável de ambiente)
const PORT = process.env.PORT || 4000;

// Credenciais (troque para valores seguros em produção)
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '123456';
const SESSION_SECRET = 'seu_secret_key_super_seguro_aqui';

// Middleware
app.use(express.json());
app.use(cookieParser());

// Servir arquivos estáticos da pasta "public"
const publicPath = path.join(__dirname, 'public');
const dataFilePath = path.join(publicPath, 'dados_ramais.json');
app.use(express.static(publicPath));

console.log(`📁 Servindo arquivos estáticos de: ${publicPath}`);

// ======================================================
// FUNÇÕES AUXILIARES
// ======================================================
function lerDados() {
  try {
    const data = fs.readFileSync(dataFilePath, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('❌ Erro ao ler dados:', err.message);
    return [];
  }
}

function salvarDados(dados) {
  try {
    fs.writeFileSync(dataFilePath, JSON.stringify(dados, null, 2), 'utf-8');
    console.log('✅ Dados salvos com sucesso em:', dataFilePath);
    return true;
  } catch (err) {
    console.error('❌ Erro ao salvar dados:', err.message);
    return false;
  }
}

function verificarAutenticacao(req, res, next) {
  const sessionId = req.cookies.sessionId;
  if (!sessionId || sessionId !== SESSION_SECRET) {
    return res.status(401).json({ erro: 'Não autenticado' });
  }
  next();
}

// ======================================================
// ROTAS DE AUTENTICAÇÃO
// ======================================================
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  console.log(`🔐 Tentativa de login: ${username}`);

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    res.cookie('sessionId', SESSION_SECRET, {
      httpOnly: true,
      maxAge: 3600000,
      sameSite: 'Strict'
    });
    console.log(`✅ Login bem-sucedido para ${username}`);
    return res.json({ sucesso: true, mensagem: 'Login realizado com sucesso!' });
  }

  console.log(`❌ Login falhou para ${username}`);
  return res.status(401).json({ erro: 'Usuário ou senha incorretos' });
});

app.post('/api/logout', (req, res) => {
  res.clearCookie('sessionId');
  console.log('🚪 Logout realizado');
  res.json({ sucesso: true });
});

// ======================================================
// ROTAS PÚBLICAS
// ======================================================
app.get('/', (req, res) => {
  res.sendFile(path.join(publicPath, 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(publicPath, 'login.html'));
});

// 🔹 NOVA ROTA PÚBLICA para leitura dos ramais (usada pelo index.html)
app.get('/api/ramais-publico', (req, res) => {
  console.log('🌐 GET /api/ramais-publico - Acesso público aos ramais');
  const dados = lerDados();
  res.json(dados);
});

// ======================================================
// ROTAS ADMINISTRATIVAS (PROTEGIDAS)
// ======================================================
app.get('/admin_ramais.html', verificarAutenticacao, (req, res) => {
  res.sendFile(path.join(publicPath, 'admin_ramais.html'));
});

app.get('/api/ramais', verificarAutenticacao, (req, res) => {
  console.log('📊 GET /api/ramais - Carregando dados (admin)');
  const dados = lerDados();
  res.json(dados);
});

app.post('/api/ramais', verificarAutenticacao, (req, res) => {
  const dados = req.body;
  if (!Array.isArray(dados)) {
    return res.status(400).json({ erro: 'Os dados devem ser um array' });
  }

  console.log('💾 POST /api/ramais - Salvando todos os dados...');
  if (salvarDados(dados)) {
    res.json({ sucesso: true, mensagem: 'Dados salvos com sucesso!' });
  } else {
    res.status(500).json({ erro: 'Erro ao salvar dados' });
  }
});

app.post('/api/ramais/novo', verificarAutenticacao, (req, res) => {
  const novoRamal = req.body;
  console.log('➕ Adicionando novo ramal:', novoRamal.nome);
  const dados = lerDados();
  dados.push(novoRamal);

  if (salvarDados(dados)) {
    res.json({ sucesso: true, mensagem: 'Ramal adicionado com sucesso!' });
  } else {
    res.status(500).json({ erro: 'Erro ao salvar dados' });
  }
});

app.put('/api/ramais/:index', verificarAutenticacao, (req, res) => {
  const index = parseInt(req.params.index);
  const novoRamal = req.body;
  const dados = lerDados();

  if (index < 0 || index >= dados.length) {
    return res.status(404).json({ erro: 'Ramal não encontrado' });
  }

  dados[index] = novoRamal;
  if (salvarDados(dados)) {
    res.json({ sucesso: true, mensagem: 'Ramal atualizado com sucesso!' });
  } else {
    res.status(500).json({ erro: 'Erro ao salvar dados' });
  }
});

app.delete('/api/ramais/:index', verificarAutenticacao, (req, res) => {
  const index = parseInt(req.params.index);
  const dados = lerDados();

  if (index < 0 || index >= dados.length) {
    return res.status(404).json({ erro: 'Ramal não encontrado' });
  }

  dados.splice(index, 1);
  if (salvarDados(dados)) {
    res.json({ sucesso: true, mensagem: 'Ramal deletado com sucesso!' });
  } else {
    res.status(500).json({ erro: 'Erro ao salvar dados' });
  }
});

// ======================================================
// TRATAMENTO DE ERROS
// ======================================================
app.use((req, res) => {
  console.log(`⚠️ Arquivo não encontrado: ${req.path}`);
  res.status(404).json({ erro: `Arquivo não encontrado: ${req.path}` });
});

// ======================================================
// INICIALIZAÇÃO DO SERVIDOR
// ======================================================
app.listen(PORT, () => {
  console.log(`\n==============================================`);
  console.log(`✅ SERVIDOR INICIADO EM http://localhost:${PORT}`);
  console.log(`📂 Pasta pública: ${publicPath}`);
  console.log(`📄 Arquivo de dados: ${dataFilePath}`);
  console.log(`==============================================\n`);
});
