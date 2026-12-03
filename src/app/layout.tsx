import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { Providers } from "@/components/Providers";
import GlobalAdBanner from "@/components/GlobalAdBanner";
import { getRequestLocale } from "@/lib/i18n/server";
import { getMessages } from "@/lib/i18n/dictionaries";
import { getHtmlLang } from "@/lib/i18n/types";

const inter = Inter({ subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);

  return {
    title: messages.meta.title,
    description: messages.meta.description,
    keywords: ["agendamento", "agenda online", "booking", "rendez-vous", "citas", "prenotazioni"],
    manifest: "/manifest.json",
  };
}

export const viewport = {
  themeColor: "#ff8c42",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getRequestLocale();

  return (
    <html lang={getHtmlLang(locale)}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`${inter.className} bg-orange-50 text-gray-800 antialiased min-h-screen`}>
        <Providers initialLocale={locale}>
          {children}
          <GlobalAdBanner />
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: "#ff8c42",
                color: "#fff",
                borderRadius: "12px",
                fontWeight: "500",
              },
              success: {
                iconTheme: { primary: "#fff", secondary: "#ff8c42" },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
