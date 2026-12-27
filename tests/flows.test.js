import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase, Repository } from '../src/db/database.js';
import { startAppointment, handleAppointment, handleLead, isWithinBusinessHours, allowMessage } from '../src/core/flows.js';
import knowledge from '../data/knowledge.json' with { type: 'json' };
function setup() { const db = createDatabase(':memory:'); return { db, repo: new Repository(db) }; }
test('fluxo completo de agendamento persiste como pendente', () => {
  const { db, repo } = setup(); let state = startAppointment();
  for (const input of ['Ana', 'Limpeza de pele', '2027-01-15', '14:30']) state = handleAppointment(state, input, '5511999999999', repo, knowledge).state;
  const confirmation = handleAppointment(state, 'SIM', '5511999999999', repo, knowledge);
  assert.match(confirmation.reply, /PENDENTE/); assert.equal(repo.listAppointments().length, 1);
  assert.equal(repo.listAppointments()[0].name, 'Ana'); db.close();
});
test('rejeita data e horário inválidos, inclusive dia inexistente', () => {
  const { db, repo } = setup(); let state = startAppointment();
  state = handleAppointment(state, 'Bia', '55', repo, knowledge).state;
  state = handleAppointment(state, 'Design de sobrancelhas', '55', repo, knowledge).state;
  assert.match(handleAppointment(state, 'amanhã', '55', repo, knowledge).reply, /Data inválida/);
  assert.match(handleAppointment(state, '2027-02-31', '55', repo, knowledge).reply, /Data inválida/); db.close();
});
test('qualifica e registra lead', () => {
  const { db, repo } = setup(); let state = { flow: 'lead', step: 'name', data: {} };
  for (const input of ['Carlos', 'Massagem', 'Janeiro', 'WhatsApp']) state = handleLead(state, input, '5511888', repo).state;
  assert.equal(repo.listLeads().length, 1); assert.equal(repo.listLeads()[0].service, 'Massagem'); db.close();
});
test('respeita janela de atendimento no fuso configurado', () => {
  const hours = { start: '09:00', end: '18:00', days: [1,2,3,4,5,6] };
  assert.equal(isWithinBusinessHours(new Date('2027-01-04T14:00:00Z'), hours, 'America/Sao_Paulo'), true);
  assert.equal(isWithinBusinessHours(new Date('2027-01-04T23:30:00Z'), hours, 'America/Sao_Paulo'), false);
});
test('aplica limite simples por janela de tempo', () => {
  assert.equal(allowMessage({ last_message_at: 1000, message_count: 8 }, 2000), false);
  assert.equal(allowMessage({ last_message_at: 1000, message_count: 8 }, 70000), true);
});
