// instrumentation.ts — roda uma vez ao iniciar o servidor Node.js
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { runReminderCheck } = await import("./lib/reminder");

    // Roda a cada 60 segundos usando setInterval nativo (sem node-cron)
    setInterval(async () => {
      try {
        await runReminderCheck();
      } catch (err) {
        console.error("[Reminder] Erro:", err);
      }
    }, 60 * 1000);

    console.log("✅ Scheduler de lembretes iniciado (setInterval 60s)");
  }
}
