/* =========================================================
   email.js
   Envio de e-mail do SEA (hoje: código de recuperação de senha).

   O SMTP é OPCIONAL: sem as variáveis configuradas, o e-mail é apenas
   impresso no console. Isso mantém o fluxo utilizável em
   desenvolvimento e em demonstração, sem depender de um provedor —
   mas em produção, sem SMTP, ninguém recebe o código de verdade.
   ========================================================= */

let nodemailer = null;
try {
  // Dependência opcional: se não estiver instalada, cai no modo console.
  nodemailer = require('nodemailer');
} catch (_) {
  nodemailer = null;
}

const CONFIGURADO = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && nodemailer);

const remetente = process.env.SMTP_FROM || 'SEA <nao-responda@sea.local>';

let transporte = null;
if (CONFIGURADO) {
  transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

async function enviarEmail({ para, assunto, texto, html }) {
  if (!CONFIGURADO) {
    console.log(
      '\n[email] SMTP não configurado — conteúdo que SERIA enviado:\n' +
        `  para: ${para}\n  assunto: ${assunto}\n  ${texto}\n`
    );
    return { enviado: false, motivo: 'smtp-nao-configurado' };
  }

  try {
    await transporte.sendMail({ from: remetente, to: para, subject: assunto, text: texto, html });
    return { enviado: true };
  } catch (erro) {
    // Falha de envio não pode derrubar a requisição: o usuário recebe a
    // mesma resposta genérica e pode pedir o código de novo.
    console.error('[email] falha ao enviar:', erro.message);
    return { enviado: false, motivo: erro.message };
  }
}

/** E-mail com o código de recuperação de senha do app. */
function enviarCodigoRecuperacao({ para, nome, codigo, minutosValidade }) {
  const assunto = 'SEA — código para redefinir sua senha';
  const texto =
    `Olá, ${nome}.\n\n` +
    `Seu código para redefinir a senha do SEA é: ${codigo}\n\n` +
    `O código vale por ${minutosValidade} minutos e só pode ser usado uma vez.\n\n` +
    'Se não foi você que pediu, ignore este e-mail — sua senha continua a mesma.\n\n' +
    'Em caso de emergência, ligue 190 (Polícia), 192 (SAMU) ou 193 (Bombeiros).';

  const html = `
    <p>Olá, ${nome}.</p>
    <p>Seu código para redefinir a senha do SEA é:</p>
    <p style="font-size:28px;font-weight:bold;letter-spacing:4px;">${codigo}</p>
    <p>O código vale por ${minutosValidade} minutos e só pode ser usado uma vez.</p>
    <p>Se não foi você que pediu, ignore este e-mail — sua senha continua a mesma.</p>
    <hr>
    <p style="color:#666">Em caso de emergência, ligue 190 (Polícia), 192 (SAMU) ou 193 (Bombeiros).</p>`;

  return enviarEmail({ para, assunto, texto, html });
}

module.exports = { enviarEmail, enviarCodigoRecuperacao, SMTP_CONFIGURADO: CONFIGURADO };
