const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const PRICE_OR_HOURS_RE = /\b(preco|valor|custa|quanto|horario|funcionamento|abre|aberto|fecha|fechado|vaga|disponibilidade|disponivel|feriado|amanha|hoje)\b/;
export function findKnowledgeAnswer(message, knowledge) {
  const text = normalize(message);
  if ((knowledge.handoff_keywords || []).some(word => text.includes(normalize(word)))) return { type: 'handoff', answer: 'Claro! Vou chamar uma pessoa da nossa equipe. Aguarde um instante; o atendimento automático ficará pausado.' };
  const service = (knowledge.services || []).find(item => text.includes(normalize(item.name)) || text.includes(normalize(item.id)));
  if (service && /(preco|valor|custa|quanto|servico|fazem|oferecem)/.test(text)) return { type: 'knowledge', answer: service.name + ': R$ ' + service.price_brl.toFixed(2).replace('.', ',') + ' — duração aproximada de ' + service.duration_minutes + ' minutos. ' + service.description };
  let best = null;
  for (const faq of knowledge.faqs || []) {
    const terms = [faq.question, ...(faq.keywords || [])].map(normalize);
    const score = terms.reduce((sum, term) => sum + (term.length > 2 && text.includes(term) ? term.length : 0), 0);
    if (score > (best?.score || 0)) best = { score, answer: faq.answer };
  }
  if (best?.score) return { type: 'knowledge', answer: best.answer };
  return { type: 'unknown', answer: 'Não encontrei essa informação na nossa base. Posso chamar um atendente para ajudar. Digite atendente para falar com a equipe.' };
}
export async function askAI(message, knowledge, config) {
  if (!config?.enabled || !config.apiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs || 12000);
  try {
    const response = await fetch(config.baseUrl + '/chat/completions', {
      method: 'POST', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + config.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: config.model, temperature: 0.2, messages: [
        { role: 'system', content: 'Responda em português, brevemente, usando exclusivamente os fatos desta base. Se não houver resposta, diga que não sabe. Nunca invente preços, horários ou disponibilidade. Base: ' + JSON.stringify(knowledge) },
        { role: 'user', content: message }
      ] })
    });
    if (!response.ok) throw new Error('AI HTTP ' + response.status);
    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch (error) { console.warn('[ai] fallback:', error.message); return null; }
  finally { clearTimeout(timer); }
}
export async function getAnswer(message, knowledge, aiConfig) {
  const local = findKnowledgeAnswer(message, knowledge);
  if (local.type !== 'unknown') return local;
  // Fail closed on missing prices, hours and availability facts.
  if (PRICE_OR_HOURS_RE.test(normalize(message))) return local;
  const aiAnswer = await askAI(message, knowledge, aiConfig);
  return aiAnswer ? { type: 'ai', answer: aiAnswer } : local;
}
