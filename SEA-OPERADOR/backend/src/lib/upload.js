/* =========================================================
   upload.js
   Configuração do Multer para receber imagens enviadas pelos clientes
   da API (painel do operador e app mobile do cidadão). Os arquivos
   ficam salvos em disco, em backend/uploads/<subpasta>, e são
   servidos como arquivos estáticos pelo Express (ver app.js) em
   /uploads/<subpasta>/<arquivo>.
   ========================================================= */

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const RAIZ_UPLOADS = path.join(__dirname, '..', '..', 'uploads');

// Tipo de imagem aceito -> extensão gravada no disco.
// A extensão vem DAQUI, nunca do nome do arquivo enviado: antes, um
// arquivo "foto.html" declarado como image/png era salvo como .html e
// servido em /uploads na mesma origem do painel (risco de XSS contra
// os operadores).
const EXTENSAO_POR_TIPO = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};
const TIPOS_IMAGEM_PERMITIDOS = Object.keys(EXTENSAO_POR_TIPO);
const LIMITE_TAMANHO_BYTES = 8 * 1024 * 1024; // 8MB

/** Cria uma instância de upload do Multer para imagens, salvando na
 *  subpasta indicada dentro de backend/uploads/. */
function criarUploadDeImagens(subpasta) {
  const pastaDestino = path.join(RAIZ_UPLOADS, subpasta);
  fs.mkdirSync(pastaDestino, { recursive: true });

  const armazenamento = multer.diskStorage({
    destination: (req, file, cb) => cb(null, pastaDestino),
    filename: (req, file, cb) => {
      // Nome imprevisível: não dá para adivinhar o endereço das imagens de outras pessoas.
      const sufixo = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}`;
      cb(null, `${sufixo}${EXTENSAO_POR_TIPO[file.mimetype] || '.bin'}`);
    },
  });

  return multer({
    storage: armazenamento,
    limits: { fileSize: LIMITE_TAMANHO_BYTES },
    fileFilter: (req, file, cb) => {
      if (!TIPOS_IMAGEM_PERMITIDOS.includes(file.mimetype)) {
        return cb(new Error('Envie apenas imagens (JPEG, PNG, GIF ou WEBP).'));
      }
      cb(null, true);
    },
  });
}

/** Converte um erro do Multer (ou do fileFilter acima) numa mensagem
 *  amigável, no mesmo formato que o restante da API usa. */
function converterErroUpload(erro) {
  if (erro?.code === 'LIMIT_FILE_SIZE') {
    return { status: 400, mensagem: 'Imagem muito grande — o limite é 8MB.' };
  }
  return { status: 400, mensagem: erro?.message || 'Não foi possível enviar o arquivo.' };
}

// Upload do chat da ocorrência (operador e cidadão) — backend/uploads/chat.
const upload = criarUploadDeImagens('chat');

// Upload de imagens de evidência anexadas pelo cidadão ao registrar/
// acompanhar uma ocorrência — backend/uploads/ocorrencias.
const uploadEvidencia = criarUploadDeImagens('ocorrencias');

// Upload de foto de perfil do cidadão — backend/uploads/perfil.
const uploadFotoPerfil = criarUploadDeImagens('perfil');

module.exports = {
  upload,
  uploadEvidencia,
  uploadFotoPerfil,
  converterErroUpload,
  PASTA_UPLOADS: path.join(RAIZ_UPLOADS, 'chat'),
};
