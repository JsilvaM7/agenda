import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { Users, ExternalLink, ChevronRight } from "lucide-react";
import { getRequestLocale } from "@/lib/i18n/server";
import { getMessages } from "@/lib/i18n/dictionaries";
import { formatMsg, getDateFnsLocale } from "@/lib/i18n/types";

export default async function AdminPage() {
  const [session, locale] = await Promise.all([
    getServerSession(authOptions),
    getRequestLocale(),
  ]);
  if (!session || (session.user as { role?: string }).role !== "admin") {
    redirect("/admin/login");
  }
  const messages = getMessages(locale);
  const dateLocale = getDateFnsLocale(locale);

  const businesses = await prisma.business.findMany({
    include: {
      user: { select: { name: true, email: true, createdAt: true } },
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const totalBookings = await prisma.booking.count();
  const totalUsers = await prisma.user.count();

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{messages.admin.panelTitle}</h1>
          <p className="text-gray-400 text-sm mt-1">{messages.admin.panelSubtitle}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: messages.admin.statMerchants, value: totalUsers, icon: "🏪" },
          { label: messages.admin.statTotalBookings, value: totalBookings, icon: "📅" },
          {
            label: messages.admin.statActiveBusinesses,
            value: businesses.filter((b) => b.active).length,
            icon: "✅",
          },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="text-2xl mb-1">{s.icon}</div>
            <p className="text-2xl font-bold text-gray-800">{s.value}</p>
            <p className="text-xs text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Lista de comerciantes */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-bold text-gray-700 flex items-center gap-2">
            <Users className="w-5 h-5 text-orange-500" /> {messages.admin.registeredMerchants}
          </h2>
        </div>
        <div className="divide-y divide-gray-50">
          {businesses.map((biz) => (
            <div key={biz.id} className="px-5 py-4 flex items-center gap-4 hover:bg-gray-50 transition">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-gray-800">{biz.name}</p>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      biz.active ? "bg-green-100 text-green-600" : "bg-red-100 text-red-500"
                    }`}
                  >
                    {biz.active ? messages.common.statusActive : messages.common.statusInactive}
                  </span>
                  {biz.category && (
                    <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full">
                      {biz.category}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-400 mt-0.5">{biz.user.email}</p>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                  <span>
                    📅 {formatMsg(messages.admin.bookingsCount, { count: biz._count.bookings })}
                  </span>
                  <span>
                    {formatMsg(messages.admin.sinceDate, {
                      date: format(new Date(biz.user.createdAt), messages.common.dateShortFormat, {
                        locale: dateLocale,
                      }),
                    })}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Link
                  href={`/b/${biz.slug}`}
                  target="_blank"
                  className="p-2 rounded-xl text-gray-400 hover:text-orange-500 hover:bg-orange-50 transition"
                  title={messages.admin.viewPublicPage}
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
                <Link
                  href={`/admin/merchant/${biz.id}`}
                  className="flex items-center gap-1 bg-orange-50 text-orange-600 font-semibold text-sm px-3 py-2 rounded-xl hover:bg-orange-100 transition"
                >
                  {messages.admin.details} <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
