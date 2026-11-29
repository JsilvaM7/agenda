import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPushNotification, PushSubscriptionData } from "@/lib/push-notifications";

// GET /api/cron/reminders
// Deve ser chamado a cada minuto por um serviço externo (cron-job.org, Railway cron, etc.)
// Chave de segurança: ?key=CRON_SECRET
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");

  // Protege o endpoint com uma chave secreta
  if (key !== (process.env.CRON_SECRET ?? "agenda-cron-2024")) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const now = new Date();
    // Janela: agendamentos entre 29 e 31 minutos a partir de agora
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

    let sent = 0;
    let expired = 0;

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

      if (!result.success && result.reason === "subscription_expired") {
        await prisma.user.update({
          where: { id: user.id },
          data: { pushSubscription: null },
        });
        expired++;
      } else {
        sent++;
      }

      // Marca como lembrete enviado independente do resultado
      await prisma.booking.update({
        where: { id: booking.id },
        data: { reminderSent: true },
      });
    }

    return NextResponse.json({
      ok: true,
      checked: upcoming.length,
      sent,
      expired,
      window: { from: windowStart.toISOString(), to: windowEnd.toISOString() },
    });
  } catch (error: any) {
    console.error("[Cron/Reminders]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
