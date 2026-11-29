import { NextResponse } from "next/server";

export async function GET() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  return NextResponse.json({
    ADMIN_EMAIL_set: !!adminEmail,
    ADMIN_EMAIL_value: adminEmail ?? "NÃO DEFINIDO",
    ADMIN_PASSWORD_set: !!adminPassword,
    ADMIN_PASSWORD_first3: adminPassword ? adminPassword.substring(0, 3) + "***" : "NÃO DEFINIDO",
    NEXTAUTH_SECRET_set: !!process.env.NEXTAUTH_SECRET,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL ?? "NÃO DEFINIDO",
  });
}
