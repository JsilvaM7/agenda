"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft,
  Bell,
  Calendar,
  Clock,
  Loader2,
  MessageSquare,
  Store,
} from "lucide-react";
import toast from "react-hot-toast";
import BookingChatThread from "@/components/BookingChatThread";
import PushNotificationManager from "@/components/PushNotificationManager";
import type { ChatMessageDTO } from "@/lib/booking-messages";

interface PublicBookingDetails {
  id: string;
  date: string;
  clientName: string | null;
  status: string;
  hasClientPush: boolean;
  business: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    category?: string | null;
    phone?: string | null;
  };
  timeSlot: {
    startTime: string;
    endTime: string;
  };
  messages: ChatMessageDTO[];
}

export default function ClientBookingPage() {
  const { id } = useParams() as { id: string };
  const [booking, setBooking] = useState<PublicBookingDetails | null>(null);
  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const pollMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/bookings/${id}/messages`);
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      // silent polling failure
    }
  }, [id]);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const res = await fetch(`/api/bookings/${id}`);
        if (!active) return;
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data: PublicBookingDetails = await res.json();
        if (!active) return;
        setBooking(data);
        setMessages(data.messages || []);
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!booking) return;
    const interval = setInterval(() => void pollMessages(), 5000);
    return () => clearInterval(interval);
  }, [booking, pollMessages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/bookings/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erro ao enviar mensagem");
        return;
      }

      setMessages((prev) => [...prev, data.message]);
      setDraft("");
      toast.success("Mensagem enviada!");
    } catch {
      toast.error("Erro ao enviar mensagem");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <Loader2 className="w-10 h-10 text-orange-400 animate-spin" />
      </div>
    );
  }

  if (notFound || !booking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-orange-50 p-4 text-center">
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="text-2xl font-bold text-gray-700 mb-2">Agendamento não encontrado</h1>
        <p className="text-gray-400 text-sm">Verifique o link e tente novamente.</p>
      </div>
    );
  }

  const bookingDate = new Date(booking.date);

  return (
    <main className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* Header */}
      <header className="bg-gradient-to-r from-orange-400 to-orange-500 text-white px-4 py-6 shadow-lg">
        <div className="max-w-lg mx-auto text-center">
          <div className="inline-flex items-center gap-1.5 bg-white/20 text-white/90 text-xs font-semibold px-3 py-1 rounded-full mb-3">
            <Calendar className="w-3.5 h-3.5" />
            {booking.business.category || "Seu Agendamento"}
          </div>
          <h1 className="text-2xl font-bold">{booking.business.name}</h1>
          {booking.business.description && (
            <p className="text-orange-100 text-sm mt-1">{booking.business.description}</p>
          )}
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-5">
        <Link
          href={`/b/${booking.business.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-500 hover:text-orange-600"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para a agenda de {booking.business.name}
        </Link>

        {/* Resumo do agendamento */}
        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 text-sm text-gray-700">
              <div className="flex items-center gap-2 font-bold text-gray-800">
                <Calendar className="w-4 h-4 text-orange-400" />
                <span>{format(bookingDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
              </div>
              <div className="flex items-center gap-2 text-orange-600 font-semibold">
                <Clock className="w-4 h-4 text-orange-400" />
                <span>
                  {booking.timeSlot.startTime} — {booking.timeSlot.endTime}
                </span>
              </div>
              {booking.clientName && (
                <div className="flex items-center gap-2 text-gray-500 text-xs">
                  <Store className="w-3.5 h-3.5 text-orange-300" />
                  <span>Reservado para {booking.clientName}</span>
                </div>
              )}
            </div>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                booking.status === "CONFIRMED"
                  ? "bg-green-100 text-green-700"
                  : booking.status === "CANCELLED"
                  ? "bg-red-100 text-red-600"
                  : "bg-orange-100 text-orange-600"
              }`}
            >
              {booking.status === "CONFIRMED"
                ? "Confirmado"
                : booking.status === "CANCELLED"
                ? "Cancelado"
                : "Pendente"}
            </span>
          </div>
        </div>

        {/* Notificações no celular do cliente */}
        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-orange-400" />
            <h2 className="font-bold text-gray-800 text-sm">Receber avisos no celular</h2>
          </div>
          <p className="text-xs text-gray-400">
            Ative para receber notificação no celular se {booking.business.name} enviar uma mensagem para você.
          </p>
          <PushNotificationManager
            endpoint={`/api/bookings/${booking.id}/subscribe`}
            checkServerMatch
            buttonLabel="Ativar notificações para mensagens"
            subscribedLabel="Avisos ativados neste aparelho"
          />
        </div>

        {/* Conversa com o comerciante */}
        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-orange-400" />
            <h2 className="font-bold text-gray-800 text-sm">
              Mensagens com {booking.business.name}
            </h2>
          </div>
          <BookingChatThread
            messages={messages}
            viewer="client"
            otherPartyLabel={booking.business.name}
            draft={draft}
            onDraftChange={setDraft}
            onSend={handleSend}
            sending={sending}
            placeholder={`Responder para ${booking.business.name}...`}
          />
        </div>
      </div>
    </main>
  );
}
