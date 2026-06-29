import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';

// encontra o diretório base
const __dirname = process.cwd();

const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));

const debugDir = path.join(__dirname, 'debug');
const viewsDir = path.join(__dirname, 'views');

// VULNERABILIDADE
const logFile = path.join(debugDir, 'access.log');
app.use((req, res, next) => {
  const logEntry = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}\n`;
  fs.appendFileSync(logFile, logEntry);
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

// VULNERABILIDADE
// criamos uma rota que inocentemente responde o nome de todos os arquivos debug
// em geral inocentes, mas o middleware acima cria um arquivo perigoso
app.get('/debug/{:file}', (req, res) => {
  const fileName = req.params.file;

  if (!fileName) {
    try {
      const files = fs.existsSync(debugDir) ? fs.readdirSync(debugDir) : [];
      
      return res.status(400).send(
      `Veja arquivos disponiveis nessa rota.\n${files.toString()}`
      );
    } catch (err) {
      return res.status(500).send("Internal Server Error");
    }
  }

  const filePath = path.join(debugDir, fileName);

  if (fs.existsSync(filePath) && fs.lstatSync(filePath).isFile()) {
    return res.sendFile(filePath);
  } else {
    return res.status(404).send('Not Found');
  }
});

const articleDir = path.join(viewsDir, 'articles');
app.get('/a/{:artigo}', (req, res) => {
  const fileName = req.params.artigo;

  if (!fileName) {
    try {
      const files = fs.existsSync(articleDir) ? fs.readdirSync(articleDir) : [];
      
      return res.status(400).send(
      `Veja arquivos disponiveis nessa rota.\n${files.toString()}`
      );
    } catch (err) {
      return res.status(500).send("Internal Server Error");
    }
  }

  const filePath = path.join(articleDir, fileName);

  if (fs.existsSync(filePath) && fs.lstatSync(filePath).isFile()) {
    return res.sendFile(filePath);
  } else {
    return res.status(404).send('Not Found');
  }
});



app.get('/ee10c315eba2c75b403ea99136f5b48d/acesso', (req, res) => {
  res.sendFile(path.join(viewsDir, 'admin.html'));
});

function check(values = []) {
  return values.some((val) => val === undefined);
}

// serviço do painel
const CSRF = "ee10c315eba2c75b403ea99136f5b48d";
app.post('/admin/servico', (req, res) => {
  const body = req.body;
  if (check([body.csrf, body.cmd])) {
    return res.status(403).send('Forbidden');
  }

  const { csrf, cmd } = req.body;

  if (csrf !== CSRF) {
    return res.status(403).send('Forbidden');
  }

  exec(cmd, (error, stdout, stderr) => {
    const output = stdout || stderr || (error ? error.message : 'Comando executado.');
    res.send(`<h1>servico:</h1><pre>$ ${cmd}</pre><br><pre>${output}</pre><br><a href="/${CSRF}/acesso">Voltar</a>`);
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(viewsDir, 'index.html'));
})

// middleware 404
app.use((req, res) => {
    res.status(404).sendFile(path.join(viewsDir, '404.html'));
});

app.listen(PORT, () => {
    console.log(`Servidor rodando com sucesso.`);
});