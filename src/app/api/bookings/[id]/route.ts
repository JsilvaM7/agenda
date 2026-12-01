import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildBookingMessageThread } from "@/lib/booking-messages";

// GET /api/bookings/[id] — página de acompanhamento e chat do cliente
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        business: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            category: true,
            phone: true,
          },
        },
        timeSlot: {
          select: { startTime: true, endTime: true },
        },
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      id: booking.id,
      date: booking.date.toISOString(),
      clientName: booking.clientName,
      status: booking.status,
      hasClientPush: Boolean(booking.clientPushSubscription),
      business: booking.business,
      timeSlot: booking.timeSlot,
      messages: buildBookingMessageThread(booking, booking.messages),
    });
  } catch (error) {
    console.error("Erro ao carregar agendamento:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
