import { prisma } from "./prisma";
import { sendPushNotification, PushSubscriptionData } from "./push-notifications";

export async function runReminderCheck() {
  const now = new Date();
  const windowStart = new Date(now.getTime() + 29 * 60 * 1000);
  const windowEnd   = new Date(now.getTime() + 31 * 60 * 1000);

  const upcoming = await prisma.booking.findMany({
    where: {
      date: { gte: windowStart, lte: windowEnd },
      status: { not: "CANCELLED" },
      reminderSent: false,
    },
    include: {
      business: { include: { user: true } },
      timeSlot: true,
    },
  });

  for (const booking of upcoming) {
    const { user } = booking.business;
    if (!user.pushSubscription) continue;

    const sub = JSON.parse(user.pushSubscription) as PushSubscriptionData;
    const clientName = booking.clientName || "Cliente";

    const result = await sendPushNotification({
      subscription: sub,
      title: "⏰ Lembrete de Agendamento",
      body: `${clientName} tem um agendamento em 30 minutos (${booking.timeSlot.startTime})`,
      data: { bookingId: booking.id, type: "reminder" },
    });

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

  if (upcoming.length > 0) {
    console.log(`[Reminder] ${upcoming.length} lembrete(s) enviado(s)`);
  }
}
