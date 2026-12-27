import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createDatabase(filename = './data/bot.sqlite') {
  if (filename !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT NOT NULL, name TEXT NOT NULL,
      service TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(date, time, status)
    );
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT NOT NULL UNIQUE, name TEXT,
      service TEXT, preferred_date TEXT, contact_preference TEXT,
      status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS conversations (
      phone TEXT PRIMARY KEY, state TEXT NOT NULL DEFAULT '{}', paused INTEGER NOT NULL DEFAULT 0,
      last_message_at INTEGER, message_count INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS message_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT NOT NULL, direction TEXT NOT NULL,
      message TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  return db;
}
export class Repository {
  constructor(db) { this.db = db; }
  getConversation(phone) { return this.db.prepare('SELECT * FROM conversations WHERE phone = ?').get(phone) || { phone, state: '{}', paused: 0, last_message_at: null, message_count: 0 }; }
  saveConversation(phone, state, paused = false) {
    this.db.prepare('INSERT INTO conversations(phone,state,paused) VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET state=excluded.state, paused=excluded.paused').run(phone, JSON.stringify(state), paused ? 1 : 0);
  }
  pauseConversation(phone, paused = true) {
    this.db.prepare('INSERT INTO conversations(phone,paused) VALUES(?,?) ON CONFLICT(phone) DO UPDATE SET paused=excluded.paused').run(phone, paused ? 1 : 0);
  }
  touchMessage(phone, timestamp = Date.now()) {
    this.db.prepare('INSERT INTO conversations(phone,last_message_at,message_count) VALUES(?,?,1) ON CONFLICT(phone) DO UPDATE SET last_message_at=excluded.last_message_at,message_count=conversations.message_count+1').run(phone, timestamp);
  }
  log(phone, direction, message) { this.db.prepare('INSERT INTO message_logs(phone,direction,message) VALUES(?,?,?)').run(phone, direction, String(message).slice(0, 2000)); }
  createAppointment(data) { return Number(this.db.prepare('INSERT INTO appointments(phone,name,service,date,time) VALUES(@phone,@name,@service,@date,@time)').run(data).lastInsertRowid); }
  listAppointments() { return this.db.prepare('SELECT * FROM appointments ORDER BY date,time').all(); }
  upsertLead(phone, fields) {
    this.db.prepare('INSERT INTO leads(phone,name,service,preferred_date,contact_preference) VALUES(@phone,@name,@service,@preferred_date,@contact_preference) ON CONFLICT(phone) DO UPDATE SET name=COALESCE(excluded.name,leads.name),service=COALESCE(excluded.service,leads.service),preferred_date=COALESCE(excluded.preferred_date,leads.preferred_date),contact_preference=COALESCE(excluded.contact_preference,leads.contact_preference),updated_at=CURRENT_TIMESTAMP').run({ phone, name: null, service: null, preferred_date: null, contact_preference: null, ...fields });
  }
  listLeads() { return this.db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all(); }
}
