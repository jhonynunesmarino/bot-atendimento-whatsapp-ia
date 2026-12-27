# Integrações — estado e próximos passos

## Meta WhatsApp Cloud API
Baileys é o canal demonstrativo não oficial. Para produção, prefira a WhatsApp Business Platform (Cloud API), que exige Meta Business, número registrado, token, phone_number_id, webhook HTTPS e validação de assinatura. src/integrations/cloud-api.js é somente um scaffold: não implementa envio nem webhook. Implemente Graph API, validação de webhook e política de templates/janelas antes do uso.

## Google Calendar
src/integrations/google-calendar.js é um adaptador inicial. OAuth, refresh token, criação/atualização de eventos, tratamento de fuso e reconciliação ainda precisam ser implementados. SQLite continua sendo a fonte local; pedidos ficam pendentes, sem bloqueio real de disponibilidade.

## Segurança e produção
- Proteja auth_info/ como credencial; não compartilhe nem versione.
- Use HTTPS, proxy reverso, firewall e ADMIN_TOKEN forte.
- Implemente consentimento, aviso de privacidade, retenção/exclusão e controles LGPD.
- Rate-limit é local e simples; para múltiplas instâncias, use Redis/armazenamento compartilhado.
