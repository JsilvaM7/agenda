import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { dispatchPushWithCleanup } from "@/lib/push-notifications";
import { buildBookingMessageThread, parseMessageContent } from "@/lib/booking-messages";
import { parseAcceptLanguage } from "@/lib/i18n/types";
import { getMessages } from "@/lib/i18n/dictionaries";

// GET /api/bookings/[id]/messages
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      select: {
        id: true,
        message: true,
        createdAt: true,
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      messages: buildBookingMessageThread(booking, booking.messages),
    });
  } catch (error) {
    console.error("Erro ao listar mensagens:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// POST /api/bookings/[id]/messages — cliente envia mensagem para o comerciante
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const messages = getMessages(parseAcceptLanguage(req.headers.get("accept-language")));
  try {
    const { id } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        business: { include: { user: true } },
        timeSlot: { select: { startTime: true } },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: messages.common.notFound }, { status: 404 });
    }

    const body = await req.json();
    const parsed = parseMessageContent(body?.content, messages);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const created = await prisma.bookingMessage.create({
      data: {
        bookingId: booking.id,
        sender: "client",
        content: parsed.content,
      },
    });

    const senderName = booking.clientName || "Cliente";
    const merchantNotified = await dispatchPushWithCleanup({
      subscriptionJson: booking.business.user.pushSubscription,
      title: `💬 Mensagem de ${senderName}`,
      body: `${parsed.content.slice(0, 120)} (${booking.timeSlot.startTime})`,
      data: {
        bookingId: booking.id,
        type: "client_message",
        url: `/dashboard/bookings?booking=${booking.id}`,
      },
      onExpired: async () => {
        await prisma.user.update({
          where: { id: booking.business.user.id },
          data: { pushSubscription: null },
        });
      },
    });

    return NextResponse.json({
      message: {
        id: created.id,
        bookingId: created.bookingId,
        sender: "client" as const,
        content: created.content,
        createdAt: created.createdAt.toISOString(),
      },
      merchantNotified,
    });
  } catch (error) {
    console.error("Erro ao enviar mensagem do cliente:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
