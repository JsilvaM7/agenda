// instrumentation.ts — scheduler desabilitado temporariamente
// O lembrete de 30min será feito via endpoint /api/cron/reminders
export async function register() {
  // desabilitado para evitar crash no startup com node-cron
}
