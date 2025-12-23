const express = require('express');
const fs = require('fs');
const path = require('path');
const cookieParser = require('cookie-parser');

const app = express();

// Usar a variável de ambiente PORT, ou 4000 como padrão
const PORT = process.env.PORT || 4000;

// Credenciais de acesso (ALTERAR PARA MAIOR SEGURANÇA EM PRODUÇÃO)
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'Cravil@2025';
const SESSION_SECRET = 'seu_secret_key_super_seguro_aqui'; // Alterar em produção

// Middleware
app.use(express.json());
app.use(cookieParser());

// Servir arquivos estáticos da pasta 'public'
const publicPath = path.join(__dirname, 'public');
console.log(`📁 Servindo arquivos estáticos de: ${publicPath}`);
app.use(express.static(publicPath));

// Caminho do arquivo de dados
const dataFilePath = path.join(publicPath, 'dados_ramais.json');

// ========== MIDDLEWARE DE AUTENTICAÇÃO ==========

/**
 * Middleware para verificar se o usuário está autenticado
 * Verifica a presença do cookie 'sessionId'
 */
function verificarAutenticacao(req, res, next) {
  const sessionId = req.cookies.sessionId;

  if (!sessionId || sessionId !== SESSION_SECRET) {
    return res.status(401).json({ erro: 'Não autenticado' });
  }

  next();
}

// ========== FUNÇÕES AUXILIARES ==========

/**
 * Lê os dados do arquivo JSON
 * @returns {Array} Array de ramais ou array vazio em caso de erro
 */
function lerDados() {
  try {
    const data = fs.readFileSync(dataFilePath, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('❌ Erro ao ler dados:', err.message);
    return [];
  }
}

/**
 * Salva os dados no arquivo JSON
 * @param {Array} dados - Array de ramais a ser salvo
 * @returns {Boolean} true se salvo com sucesso, false caso contrário
 */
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

// ========== ROTAS DE AUTENTICAÇÃO ==========

/**
 * POST /api/login
 * Autentica o usuário com base em usuário e senha
 * Se bem-sucedido, define um cookie de sessão
 */
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  console.log(`🔐 Tentativa de login com usuário: ${username}`);

  // Validar credenciais
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    // Definir cookie de sessão
    res.cookie('sessionId', SESSION_SECRET, {
      httpOnly: true,        // Não acessível via JavaScript (segurança)
      maxAge: 3600000,       // 1 hora em milissegundos
      sameSite: 'Strict'     // Proteção contra CSRF
    });

    console.log(`✅ Login bem-sucedido para usuário: ${username}`);
    return res.json({ sucesso: true, mensagem: 'Login realizado com sucesso!' });
  }

  console.log(`❌ Login falhou para usuário: ${username}`);
  return res.status(401).json({ erro: 'Usuário ou senha incorretos' });
});

/**
 * GET /api/verificar-autenticacao
 * Verifica se o usuário está autenticado
 */
app.get('/api/verificar-autenticacao', (req, res) => {
  const sessionId = req.cookies.sessionId;

  if (sessionId === SESSION_SECRET) {
    return res.json({ autenticado: true });
  }

  return res.status(401).json({ autenticado: false });
});

/**
 * POST /api/logout
 * Faz logout do usuário, removendo o cookie de sessão
 */
app.post('/api/logout', (req, res) => {
  res.clearCookie('sessionId');
  console.log(`🚪 Logout realizado`);
  res.json({ sucesso: true, mensagem: 'Logout realizado com sucesso!' });
});

// ========== ROTAS PÚBLICAS ==========

/**
 * GET /
 * Redireciona para index.html
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(publicPath, 'index.html'));
});

/**
 * GET /login
 * Serve a página de login
 */
app.get('/login', (req, res) => {
  res.sendFile(path.join(publicPath, 'login.html'));
});

/**
 * GET /api/ramais-publico
 * Retorna todos os ramais (ROTA PÚBLICA - SEM AUTENTICAÇÃO)
 */
app.get('/api/ramais-publico', (req, res) => {
  console.log('📊 GET /api/ramais-publico - Carregando dados (PÚBLICO)...');
  const dados = lerDados();
  res.json(dados);
});

// ========== ROTAS PROTEGIDAS (REQUEREM AUTENTICAÇÃO) ==========

/**
 * GET /admin_ramais.html
 * Serve a página de administração apenas se autenticado
 */
app.get('/admin_ramais.html', verificarAutenticacao, (req, res) => {
  res.sendFile(path.join(publicPath, 'admin_ramais.html'));
});

// ========== API DE DADOS (PROTEGIDA) ==========

/**
 * GET /api/ramais
 * Retorna todos os ramais
 */
app.get('/api/ramais', verificarAutenticacao, (req, res) => {
  console.log('📊 GET /api/ramais - Carregando dados...');
  const dados = lerDados();
  res.json(dados);
});

/**
 * POST /api/ramais
 * Salva todos os ramais (substitui o arquivo)
 */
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

/**
 * POST /api/ramais/novo
 * Adiciona um novo ramal
 */
app.post('/api/ramais/novo', verificarAutenticacao, (req, res) => {
  const novoRamal = req.body;

  console.log('➕ POST /api/ramais/novo - Adicionando novo ramal:', novoRamal.nome);
  const dados = lerDados();
  dados.push(novoRamal);

  if (salvarDados(dados)) {
    res.json({ sucesso: true, mensagem: 'Ramal adicionado com sucesso!' });
  } else {
    res.status(500).json({ erro: 'Erro ao salvar dados' });
  }
});

/**
 * PUT /api/ramais/:index
 * Atualiza um ramal específico
 */
app.put('/api/ramais/:index', verificarAutenticacao, (req, res) => {
  const index = parseInt(req.params.index);
  const novoRamal = req.body;

  const dados = lerDados();

  if (index < 0 || index >= dados.length) {
    return res.status(404).json({ erro: 'Ramal não encontrado' });
  }

  console.log('✏️  PUT /api/ramais/:index - Atualizando ramal no índice:', index);
  dados[index] = novoRamal;

  if (salvarDados(dados)) {
    res.json({ sucesso: true, mensagem: 'Ramal atualizado com sucesso!' });
  } else {
    res.status(500).json({ erro: 'Erro ao salvar dados' });
  }
});

/**
 * DELETE /api/ramais/:index
 * Deleta um ramal específico
 */
app.delete('/api/ramais/:index', verificarAutenticacao, (req, res) => {
  const index = parseInt(req.params.index);

  const dados = lerDados();

  if (index < 0 || index >= dados.length) {
    return res.status(404).json({ erro: 'Ramal não encontrado' });
  }

  console.log('🗑️  DELETE /api/ramais/:index - Deletando ramal no índice:', index);
  dados.splice(index, 1);

  if (salvarDados(dados)) {
    res.json({ sucesso: true, mensagem: 'Ramal deletado com sucesso!' });
  } else {
    res.status(500).json({ erro: 'Erro ao salvar dados' });
  }
});

// ========== TRATAMENTO DE ERROS ==========

/**
 * Middleware para tratamento de erros 404
 */
app.use((req, res) => {
  console.log(`⚠️  Arquivo não encontrado: ${req.path}`);
  res.status(404).json({ erro: `Arquivo não encontrado: ${req.path}` });
});

// ========== INICIALIZAÇÃO DO SERVIDOR ==========

app.listen(PORT, () => {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`✅ SERVIDOR INICIADO COM SUCESSO!`);
  console.log(`${'='.repeat(60)}`);
  console.log(`\n🌐 Acesse a aplicação em: http://localhost:${PORT}`);
  console.log(`\n📂 Estrutura de pastas esperada:`);
  console.log(`   meu_projeto_ramais/`);
  console.log(`   ├── server.js`);
  console.log(`   └── public/`);
  console.log(`       ├── index.html`);
  console.log(`       ├── admin_ramais.html`);
  console.log(`       ├── login.html`);
  console.log(`       ├── cadastro_celulares.html`);
  console.log(`       └── dados_ramais.json`);
  console.log(`\n📍 URLs disponíveis:`);
  console.log(`   - http://localhost:${PORT}/ (Página inicial)`);
  console.log(`   - http://localhost:${PORT}/index.html (Busca de Ramais)`);
  console.log(`   - http://localhost:${PORT}/login (Login de Administração)`);
  console.log(`   - http://localhost:${PORT}/admin_ramais.html (Administração - PROTEGIDA)`);
  console.log(`   - http://localhost:${PORT}/cadastro_celulares.html (Cadastro de Celulares)`);
  console.log(`\n🔐 Credenciais de Teste:`);
  console.log(`   Usuário: ${ADMIN_USERNAME}`);
  console.log(`   Senha: ${ADMIN_PASSWORD}`);
  console.log(`\n📊 Arquivo de dados: ${dataFilePath}`);
  console.log(`\n⚠️  Pressione Ctrl+C para parar o servidor`);
  console.log(`${'='.repeat(60)}\n`);
});
