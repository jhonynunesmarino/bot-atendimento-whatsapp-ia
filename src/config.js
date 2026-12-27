import 'dotenv/config';
const number = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
export const config = {
  timezone: process.env.TIMEZONE || 'America/Sao_Paulo',
  phoneNumber: process.env.WHATSAPP_PHONE_NUMBER || '',
  ai: {
    enabled: process.env.AI_ENABLED === 'true' && Boolean(process.env.AI_API_KEY),
    apiKey: process.env.AI_API_KEY || '',
    baseUrl: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    timeoutMs: number(process.env.AI_TIMEOUT_MS, 12000)
  },
  databasePath: process.env.DATABASE_PATH || './data/bot.sqlite',
  adminToken: process.env.ADMIN_TOKEN || '',
  hours: {
    start: process.env.BUSINESS_HOURS_START || '09:00',
    end: process.env.BUSINESS_HOURS_END || '18:00',
    days: (process.env.BUSINESS_DAYS || '1,2,3,4,5,6').split(',').map(Number)
  }
};
