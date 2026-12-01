import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { parseAcceptLanguage } from "@/lib/i18n/types";
import { getMessages } from "@/lib/i18n/dictionaries";

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function generateDefaultSlots() {
  const slots = [];
  // Todos os 7 dias (0=Dom ... 6=Sáb), formato 24h, intervalos de 30min
  for (let day = 0; day <= 6; day++) {
    for (let hour = 0; hour < 24; hour++) {
      for (const min of [0, 30]) {
        const start = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
        const endMin = min + 30 >= 60 ? 0 : min + 30;
        const endHour = min + 30 >= 60 ? (hour + 1) % 24 : hour;
        const end = `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}`;
        slots.push({ dayOfWeek: day, startTime: start, endTime: end, active: true, duration: 30 });
      }
    }
  }
  return slots;
}

export async function POST(req: NextRequest) {
  const messages = getMessages(parseAcceptLanguage(req.headers.get("accept-language")));
  try {
    const { businessName, password } = await req.json();

    if (!businessName || !password) {
      return NextResponse.json(
        { error: messages.auth.requiredFields },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: messages.auth.passwordMinLength },
        { status: 400 }
      );
    }

    const slug = slugify(businessName);

    if (!slug) {
      return NextResponse.json(
        { error: messages.auth.invalidServiceName },
        { status: 400 }
      );
    }

    // Verifica se slug já existe
    const existingBusiness = await prisma.business.findUnique({ where: { slug } });
    if (existingBusiness) {
      return NextResponse.json(
        { error: messages.auth.serviceNameInUse },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: businessName,
        password: hashedPassword,
        business: {
          create: {
            name: businessName,
            slug,
            timeSlots: {
              create: generateDefaultSlots(),
            },
          },
        },
      },
      include: { business: true },
    });

    return NextResponse.json({ success: true, slug: user.business?.slug });
  } catch (error) {
    console.error("Erro ao criar conta:", error);
    return NextResponse.json({ error: messages.common.internalError }, { status: 500 });
  }
}
