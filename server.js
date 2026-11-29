// server.js — Servidor customizado Next.js com scheduler interno
const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");

const dev  = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT || "3000", 10);
const app  = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(async () => {
  // ── Inicia o scheduler de lembretes (30 min antes) ──
  async function runReminderCheck() {
    try {
      const { PrismaClient } = require("@prisma/client");
      const prisma = new PrismaClient();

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

        const sub = JSON.parse(user.pushSubscription);
        const clientName = booking.clientName || "Cliente";

        try {
          const webpush = require("web-push");
          webpush.setVapidDetails(
            `mailto:${process.env.VAPID_EMAIL || "admin@agenda-e-dolphin.com"}`,
            process.env.VAPID_PUBLIC_KEY,
            process.env.VAPID_PRIVATE_KEY
          );
          await webpush.sendNotification(
            sub,
            JSON.stringify({
              title: "⏰ Lembrete de Agendamento",
              body: `${clientName} tem um agendamento em 30 minutos (${booking.timeSlot.startTime})`,
              icon: "/icon-192.png",
              data: { bookingId: booking.id, type: "reminder" },
            })
          );
          console.log(`[Reminder] Enviado para: ${user.id}`);
        } catch (pushErr) {
          if (pushErr.statusCode === 410 || pushErr.statusCode === 404) {
            await prisma.user.update({
              where: { id: user.id },
              data: { pushSubscription: null },
            });
          }
          console.error("[Reminder] Push error:", pushErr.message);
        }

        await prisma.booking.update({
          where: { id: booking.id },
          data: { reminderSent: true },
        });
      }

      if (upcoming.length > 0) {
        console.log(`[Reminder] ${upcoming.length} lembrete(s) processado(s)`);
      }

      await prisma.$disconnect();
    } catch (err) {
      console.error("[Reminder] Erro:", err.message);
    }
  }

  // Roda a cada 60 segundos
  setInterval(runReminderCheck, 60 * 1000);
  console.log("✅ Scheduler de lembretes iniciado (60s)");

  // ── Servidor HTTP ──
  createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  }).listen(port, () => {
    console.log(`✅ Servidor rodando na porta ${port}`);
  });
});
