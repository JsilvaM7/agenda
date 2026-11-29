// src/instrumentation.ts
// Executado pelo Next.js na inicialização do servidor Node.js
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startReminderScheduler } = await import("./lib/scheduler");
    startReminderScheduler();
  }
}
