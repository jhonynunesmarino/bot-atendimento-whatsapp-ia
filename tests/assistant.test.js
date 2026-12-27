import test from 'node:test';
import assert from 'node:assert/strict';
import { findKnowledgeAnswer, getAnswer } from '../src/core/assistant.js';
import knowledge from '../data/knowledge.json' with { type: 'json' };
test('responde FAQ a partir da base editável', () => {
  const result = findKnowledgeAnswer('qual o endereço?', knowledge);
  assert.equal(result.type, 'knowledge'); assert.match(result.answer, /Rua das Flores/);
});
test('não inventa preço quando serviço não está na base', () => {
  const result = findKnowledgeAnswer('quanto custa criolipólise?', knowledge);
  assert.equal(result.type, 'unknown'); assert.doesNotMatch(result.answer, /R\$/);
});
test('não consulta IA para preço ausente na base', async () => {
  const result = await getAnswer('qual o preço da criolipólise?', knowledge, { enabled: true, apiKey: 'dummy', baseUrl: 'https://invalid.local', model: 'test' });
  assert.equal(result.type, 'unknown'); assert.doesNotMatch(result.answer, /R\$/);
});
test('não inventa disponibilidade ou horário para datas não cadastradas', async () => {
  const result = await getAnswer('tem vaga amanhã às 14h?', knowledge, { enabled: true, apiKey: 'dummy', baseUrl: 'https://invalid.local', model: 'test' });
  assert.equal(result.type, 'unknown');
});
test('identifica solicitação de atendimento humano', () => { assert.equal(findKnowledgeAnswer('quero falar com atendente', knowledge).type, 'handoff'); });
test('usa fallback local quando IA está desativada', async () => {
  const result = await getAnswer('qual o horário de funcionamento?', knowledge, { enabled: false });
  assert.match(result.answer, /09h às 18h/);
});
