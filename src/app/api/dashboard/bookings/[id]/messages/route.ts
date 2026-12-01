import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getMerchantUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dispatchPushWithCleanup } from "@/lib/push-notifications";
import { buildBookingMessageThread, parseMessageContent } from "@/lib/booking-messages";
import { parseAcceptLanguage } from "@/lib/i18n/types";
import { getMessages } from "@/lib/i18n/dictionaries";

async function findOwnedBooking(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      business: { select: { id: true, name: true, slug: true, userId: true } },
      timeSlot: { select: { startTime: true, endTime: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!booking || booking.business.userId !== userId) {
    return null;
  }
  return booking;
}

// GET /api/dashboard/bookings/[id]/messages
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = getMerchantUserId(session);
    if (!userId) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await context.params;
    const booking = await findOwnedBooking(id, userId);
    if (!booking) {
      return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      booking: {
        id: booking.id,
        date: booking.date.toISOString(),
        clientName: booking.clientName,
        clientPhone: booking.clientPhone,
        status: booking.status,
        hasClientPush: Boolean(booking.clientPushSubscription),
        timeSlot: booking.timeSlot,
        businessName: booking.business.name,
      },
      messages: buildBookingMessageThread(booking, booking.messages),
    });
  } catch (error) {
    console.error("Erro ao buscar mensagens do agendamento:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// POST /api/dashboard/bookings/[id]/messages
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const messages = getMessages(parseAcceptLanguage(req.headers.get("accept-language")));
  try {
    const session = await getServerSession(authOptions);
    const userId = getMerchantUserId(session);
    if (!userId) {
      return NextResponse.json({ error: messages.common.unauthorized }, { status: 401 });
    }

    const { id } = await context.params;
    const booking = await findOwnedBooking(id, userId);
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
        sender: "merchant",
        content: parsed.content,
      },
    });

    const pushSent = await dispatchPushWithCleanup({
      subscriptionJson: booking.clientPushSubscription,
      title: `💬 Mensagem de ${booking.business.name}`,
      body: parsed.content.slice(0, 140),
      data: {
        bookingId: booking.id,
        type: "merchant_message",
        url: `/agendamento/${booking.id}`,
      },
      onExpired: async () => {
        await prisma.booking.update({
          where: { id: booking.id },
          data: { clientPushSubscription: null },
        });
      },
    });

    return NextResponse.json({
      message: {
        id: created.id,
        bookingId: created.bookingId,
        sender: "merchant" as const,
        content: created.content,
        createdAt: created.createdAt.toISOString(),
      },
      pushSent,
    });
  } catch (error) {
    console.error("Erro ao enviar mensagem para o cliente:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
