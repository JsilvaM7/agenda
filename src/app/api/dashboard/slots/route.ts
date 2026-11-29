import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Gera todos os possíveis slots (7 dias, 24h, intervalo 30min)
function getAllPossibleSlots() {
  const slots = [];
  for (let day = 0; day <= 6; day++) {
    for (let hour = 0; hour < 24; hour++) {
      for (const min of [0, 30]) {
        const start = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
        const endMin = min + 30 >= 60 ? 0 : min + 30;
        const endHour = min + 30 >= 60 ? (hour + 1) % 24 : hour;
        const end = `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;
        slots.push({ dayOfWeek: day, startTime: start, endTime: end });
      }
    }
  }
  return slots;
}

// GET /api/dashboard/slots
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "merchant") {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const business = await prisma.business.findUnique({ where: { userId } });
    if (!business) return NextResponse.json([]);

    // Verifica se faltam slots (ex: negócio antigo sem Sáb/Dom ou sem 24h)
    const existingSlots = await prisma.timeSlot.findMany({
      where: { businessId: business.id },
    });
    const existingKeys = new Set(existingSlots.map((s) => `${s.dayOfWeek}-${s.startTime}`));
    const allPossible = getAllPossibleSlots();
    const missing = allPossible.filter((s) => !existingKeys.has(`${s.dayOfWeek}-${s.startTime}`));

    // Cria os slots faltantes (ativos por padrão)
    if (missing.length > 0) {
      await prisma.timeSlot.createMany({
        data: missing.map((s) => ({
          ...s,
          active: true,
          duration: 30,
          businessId: business.id,
        })),
      });
    }

    const slots = await prisma.timeSlot.findMany({
      where: { businessId: business.id },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
    return NextResponse.json(slots);
  } catch {
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// PUT /api/dashboard/slots — atualiza quais slots estão ativos
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "merchant") {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { slots } = await req.json();
    const updates = slots.map((slot: { id: string; active: boolean }) =>
      prisma.timeSlot.update({
        where: { id: slot.id },
        data: { active: slot.active },
      })
    );
    await Promise.all(updates);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
