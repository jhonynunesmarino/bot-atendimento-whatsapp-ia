import makeWASocket, { DisconnectReason, useMultiFileAuthState } from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import fs from 'node:fs';
import path from 'node:path';
export async function startWhatsApp({ onMessage, phoneNumber = '' }) {
  const authDir = path.resolve('auth_info'); fs.mkdirSync(authDir, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false, browser: ['Studio Aurora Bot', 'Chrome', '1.0.0'] });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) qrcode.generate(qr, { small: true });
    if (connection === 'open') console.log('[whatsapp] conectado');
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code !== DisconnectReason.loggedOut) setTimeout(() => startWhatsApp({ onMessage, phoneNumber }).catch(console.error), 3000);
      else console.error('[whatsapp] sessão encerrada; remova auth_info e pareie novamente.');
    }
  });
  if (!state.creds.registered && phoneNumber && !phoneNumber.includes('DDD')) {
    setTimeout(async () => { try { console.log('\nCódigo de pareamento WhatsApp: ' + await sock.requestPairingCode(phoneNumber) + '\n'); } catch (error) { console.error('[whatsapp] falha ao gerar código:', error.message); } }, 2500);
  } else if (!state.creds.registered) console.log('[whatsapp] defina WHATSAPP_PHONE_NUMBER no .env para parear por código.');
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const message of messages) {
      if (!message.message || message.key.fromMe || message.key.remoteJid?.endsWith('@g.us')) continue;
      const text = message.message.conversation || message.message.extendedTextMessage?.text || '';
      if (text) await onMessage({ phone: message.key.remoteJid, text, reply: body => sock.sendMessage(message.key.remoteJid, { text: body }) });
    }
  });
  return sock;
}
