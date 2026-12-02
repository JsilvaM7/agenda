import cron from "node-cron";
import { prisma } from "./prisma";
import { sendPushNotification, PushSubscriptionData } from "./push-notifications";

let isSchedulerRunning = false;

export function startReminderScheduler() {
  if (isSchedulerRunning) return;
  isSchedulerRunning = true;

  // ── Lembrete 30min antes ── roda a cada minuto
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();
      const thirtyFromNow = new Date(now.getTime() + 30 * 60 * 1000);
      const windowStart = new Date(thirtyFromNow.getTime() - 60 * 1000);
      const windowEnd = new Date(thirtyFromNow.getTime() + 60 * 1000);

      const upcoming = await prisma.booking.findMany({
        where: {
          date: { gte: windowStart, lte: windowEnd },
          status: { not: "CANCELLED" },
          reminderSent: false,
        },
        include: { business: { include: { user: true } }, timeSlot: true },
      });

      for (const booking of upcoming) {
        const { user } = booking.business;
        if (!user.pushSubscription) continue;

        const clientName = booking.clientName || "Cliente";
        const sub = JSON.parse(user.pushSubscription) as PushSubscriptionData;

        const result = await sendPushNotification({
          subscription: sub,
          title: "⏰ Lembrete de Agendamento",
          body: `${clientName} tem um agendamento em 30 minutos (${booking.timeSlot.startTime})`,
          data: { bookingId: booking.id, type: "reminder" },
        });

        // Remove subscription expirada do banco
        if (!result.success && result.reason === "subscription_expired") {
          await prisma.user.update({
            where: { id: user.id },
            data: { pushSubscription: null },
          });
        }

        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminderSent: true },
        });
      }
    } catch (err) {
      console.error("[Scheduler] Erro no lembrete:", err);
    }
  });

  console.log("✅ Agendador de lembretes iniciado (app gratuito — sem faturamento)");
}
