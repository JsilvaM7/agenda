import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import {
  Calendar,
  Clock,
  Users,
  ExternalLink,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  XCircle,
  Info,
  Bell,
} from "lucide-react";
import Link from "next/link";
import { format, startOfMonth, endOfMonth } from "date-fns";
import CopyLinkButton from "@/components/CopyLinkButton";
import PushNotificationManager from "@/components/PushNotificationManager";
import MerchantBookingsList from "@/components/MerchantBookingsList";
import type { MerchantBookingItem } from "@/components/BookingMessagesModal";
import {
  calculateBookingsAmountCents,
  formatCurrencyForLocale,
  getUnitBookingPriceFormatted,
} from "@/lib/pricing";
import { getRequestLocale } from "@/lib/i18n/server";
import { getMessages } from "@/lib/i18n/dictionaries";
import { formatMsg, getDateFnsLocale } from "@/lib/i18n/types";

export default async function DashboardPage() {
  const [session, locale] = await Promise.all([
    getServerSession(authOptions),
    getRequestLocale(),
  ]);
  const messages = getMessages(locale);
  const dateLocale = getDateFnsLocale(locale);
  const userId = (session!.user as { id: string }).id;

  const business = await prisma.business.findUnique({
    where: { userId },
    include: {
      bookings: {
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
        take: 10,
      },
      invoices: {
        orderBy: { createdAt: "desc" },
        take: 6,
      },
    },
  });

  if (!business) redirect("/login");

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const thisMonthBookings = await prisma.booking.count({
    where: {
      businessId: business.id,
      status: "CONFIRMED",
      date: { gte: monthStart, lte: monthEnd },
    },
  });

  const totalBookings = await prisma.booking.count({
    where: { businessId: business.id },
  });

  const currentInvoice = business.invoices.find(
    (inv) => inv.month === now.getMonth() + 1 && inv.year === now.getFullYear()
  );

  const overdueInvoice = business.invoices.find(
    (inv) => inv.status === "OVERDUE"
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayBookings = business.bookings.filter((b) => {
    const d = new Date(b.date);
    return d >= today && d < tomorrow && b.status !== "CANCELLED";
  }).length;

  const upcoming = business.bookings.filter(
    (b) => new Date(b.date) >= today && b.status !== "CANCELLED"
  ).length;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://agenda-e-dolphin.com";
  const publicLink = `${baseUrl}/b/${business.slug}`;

  const recentBookings: MerchantBookingItem[] = business.bookings.slice(0, 8).map((b) => ({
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
    lastMessageSender: b.messages?.[0]?.sender ?? null,
  }));

  const stats = [
    {
      icon: <Calendar className="w-5 h-5 text-orange-500" />,
      label: messages.dashboard.statTotal,
      value: totalBookings,
      bg: "bg-orange-50",
    },
    {
      icon: <Clock className="w-5 h-5 text-blue-500" />,
      label: messages.dashboard.statToday,
      value: todayBookings,
      bg: "bg-blue-50",
    },
    {
      icon: <TrendingUp className="w-5 h-5 text-green-500" />,
      label: messages.dashboard.statUpcoming,
      value: upcoming,
      bg: "bg-green-50",
    },
    {
      icon: <Users className="w-5 h-5 text-purple-500" />,
      label: messages.dashboard.statThisMonth,
      value: thisMonthBookings,
      bg: "bg-purple-50",
    },
  ];

  const firstName = session!.user!.name?.split(" ")[0] || business.name;
  const unitPriceFormatted = getUnitBookingPriceFormatted(locale);

  return (
    <div className="animate-fade-in space-y-6">

      {/* ====================== BANNER CONTA SUSPENSA ====================== */}
      {business.suspended && (
        <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-5 flex items-start gap-4">
          <XCircle className="w-8 h-8 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-red-700 text-lg">{messages.dashboard.suspendedTitle}</p>
            <p className="text-red-600 text-sm mt-1">{messages.dashboard.suspendedLine1}</p>
            <p className="text-red-500 text-sm mt-2">{messages.dashboard.suspendedLine2}</p>
          </div>
        </div>
      )}

      {/* ====================== BANNER FATURA VENCIDA ====================== */}
      {overdueInvoice && !business.suspended && (
        <div className="bg-orange-50 border-2 border-orange-300 rounded-2xl p-5 flex items-start gap-4">
          <AlertCircle className="w-7 h-7 text-orange-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-orange-700">{messages.dashboard.overdueTitle}</p>
            <p className="text-orange-600 text-sm mt-1">
              {formatMsg(messages.dashboard.overdueDetail, {
                amount: formatCurrencyForLocale(
                  locale === "pt"
                    ? overdueInvoice.amountCents
                    : calculateBookingsAmountCents(overdueInvoice.bookingCount, locale),
                  locale
                ),
                count: overdueInvoice.bookingCount,
                month: format(
                  new Date(overdueInvoice.year, overdueInvoice.month - 1),
                  messages.common.monthSlashYearFormat,
                  { locale: dateLocale }
                ),
              })}
            </p>
            <p className="text-orange-500 text-sm mt-1">{messages.dashboard.overdueWarning}</p>
            <p className="text-orange-500 text-sm mt-1 font-medium">{messages.dashboard.contactEmail}</p>
          </div>
        </div>
      )}

      {/* ====================== CARD DE FATURAMENTO DO MÊS ====================== */}
      <div className="bg-white rounded-2xl border border-orange-100 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-orange-400 to-orange-500 px-6 py-4 flex items-center gap-3">
          <Info className="w-5 h-5 text-white/80 flex-shrink-0" />
          <div>
            <p className="text-white font-bold">{messages.dashboard.billingTitle}</p>
            <p className="text-orange-100 text-xs">
              {formatMsg(messages.dashboard.billingSubtitle, { price: unitPriceFormatted })}
            </p>
          </div>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Mês atual */}
            <div className="bg-orange-50 rounded-xl p-4 border border-orange-100">
              <p className="text-xs text-orange-500 font-semibold uppercase tracking-wide mb-1">
                {format(now, messages.common.monthYearFormat, { locale: dateLocale })}
              </p>
              <p className="text-3xl font-extrabold text-gray-800">{thisMonthBookings}</p>
              <p className="text-sm text-gray-500 mt-0.5">{messages.dashboard.bookingsUnit}</p>
              <div className="mt-3 pt-3 border-t border-orange-100">
                <p className="text-xs text-gray-400">{messages.dashboard.estimatedValue}</p>
                <p className="text-xl font-bold text-orange-500">
                  {formatCurrencyForLocale(
                    calculateBookingsAmountCents(thisMonthBookings, locale),
                    locale
                  )}
                </p>
              </div>
            </div>

            {/* Status da fatura atual */}
            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                {messages.dashboard.invoiceStatusTitle}
              </p>
              {currentInvoice ? (
                <>
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold mt-1 ${
                      currentInvoice.status === "PAID"
                        ? "bg-green-100 text-green-700"
                        : currentInvoice.status === "OVERDUE"
                        ? "bg-red-100 text-red-600"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {currentInvoice.status === "PAID" ? (
                      <><CheckCircle className="w-4 h-4" /> {messages.dashboard.invoicePaid}</>
                    ) : currentInvoice.status === "OVERDUE" ? (
                      <><XCircle className="w-4 h-4" /> {messages.dashboard.invoiceOverdue}</>
                    ) : (
                      <><AlertCircle className="w-4 h-4" /> {messages.dashboard.invoicePending}</>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    {messages.dashboard.dueOn}{" "}
                    {format(new Date(currentInvoice.dueDate), messages.common.dateShortFormat, {
                      locale: dateLocale,
                    })}
                  </p>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold mt-1 bg-green-100 text-green-700">
                    <CheckCircle className="w-4 h-4" /> {messages.dashboard.upToDate}
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{messages.dashboard.generatedEndOfMonth}</p>
                </>
              )}
            </div>

            {/* Regras */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-3">
                {messages.dashboard.howItWorks}
              </p>
              <ul className="space-y-2 text-xs text-gray-500">
                <li className="flex items-start gap-2">
                  <span className="text-orange-400 font-bold flex-shrink-0">
                    {unitPriceFormatted}
                  </span>
                  {messages.dashboard.rulePerBooking}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-400 font-bold flex-shrink-0">📅</span>
                  {messages.dashboard.ruleEndOfMonth}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-400 font-bold flex-shrink-0">💳</span>
                  {messages.dashboard.rulePaymentMethod}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-400 font-bold flex-shrink-0">⛔</span>
                  {messages.dashboard.ruleNoPayment}
                </li>
              </ul>
              <a
                href="mailto:suporte@agenda-e-dolphin.com"
                className="mt-3 text-xs text-orange-500 font-medium hover:text-orange-600 block"
              >
                suporte@agenda-e-dolphin.com →
              </a>
            </div>
          </div>

          {/* Histórico de faturas */}
          {business.invoices.length > 0 && (
            <div className="mt-5 pt-5 border-t border-gray-100">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">
                {messages.dashboard.invoiceHistory}
              </p>
              <div className="space-y-2">
                {business.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between py-2 px-3 rounded-xl bg-gray-50 border border-gray-100"
                  >
                    <div>
                      <span className="text-sm font-semibold text-gray-700">
                        {format(new Date(inv.year, inv.month - 1), messages.common.monthYearFormat, {
                          locale: dateLocale,
                        })}
                      </span>
                      <span className="text-xs text-gray-400 ml-2">
                        {inv.bookingCount} {messages.dashboard.bookingsUnit}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-gray-700">
                        {formatCurrencyForLocale(
                          locale === "pt"
                            ? inv.amountCents
                            : calculateBookingsAmountCents(inv.bookingCount, locale),
                          locale
                        )}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          inv.status === "PAID"
                            ? "bg-green-100 text-green-600"
                            : inv.status === "OVERDUE"
                            ? "bg-red-100 text-red-600"
                            : "bg-yellow-100 text-yellow-600"
                        }`}
                      >
                        {inv.status === "PAID"
                          ? `✓ ${messages.dashboard.invoicePaid}`
                          : inv.status === "OVERDUE"
                          ? messages.dashboard.invoiceOverdue
                          : messages.dashboard.invoicePending}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ====================== BOAS VINDAS + LINK ====================== */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {formatMsg(messages.dashboard.greeting, { name: firstName })}
          </h1>
          <p className="text-gray-400 mt-1 text-sm">
            {messages.dashboard.overviewOf}{" "}
            <span className="font-semibold text-orange-500">{business.name}</span>
          </p>
        </div>
        <Link
          href={`/b/${business.slug}`}
          target="_blank"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-400 to-orange-500 text-white font-semibold px-5 py-2.5 rounded-xl hover:from-orange-500 hover:to-orange-600 transition shadow-md shadow-orange-200 text-sm"
        >
          <ExternalLink className="w-4 h-4" />
          {messages.dashboard.viewMyPage}
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-orange-100 p-5 shadow-sm hover:shadow-md transition"
          >
            <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center mb-3`}>
              {s.icon}
            </div>
            <p className="text-2xl font-bold text-gray-800">{s.value}</p>
            <p className="text-xs text-gray-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Link da agenda */}
      <div className="bg-gradient-to-r from-orange-400 to-orange-500 rounded-2xl p-5 text-white shadow-lg shadow-orange-200">
        <p className="text-sm font-medium text-orange-100 mb-2">
          {messages.dashboard.shareLinkTitle}
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <code className="bg-white/20 px-3 py-1.5 rounded-xl text-sm font-mono break-all flex-1">
            {publicLink}
          </code>
          <CopyLinkButton link={publicLink} />
        </div>
      </div>

      {/* Notificações push (100% próprio, sem Firebase) */}
      <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-3">
          <Bell className="w-5 h-5 text-orange-400" />
          <h2 className="font-bold text-gray-800">{messages.dashboard.mobileNotifTitle}</h2>
        </div>
        <p className="text-sm text-gray-400 mb-4">{messages.dashboard.mobileNotifDesc}</p>
        <PushNotificationManager />
      </div>

      {/* Agendamentos recentes */}
      <div className="bg-white rounded-2xl border border-orange-100 shadow-sm">
        <div className="p-5 border-b border-orange-50 flex items-center justify-between">
          <h2 className="font-bold text-gray-800">{messages.dashboard.recentBookingsTitle}</h2>
          <Link
            href="/dashboard/bookings"
            className="text-orange-500 text-sm font-medium hover:text-orange-600"
          >
            {messages.dashboard.viewAllLink}
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="p-10 text-center">
            <Calendar className="w-12 h-12 text-orange-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">{messages.dashboard.noBookingsTitle}</p>
            <p className="text-gray-400 text-sm mt-1">{messages.dashboard.noBookingsDesc}</p>
          </div>
        ) : (
          <MerchantBookingsList
            initialBookings={recentBookings}
            businessName={business.name}
          />
        )}
      </div>
    </div>
  );
}
