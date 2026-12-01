import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        identifier: { label: "Nome do serviço", type: "text" },
        password: { label: "Senha", type: "password" },
        isAdmin: { label: "Admin", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) return null;

        // Admin login — compara com env vars (com fallbacks)
        if (credentials.isAdmin === "true") {
          const adminEmail    = (process.env.ADMIN_EMAIL    ?? "admin@agenda.com").trim();
          const adminPassword = (process.env.ADMIN_PASSWORD ?? "admin123").trim();
          const inputEmail    = credentials.identifier.trim().toLowerCase();
          const inputPassword = credentials.password.trim();

          console.log("[Auth] Admin login attempt:", inputEmail, "| env email:", adminEmail);

          if (
            inputEmail    === adminEmail.toLowerCase() &&
            inputPassword === adminPassword
          ) {
            return {
              id: "admin",
              email: adminEmail,
              name: "Administrador",
              role: "admin",
            };
          }
          console.log("[Auth] Admin credentials mismatch");
          return null;
        }

        // Login de comerciante pelo slug (nome do serviço)
        const slug = slugify(credentials.identifier);

        const business = await prisma.business.findUnique({
          where: { slug },
          include: { user: true },
        });

        if (!business) return null;

        const passwordValid = await bcrypt.compare(
          credentials.password,
          business.user.password
        );
        if (!passwordValid) return null;

        if (!business.active) {
          throw new Error("Conta desativada. Entre em contato com o suporte.");
        }

        return {
          id: business.user.id,
          email: business.user.email ?? business.slug,
          name: business.name,
          role: "merchant",
          businessSlug: business.slug,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.businessSlug = (user as any).businessSlug;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).businessSlug = token.businessSlug;
      }
      return session;
    },
  },
};

export interface AgendaSessionUser {
  id?: string;
  role?: string;
  businessSlug?: string;
  name?: string | null;
  email?: string | null;
}

/** Returns the authenticated merchant's user ID or null when unauthorized. */
export function getMerchantUserId(session: { user?: unknown } | null): string | null {
  const user = session?.user as AgendaSessionUser | undefined;
  if (!user || user.role !== "merchant" || !user.id) {
    return null;
  }
  return user.id;
}
