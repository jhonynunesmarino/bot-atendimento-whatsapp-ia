const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const isValidDate = value => {
  if (!DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};
export function startAppointment() { return { flow: 'appointment', step: 'name', data: {} }; }
export function handleAppointment(state, input, phone, repository, knowledge) {
  const next = { ...state, data: { ...(state.data || {}) } }; const value = input.trim();
  if (!value) return { state: next, reply: 'Pode me informar esse dado, por favor?' };
  if (next.step === 'name') { next.data.name = value.slice(0, 100); next.step = 'service'; return { state: next, reply: 'Prazer, ' + next.data.name + '! Qual serviço deseja? ' + knowledge.services.map(s => s.name).join(', ') + '.' }; }
  if (next.step === 'service') {
    const service = knowledge.services.find(s => s.name.toLowerCase() === value.toLowerCase() || s.id === value.toLowerCase());
    if (!service) return { state: next, reply: 'Não reconheci o serviço. Escolha: ' + knowledge.services.map(s => s.name).join(', ') + '.' };
    next.data.service = service.name; next.step = 'date'; return { state: next, reply: 'Qual data prefere? Use o formato AAAA-MM-DD (ex.: 2027-01-15).' };
  }
  if (next.step === 'date') {
    if (!isValidDate(value)) return { state: next, reply: 'Data inválida. Envie no formato AAAA-MM-DD.' };
    next.data.date = value; next.step = 'time'; return { state: next, reply: 'Qual horário prefere? Use HH:MM. O pedido será registrado como pendente de confirmação.' };
  }
  if (next.step === 'time') {
    if (!TIME_RE.test(value)) return { state: next, reply: 'Horário inválido. Envie HH:MM.' };
    next.data.time = value; next.step = 'confirm';
    return { state: next, reply: 'Confirma o pedido?\nNome: ' + next.data.name + '\nServiço: ' + next.data.service + '\nData: ' + next.data.date + '\nHorário: ' + next.data.time + '\nResponda SIM para salvar ou NÃO para cancelar.' };
  }
  if (next.step === 'confirm') {
    if (/^(sim|s|confirmo)$/i.test(value)) {
      try {
        const id = repository.createAppointment({ phone, ...next.data });
        return { state: { flow: null, step: null, data: {} }, reply: 'Pedido #' + id + ' registrado com sucesso e ficou PENDENTE de confirmação pela equipe. ' + knowledge.business.booking_policy };
      } catch (error) {
        if (String(error.code).includes('SQLITE_CONSTRAINT')) return { state: next, reply: 'Esse horário já consta como reservado no sistema. Envie outro horário ou digite CANCELAR.' };
        throw error;
      }
    }
    if (/^(nao|não|n|cancelar)$/i.test(value)) return { state: { flow: null, step: null, data: {} }, reply: 'Tudo bem, não registrei o pedido. Quando quiser, podemos tentar novamente.' };
    return { state: next, reply: 'Responda SIM para registrar o pedido ou NÃO para cancelar.' };
  }
  return { state: { flow: null, step: null, data: {} }, reply: 'Vamos começar novamente. Digite AGENDAR para solicitar um horário.' };
}
export function handleLead(state, input, phone, repository) {
  const next = { ...state, flow: 'lead', data: { ...(state.data || {}) } }; const value = input.trim();
  if (next.step === 'name') { next.data.name = value.slice(0, 100); next.step = 'service'; return { state: next, reply: 'Qual serviço ou solução você procura?' }; }
  if (next.step === 'service') { next.data.service = value.slice(0, 160); next.step = 'date'; return { state: next, reply: 'Para quando você precisa desse atendimento?' }; }
  if (next.step === 'date') { next.data.preferred_date = value.slice(0, 100); next.step = 'contact'; return { state: next, reply: 'Qual a melhor forma de contato? (WhatsApp, ligação ou e-mail)' }; }
  if (next.step === 'contact') {
    next.data.contact_preference = value.slice(0, 100);
    repository.upsertLead(phone, { name: next.data.name, service: next.data.service, preferred_date: next.data.preferred_date, contact_preference: next.data.contact_preference });
    return { state: { flow: null, step: null, data: {} }, reply: 'Obrigado! Seus dados foram registrados. Nossa equipe poderá continuar o atendimento por aqui.' };
  }
  next.step = 'name'; return { state: next, reply: 'Como posso chamar você?' };
}
export function isWithinBusinessHours(date, hours, timezone = 'America/Sao_Paulo') {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  const days = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };
  const minute = Number(map.hour) * 60 + Number(map.minute);
  const toMinute = v => Number(v.slice(0, 2)) * 60 + Number(v.slice(3));
  return hours.days.includes(days[map.weekday]) && minute >= toMinute(hours.start) && minute < toMinute(hours.end);
}
export function allowMessage(conversation, now = Date.now(), limit = 8, windowMs = 60000) {
  return !(conversation.last_message_at && now - conversation.last_message_at < windowMs && conversation.message_count >= limit);
}
