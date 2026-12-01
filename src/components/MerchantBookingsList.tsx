"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { MessageSquare, Users } from "lucide-react";
import BookingMessagesModal, {
  type MerchantBookingItem,
} from "@/components/BookingMessagesModal";
import { useI18n } from "@/components/I18nProvider";

interface MerchantBookingsListProps {
  initialBookings: MerchantBookingItem[];
  businessName: string;
  initialOpenBookingId?: string | null;
}

export default function MerchantBookingsList({
  initialBookings,
  businessName,
  initialOpenBookingId = null,
}: MerchantBookingsListProps) {
  const { messages: t, dateLocale } = useI18n();
  const [selectedBooking, setSelectedBooking] = useState<MerchantBookingItem | null>(() => {
    if (!initialOpenBookingId) return null;
    return initialBookings.find((b) => b.id === initialOpenBookingId) ?? null;
  });
  const [sentDeltas, setSentDeltas] = useState<Record<string, number>>({});
  const [repliedByMerchant, setRepliedByMerchant] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!initialOpenBookingId) return;
    if (initialBookings.some((b) => b.id === initialOpenBookingId)) return;

    let active = true;
    fetch(`/api/dashboard/bookings/${initialOpenBookingId}/messages`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.booking) {
          setSelectedBooking(data.booking);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [initialOpenBookingId, initialBookings]);

  function handleMessageSent(bookingId: string) {
    setSentDeltas((prev) => ({
      ...prev,
      [bookingId]: (prev[bookingId] ?? 0) + 1,
    }));
    setRepliedByMerchant((prev) => ({ ...prev, [bookingId]: true }));
  }

  return (
    <>
      <div className="divide-y divide-orange-50">
        {initialBookings.map((booking) => {
          const msgCount =
            (booking._count?.messages ?? 0) + (sentDeltas[booking.id] ?? 0);
          const hasClientReply =
            booking.lastMessageSender === "client" && !repliedByMerchant[booking.id];

          return (
            <div
              key={booking.id}
              className="px-5 py-4 hover:bg-orange-50/40 transition space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Users className="w-4 h-4 text-orange-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">
                      {booking.clientName || t.common.anonymousClient}
                    </p>
                    {booking.clientPhone && (
                      <p className="text-xs text-gray-400">{booking.clientPhone}</p>
                    )}
                    {booking.message && (
                      <p className="text-xs text-gray-400 italic truncate max-w-[210px] sm:max-w-xs">
                        &quot;{booking.message}&quot;
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-700">
                    {format(new Date(booking.date), t.common.dateShortFormat, {
                      locale: dateLocale,
                    })}
                  </p>
                  <p className="text-xs text-orange-500 font-medium">
                    {booking.timeSlot.startTime} — {booking.timeSlot.endTime}
                  </p>
                  <span
                    className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                      booking.status === "CONFIRMED"
                        ? "bg-green-100 text-green-600"
                        : booking.status === "CANCELLED"
                        ? "bg-red-100 text-red-500"
                        : "bg-orange-100 text-orange-600"
                    }`}
                  >
                    {booking.status === "CONFIRMED"
                      ? t.common.statusConfirmed
                      : booking.status === "CANCELLED"
                      ? t.common.statusCancelled
                      : t.common.statusPending}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedBooking(booking)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1.5 rounded-xl transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  {t.dashboard.sendMessageBtn}
                  {msgCount > 0 && (
                    <span className="bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                      {msgCount}
                    </span>
                  )}
                  {hasClientReply && (
                    <span
                      className="w-2 h-2 rounded-full bg-green-500"
                      title={t.dashboard.newClientReplyTitle}
                    />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <BookingMessagesModal
        booking={selectedBooking}
        businessName={businessName}
        onClose={() => setSelectedBooking(null)}
        onMessageSent={handleMessageSent}
      />
    </>
  );
}
