import fs from 'node:fs';
import http from 'node:http';
import { config } from './config.js';
import { createDatabase, Repository } from './db/database.js';
import { getAnswer } from './core/assistant.js';
import { startAppointment, handleAppointment, handleLead, isWithinBusinessHours, allowMessage } from './core/flows.js';
import { startWhatsApp } from './whatsapp/baileys.js';
const knowledge = JSON.parse(fs.readFileSync(new URL('../data/knowledge.json', import.meta.url), 'utf8'));
const repository = new Repository(createDatabase(config.databasePath));
const sendJson = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); };
async function handleIncoming({ phone, text, reply }) {
  const normalized = text.trim().toLowerCase(); const conversation = repository.getConversation(phone);
  if (conversation.paused) {
    if (/^(voltar|retomar|bot)$/i.test(normalized)) { repository.pauseConversation(phone, false); await reply('Atendimento automático retomado. Como posso ajudar?'); }
    return;
  }
  const now = Date.now();
  if (!allowMessage(conversation, now)) { console.warn('[ratelimit] ' + phone); return; }
  repository.touchMessage(phone, now); repository.log(phone, 'in', text);
  const state = JSON.parse(conversation.state || '{}');
  if ((knowledge.handoff_keywords || []).some(k => normalized.includes(k))) {
    repository.pauseConversation(phone, true);
    const message = 'Certo! Encaminhei sua conversa para nossa equipe. O bot ficará pausado. Para retomar depois, digite VOLTAR.';
    repository.log(phone, 'out', message); await reply(message); return;
  }
  let result;
  if (state.flow === 'appointment') result = handleAppointment(state, text, phone, repository, knowledge);
  else if (state.flow === 'lead') result = handleLead(state, text, phone, repository);
  else if (normalized === 'agendar' || normalized === 'agendamento') result = { state: startAppointment(), reply: 'Vamos solicitar seu horário. Qual é seu nome?' };
  else if (normalized.includes('orçamento') || normalized.includes('orcamento') || normalized === 'quero saber mais') result = { state: { flow: 'lead', step: 'name', data: {} }, reply: 'Será um prazer ajudar! Como posso chamar você?' };
  else if (!isWithinBusinessHours(new Date(now), config.hours, config.timezone)) result = { state, reply: 'Olá! Nosso horário é ' + knowledge.business.hours + '. Sua mensagem foi recebida e responderemos no próximo período de atendimento.' };
  else { const answer = await getAnswer(text, knowledge, config.ai); result = { state, reply: answer.answer }; }
  repository.saveConversation(phone, result.state, false); repository.log(phone, 'out', result.reply); await reply(result.reply);
}
const server = http.createServer((req, res) => {
  if (req.method !== 'GET' || !['/health', '/admin/appointments', '/admin/leads'].includes(req.url)) return sendJson(res, 404, { error: 'not_found' });
  if (req.url === '/health') return sendJson(res, 200, { status: 'ok', service: 'whatsapp-ai-bot' });
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!config.adminToken || token !== config.adminToken) return sendJson(res, 401, { error: 'unauthorized' });
  return sendJson(res, 200, req.url.includes('appointments') ? repository.listAppointments() : repository.listLeads());
});
server.listen(Number(process.env.PORT || 3000), () => console.log('[http] painel API em http://localhost:' + (process.env.PORT || 3000)));
startWhatsApp({ onMessage: handleIncoming, phoneNumber: config.phoneNumber }).catch(error => { console.error('[whatsapp] erro ao iniciar:', error); process.exitCode = 1; });
