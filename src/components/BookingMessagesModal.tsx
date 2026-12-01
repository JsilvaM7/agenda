"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  Bell,
  Calendar,
  Check,
  Clock,
  Copy,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import BookingChatThread from "@/components/BookingChatThread";
import { useI18n } from "@/components/I18nProvider";
import { formatMsg } from "@/lib/i18n/types";
import { buildWhatsAppUrl, type ChatMessageDTO } from "@/lib/booking-messages";

export interface MerchantBookingItem {
  id: string;
  date: string;
  clientName: string | null;
  clientPhone: string | null;
  message: string | null;
  status: string;
  hasClientPush?: boolean;
  timeSlot: {
    startTime: string;
    endTime: string;
  };
  _count?: {
    messages: number;
  };
  lastMessageSender?: string | null;
}

interface BookingMessagesModalProps {
  booking: MerchantBookingItem | null;
  businessName: string;
  onClose: () => void;
  onMessageSent?: (bookingId: string) => void;
}

function BookingMessagesModalContent({
  booking,
  businessName,
  onClose,
  onMessageSent,
}: {
  booking: MerchantBookingItem;
  businessName: string;
  onClose: () => void;
  onMessageSent?: (bookingId: string) => void;
}) {
  const { messages: t, dateLocale } = useI18n();
  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [hasClientPush, setHasClientPush] = useState(Boolean(booking.hasClientPush));
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadMessages() {
      try {
        const res = await fetch(`/api/dashboard/bookings/${booking.id}/messages`);
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active) return;
        setMessages(data.messages || []);
        if (typeof data.booking?.hasClientPush === "boolean") {
          setHasClientPush(data.booking.hasClientPush);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadMessages();
    const interval = setInterval(() => void loadMessages(), 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [booking.id]);

  const clientDisplay = booking.clientName || t.common.anonymousClient;
  const formattedDate = format(new Date(booking.date), t.common.dateShortFormat, {
    locale: dateLocale,
  });
  const defaultWaText = formatMsg(t.dashboard.whatsappGreeting, {
    clientPart: booking.clientName ? ` ${booking.clientName}` : "",
    business: businessName,
    date: formattedDate,
    time: booking.timeSlot.startTime,
  });
  const whatsappUrl = buildWhatsAppUrl(
    booking.clientPhone,
    draft.trim() || defaultWaText
  );

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/dashboard/bookings/${booking.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || t.booking.messageSendError);
        return;
      }

      setMessages((prev) => [...prev, data.message]);
      setDraft("");
      onMessageSent?.(booking.id);

      if (data.pushSent) {
        toast.success(t.dashboard.sentWithPushToast);
      } else {
        toast.success(t.dashboard.sentSavedToast);
      }
    } catch {
      toast.error(t.booking.messageSendError);
    } finally {
      setSending(false);
    }
  }

  function handleCopyClientLink() {
    const url = `${window.location.origin}/agendamento/${booking.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success(t.dashboard.clientLinkCopiedToast);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl border border-orange-100 max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-400 to-orange-500 text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-lg truncate">{clientDisplay}</h3>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-orange-100 mt-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formattedDate}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {booking.timeSlot.startTime} — {booking.timeSlot.endTime}
              </span>
              {booking.clientPhone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  {booking.clientPhone}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition flex-shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status de entrega */}
        <div className="px-5 py-2.5 bg-orange-50 border-b border-orange-100 flex items-center justify-between gap-2 text-xs">
          {hasClientPush ? (
            <span className="text-green-700 font-medium inline-flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-green-600" />
              {t.dashboard.pushActiveClient}
            </span>
          ) : (
            <span className="text-gray-500 inline-flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-orange-400" />
              {t.dashboard.savedOnClientLink}
            </span>
          )}
        </div>

        {/* Conteúdo */}
        <div className="p-5 overflow-y-auto space-y-4">
          <BookingChatThread
            messages={messages}
            viewer="merchant"
            otherPartyLabel={clientDisplay}
            draft={draft}
            onDraftChange={setDraft}
            onSend={handleSend}
            sending={sending}
            loading={loading}
            suggestions={t.dashboard.merchantSuggestions}
            placeholder={formatMsg(t.dashboard.writeToClientPlaceholder, {
              name: clientDisplay,
            })}
          />

          {/* Ações extras: WhatsApp + Copiar link */}
          <div className="pt-2 border-t border-gray-100 flex flex-wrap gap-2">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[160px] flex items-center justify-center gap-1.5 bg-green-500 hover:bg-green-600 text-white font-semibold text-xs py-2.5 px-3 rounded-xl transition"
              >
                <MessageCircle className="w-4 h-4" />
                {t.dashboard.sendWhatsAppBtn}
              </a>
            )}
            <button
              type="button"
              onClick={handleCopyClientLink}
              className="flex-1 min-w-[160px] flex items-center justify-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 font-semibold text-xs py-2.5 px-3 rounded-xl transition"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? t.dashboard.clientLinkCopiedBtn : t.dashboard.copyClientLinkBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookingMessagesModal({
  booking,
  businessName,
  onClose,
  onMessageSent,
}: BookingMessagesModalProps) {
  if (!booking) return null;

  return (
    <BookingMessagesModalContent
      key={booking.id}
      booking={booking}
      businessName={businessName}
      onClose={onClose}
      onMessageSent={onMessageSent}
    />
  );
}
