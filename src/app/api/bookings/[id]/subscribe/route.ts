import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseAcceptLanguage } from "@/lib/i18n/types";
import { getMessages } from "@/lib/i18n/dictionaries";

// GET /api/bookings/[id]/subscribe — chave VAPID pública + status de inscrição do agendamento
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      select: { clientPushSubscription: true },
    });
    if (!booking) {
      return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 });
    }
    return NextResponse.json({
      publicKey: process.env.VAPID_PUBLIC_KEY || "",
      subscribed: Boolean(booking.clientPushSubscription),
    });
  } catch {
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// POST /api/bookings/[id]/subscribe — salva a push subscription do cliente no agendamento
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const messages = getMessages(parseAcceptLanguage(req.headers.get("accept-language")));
  try {
    const { id } = await context.params;
    const subscription = await req.json();

    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return NextResponse.json({ error: messages.push.invalidSub }, { status: 400 });
    }

    const existing = await prisma.booking.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: messages.common.notFound }, { status: 404 });
    }

    await prisma.booking.update({
      where: { id },
      data: { clientPushSubscription: JSON.stringify(subscription) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao salvar subscription do cliente:", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// DELETE /api/bookings/[id]/subscribe — remove notificação do cliente neste agendamento
export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.booking.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 });
    }

    await prisma.booking.update({
      where: { id },
      data: { clientPushSubscription: null },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
