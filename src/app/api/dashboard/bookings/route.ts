import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getMerchantUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/dashboard/bookings — agendamentos do comerciante logado
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = getMerchantUserId(session);
    if (!userId) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = 20;

    const business = await prisma.business.findUnique({
      where: { userId },
    });

    if (!business) {
      return NextResponse.json({ error: "Empresa não encontrada" }, { status: 404 });
    }

    const [rawBookings, total] = await Promise.all([
      prisma.booking.findMany({
        where: { businessId: business.id },
        include: {
          timeSlot: true,
          _count: { select: { messages: true } },
          messages: {
            take: 1,
            orderBy: { createdAt: "desc" },
            select: { sender: true },
          },
        },
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.booking.count({ where: { businessId: business.id } }),
    ]);

    const bookings = rawBookings.map((b) => ({
      id: b.id,
      date: b.date.toISOString(),
      clientName: b.clientName,
      clientPhone: b.clientPhone,
      message: b.message,
      status: b.status,
      hasClientPush: Boolean(b.clientPushSubscription),
      timeSlot: {
        startTime: b.timeSlot.startTime,
        endTime: b.timeSlot.endTime,
      },
      _count: b._count,
      lastMessageSender: b.messages[0]?.sender ?? null,
    }));

    return NextResponse.json({
      bookings,
      businessName: business.name,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Erro ao listar agendamentos:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
