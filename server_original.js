const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = 4000;

// Middleware para JSON
app.use(express.json());

// Servir os arquivos da pasta "public"
app.use(express.static(path.join(__dirname, 'public')));

// Rota principal
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Página admin
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin_ramais.html'));
});

// 🔹 Rota para obter os dados
app.get('/api/ramais', (req, res) => {
  const filePath = path.join(__dirname, 'public', 'dados_ramais.js');
  try {
    let fileContent = fs.readFileSync(filePath, 'utf8');

    // Garante que começa com "const DADOS_RAMAIS = "
    fileContent = fileContent.replace(/^const\s+DADOS_RAMAIS\s*=\s*/, '').trim();

    // Remove o ponto e vírgula final se existir
    if (fileContent.endsWith(';')) fileContent = fileContent.slice(0, -1);

    const jsonData = JSON.parse(fileContent);
    res.json(jsonData);
  } catch (err) {
    console.error('Erro ao ler dados_ramais.js:', err);
    res.status(500).json({ error: 'Erro ao carregar dados dos ramais' });
  }
});


// 🔹 Rota para salvar os dados editados
app.post('/api/salvar', (req, res) => {
  const filePath = path.join(__dirname, 'public', 'dados_ramais.js');
  const data = `const DADOS_RAMAIS = ${JSON.stringify(req.body, null, 2)};`;

  fs.writeFile(filePath, data, (err) => {
    if (err) {
      console.error('Erro ao salvar:', err);
      return res.status(500).send('Erro ao salvar dados.');
    }
    console.log('✅ Dados atualizados com sucesso.');
    res.send('Dados salvos com sucesso.');
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});

