# WhatsApp Atendimento IA — demonstração profissional

Bot demonstrativo para pequenas empresas: WhatsApp via Baileys, base de conhecimento JSON, IA opcional, agendamentos, qualificação de leads e handoff humano.

> **Empresa fictícia:** Studio Aurora Estética. Todos os dados em data/knowledge.json são ilustrativos.

## Recursos
- Pareamento Baileys por QR/código e sessão local.
- FAQ e serviços editáveis em JSON; preços/horários só são informados quando constam na base.
- IA opcional via endpoint OpenAI Chat Completions compatível; fallback local sem chave ou em falha.
- Agendamento guiado (nome, serviço, data, horário e confirmação), salvo como pendente no SQLite.
- Qualificação de leads, handoff por palavra-chave, pausa/retomada, horário comercial, rate-limit e logs.
- Endpoints admin JSON para consultar agendamentos e leads.
- Scaffolds e documentação para Cloud API e Google Calendar.

## Requisitos
Node.js 22.5+ e npm. SQLite usa o módulo integrado node:sqlite.

## Instalação
```bash
git clone https://github.com/jhonynunesmarino/bot-atendimento-whatsapp-ia.git
cd bot-atendimento-whatsapp-ia
npm install
cp .env.example .env
```
Edite .env, informe WHATSAPP_PHONE_NUMBER em formato internacional (somente dígitos) e substitua ADMIN_TOKEN. Comece com AI_ENABLED=false.

```bash
npm test
npm run lint
npm start
```
Escaneie o QR ou use o código impresso para parear. auth_info/ contém credenciais de sessão e nunca deve ser versionado.

## Conversa demonstrativa
```text
Cliente: Quais os horários?
Bot: Atendemos de segunda a sábado, das 09h às 18h. Aos domingos não abrimos.
Cliente: Quanto custa limpeza de pele?
Bot: Limpeza de pele: R$ 120,00 — duração aproximada de 60 minutos.
Cliente: AGENDAR
Bot: Qual é seu nome?
Cliente: Ana
Bot: Qual serviço deseja?
Cliente: Limpeza de pele
Bot: Qual data prefere? AAAA-MM-DD
Cliente: 2027-01-15
Bot: Qual horário prefere? HH:MM
Cliente: 14:30
Bot: Confirma o pedido? Responda SIM ou NÃO.
Cliente: SIM
Bot: Pedido registrado como PENDENTE de confirmação pela equipe.
Cliente: atendente
Bot: Atendimento automático pausado; a equipe continuará a conversa.
```

## Base de conhecimento e IA
Edite data/knowledge.json e reinicie o processo. Configure AI_ENABLED=true, AI_API_KEY, AI_BASE_URL e AI_MODEL no .env para habilitar IA. A chave não deve ser commitada. O modelo recebe a base como contexto e instrução para não inventar dados; LLMs podem falhar, portanto valide respostas antes de produção.

## Administração
- GET /health
- GET /admin/appointments
- GET /admin/leads

```bash
curl -H "Authorization: Bearer SEU_ADMIN_TOKEN" http://localhost:3000/admin/appointments
curl -H "Authorization: Bearer SEU_ADMIN_TOKEN" http://localhost:3000/admin/leads
```
Banco local: data/bot.sqlite. Agendamentos são pedidos pendentes; não há verificação de disponibilidade externa.

## Testes
```bash
npm test
npm run test:coverage
npm run lint
```
Testes usam node:test e SQLite em memória; não exigem WhatsApp ou credenciais.

## Limitações honestas
- Baileys não é API oficial. O scaffold Cloud API não implementa webhook/envio; ver docs/INTEGRATIONS.md.
- Google Calendar tem scaffold, sem OAuth/sincronização implementados.
- Não há painel gráfico; administração via endpoints JSON.
- Sem bloqueio de conflitos em calendário externo ou confirmação automática.
- Rate-limit é simples e local; produção distribuída exige armazenamento compartilhado.
- Implemente HTTPS, gestão segura de credenciais, consentimento, retenção/exclusão e controles LGPD antes de operar com clientes reais.

## Licença
MIT.
