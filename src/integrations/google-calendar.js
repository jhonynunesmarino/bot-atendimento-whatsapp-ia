/** Scaffold OAuth Google Calendar. Persistência SQLite continua sendo a fonte local. */
export function createGoogleCalendarAdapter({ enabled = false } = {}) {
  return {
    enabled,
    async createEvent(_appointment) {
      if (!enabled) return { synced: false, reason: 'Google Calendar não configurado; registro salvo localmente.' };
      throw new Error('OAuth e sincronização ainda não implementados. Consulte docs/INTEGRATIONS.md.');
    }
  };
}
