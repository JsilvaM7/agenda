"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { DayPicker } from "react-day-picker";
import { format, startOfDay } from "date-fns";
import {
  Calendar, Clock, Phone, User, MessageSquare,
  ChevronLeft, CheckCircle, Loader2, Copy, Check, ArrowRight,
} from "lucide-react";
import toast from "react-hot-toast";
import "react-day-picker/dist/style.css";
import PushNotificationManager from "@/components/PushNotificationManager";
import PublicAgendaHeader from "@/components/PublicAgendaHeader";
import { useI18n } from "@/components/I18nProvider";
import { formatMsg } from "@/lib/i18n/types";

interface Business {
  id: string;
  name: string;
  description?: string;
  category?: string;
}

interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  available: boolean;
}

type Step = "calendar" | "time" | "form" | "success";

interface SavedClientBooking {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  clientName?: string | null;
}

export default function BookingPage() {
  const { slug } = useParams() as { slug: string };
  const { messages, dateLocale, dayPickerLocale } = useI18n();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading]   = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [step, setStep]               = useState<Step>("calendar");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [slots, setSlots]             = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [submitting, setSubmitting]   = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);
  const [savedBookings, setSavedBookings] = useState<SavedClientBooking[]>([]);
  const [copiedLink, setCopiedLink]   = useState(false);

  // Campos do cliente (todos opcionais)
  const [clientName, setClientName]   = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [message, setMessage]         = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(`agenda_client_bookings_${slug}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSavedBookings(parsed.slice(0, 5));
        }
      } catch {
        // ignore localStorage read errors
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  // ── Busca dados da empresa ──
  useEffect(() => {
    async function fetchBusiness() {
      try {
        const res = await fetch(`/api/businesses/${slug}`);
        if (!res.ok) { setNotFound(true); return; }
        setBusiness(await res.json());
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    fetchBusiness();
  }, [slug]);

  // ── Busca horários disponíveis ──
  const fetchSlots = useCallback(async (date: Date) => {
    setSlotsLoading(true);
    setSlots([]);
    try {
      const dateStr = format(date, "yyyy-MM-dd");
      const res  = await fetch(`/api/businesses/${slug}/availability?date=${dateStr}`);
      const data = await res.json();
      setSlots(data.slots || []);
    } catch {
      toast.error(messages.booking.loadingSlotsError);
    } finally {
      setSlotsLoading(false);
    }
  }, [slug, messages.booking.loadingSlotsError]);

  function handleDateSelect(date: Date | undefined) {
    if (!date) return;
    setSelectedDate(date);
    setSelectedSlot(null);
    setMessage("");
    fetchSlots(date);
    setStep("time");
  }

  async function handleBooking() {
    if (!business || !selectedDate || !selectedSlot) return;
    setSubmitting(true);
    try {
      const bookingDate = new Date(selectedDate);
      const [h, m] = selectedSlot.startTime.split(":").map(Number);
      bookingDate.setHours(h, m, 0, 0);

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId:  business.id,
          timeSlotId:  selectedSlot.id,
          date:        bookingDate.toISOString(),
          clientName:  clientName.trim() || null,
          clientPhone: clientPhone.trim() || null,
          message:     message.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || messages.booking.bookError);
        if (res.status === 409) {
          fetchSlots(selectedDate);
          setSelectedSlot(null);
        }
      } else {
        setCreatedBookingId(data.bookingId || null);
        if (data.bookingId) {
          const entry: SavedClientBooking = {
            id: data.bookingId,
            date: bookingDate.toISOString(),
            startTime: selectedSlot.startTime,
            endTime: selectedSlot.endTime,
            clientName: clientName.trim() || null,
          };
          setSavedBookings((prev) => {
            const next = [entry, ...prev.filter((b) => b.id !== entry.id)].slice(0, 5);
            try {
              localStorage.setItem(`agenda_client_bookings_${slug}`, JSON.stringify(next));
            } catch {
              // ignore localStorage write errors
            }
            return next;
          });
        }
        setStep("success");
      }
    } finally {
      setSubmitting(false);
    }
  }

  // ── Telas de loading / not found ──
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <Loader2 className="w-10 h-10 text-orange-400 animate-spin" />
      </div>
    );
  }
  if (notFound || !business) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-orange-50 p-4 text-center">
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="text-2xl font-bold text-gray-700 mb-2">{messages.booking.notFoundTitle}</h1>
        <p className="text-gray-400">{messages.booking.notFoundDesc}</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-orange-50 to-white">

      {/* ── Header ── */}
      <PublicAgendaHeader
        title={business.name}
        badge={business.category || messages.booking.onlineBookingBadge}
        description={business.description}
      />

      {/* ── Conteúdo ── */}
      <div className="max-w-lg mx-auto px-4 py-6">

        {/* Steps indicator */}
        {step !== "success" && (
          <div className="flex items-center gap-2 mb-6">
            {[
              { key: "calendar", label: messages.booking.stepDate },
              { key: "time",     label: messages.booking.stepTime },
              { key: "form",     label: messages.booking.stepData },
            ].map((s, i) => {
              const steps      = ["calendar", "time", "form"];
              const currentIdx = steps.indexOf(step);
              const isActive   = s.key === step;
              const isDone     = steps.indexOf(s.key) < currentIdx;
              return (
                <div key={s.key} className="flex items-center flex-1">
                  <div className="flex items-center gap-1.5 flex-1">
                    {i > 0 && (
                      <div className={`h-0.5 flex-1 ${isDone || isActive ? "bg-orange-400" : "bg-orange-100"}`} />
                    )}
                    <div className={`flex items-center gap-1 ${isActive ? "text-orange-600 font-bold" : isDone ? "text-orange-400" : "text-gray-300"}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isActive ? "bg-orange-400 text-white" : isDone ? "bg-orange-200 text-orange-600" : "bg-gray-100 text-gray-400"}`}>
                        {isDone ? "✓" : i + 1}
                      </div>
                      <span className="text-xs hidden sm:block">{s.label}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ══════════════ STEP 1 — Calendário ══════════════ */}
        {step === "calendar" && (
          <div className="animate-slide-up space-y-5">
            {savedBookings.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-orange-200 p-4">
                <p className="text-xs font-bold text-orange-500 uppercase tracking-wide mb-2.5 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  {messages.booking.savedBookingsTitle}
                </p>
                <div className="space-y-2">
                  {savedBookings.map((sb) => (
                    <Link
                      key={sb.id}
                      href={`/agendamento/${sb.id}`}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-orange-50/70 hover:bg-orange-100/80 transition border border-orange-100"
                    >
                      <div className="text-left">
                        <p className="text-sm font-semibold text-gray-800">
                          {format(new Date(sb.date), messages.common.dateShortFormat, { locale: dateLocale })} • {sb.startTime}
                        </p>
                        {sb.clientName && (
                          <p className="text-xs text-gray-500">{sb.clientName}</p>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 flex-shrink-0">
                        {messages.booking.messagesLink} <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-1">{messages.booking.chooseDateTitle}</h2>
              <p className="text-gray-400 text-sm mb-5">{messages.booking.chooseDateSubtitle}</p>
              <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-4 flex justify-center">
                <DayPicker
                  mode="single"
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  locale={dayPickerLocale}
                  disabled={[{ before: startOfDay(new Date()) }]}
                  className="rdp"
                />
              </div>
            </div>
          </div>
        )}

        {/* ══════════════ STEP 2 — Horários + Mensagem ══════════════ */}
        {step === "time" && selectedDate && (
          <div className="animate-slide-up">
            <button
              onClick={() => setStep("calendar")}
              className="flex items-center gap-1 text-orange-500 font-medium text-sm mb-4 hover:text-orange-600"
            >
              <ChevronLeft className="w-4 h-4" /> {messages.common.back}
            </button>
            <h2 className="text-xl font-bold text-gray-800 mb-1">{messages.booking.chooseTimeTitle}</h2>
            <p className="text-gray-400 text-sm mb-5">
              {format(selectedDate, messages.common.dateDayFormat, { locale: dateLocale })}
            </p>

            {slotsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 text-orange-400 animate-spin" />
              </div>
            ) : slots.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="w-12 h-12 text-orange-200 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">{messages.booking.noSlotsTitle}</p>
                <p className="text-gray-400 text-sm mt-1">{messages.booking.noSlotsSubtitle}</p>
                <button onClick={() => setStep("calendar")} className="mt-4 text-orange-500 font-semibold text-sm">
                  {messages.booking.backToCalendar}
                </button>
              </div>
            ) : (
              <>
                {/* Grade de horários */}
                <div className="grid grid-cols-3 gap-2.5 mb-6">
                  {slots.map((slot) => (
                    <button
                      key={slot.id}
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-3 px-2 rounded-xl text-sm font-semibold transition-all border-2 ${
                        !slot.available
                          ? "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed line-through"
                          : selectedSlot?.id === slot.id
                          ? "bg-orange-400 text-white border-orange-400 shadow-md shadow-orange-200 scale-105"
                          : "bg-white text-gray-700 border-orange-100 hover:border-orange-300 hover:bg-orange-50"
                      }`}
                    >
                      {slot.startTime}
                    </button>
                  ))}
                </div>

                {/* ── Mensagem aparece logo após selecionar o horário ── */}
                {selectedSlot && (
                  <div className="animate-slide-up space-y-4">
                    {/* Resumo do horário selecionado */}
                    <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex items-center gap-3">
                      <Clock className="w-5 h-5 text-orange-400 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-gray-400">{messages.booking.selectedTimeLabel}</p>
                        <p className="font-bold text-orange-600">
                          {selectedSlot.startTime} — {selectedSlot.endTime}
                        </p>
                      </div>
                    </div>

                    {/* Campo de mensagem — opcional, com marca d'água */}
                    <div className="relative">
                      <MessageSquare
                        className="absolute left-3.5 top-3.5 text-orange-200 pointer-events-none"
                        style={{ width: 18, height: 18 }}
                      />
                      <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={formatMsg(messages.booking.messagePlaceholder, { name: business.name })}
                        rows={3}
                        className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white text-gray-800 placeholder-gray-300 transition resize-none text-sm"
                      />
                    </div>

                    <button
                      onClick={() => setStep("form")}
                      className="w-full bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-4 rounded-2xl hover:from-orange-500 hover:to-orange-600 transition shadow-lg shadow-orange-200"
                    >
                      {messages.booking.continueBtn}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══════════════ STEP 3 — Dados do cliente ══════════════ */}
        {step === "form" && selectedDate && selectedSlot && (
          <div className="animate-slide-up">
            <button
              onClick={() => setStep("time")}
              className="flex items-center gap-1 text-orange-500 font-medium text-sm mb-4 hover:text-orange-600"
            >
              <ChevronLeft className="w-4 h-4" /> {messages.common.back}
            </button>

            {/* Resumo */}
            <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-2xl p-4 border border-orange-200 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-400 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-bold text-gray-800">
                    {format(selectedDate, messages.common.dateLongFormat, { locale: dateLocale })}
                  </p>
                  <p className="text-orange-600 font-semibold text-sm flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {selectedSlot.startTime} — {selectedSlot.endTime}
                  </p>
                  {message && (
                    <p className="text-xs text-gray-400 italic mt-1 truncate max-w-xs">
                      &quot;{message}&quot;
                    </p>
                  )}
                </div>
              </div>
            </div>

            <h2 className="text-xl font-bold text-gray-800 mb-1">{messages.booking.yourDataTitle}</h2>
            <p className="text-gray-400 text-sm mb-5">{messages.booking.yourDataSubtitle}</p>

            <div className="space-y-4">
              {/* Nome — marca d'água */}
              <div className="relative">
                <User
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-orange-200 pointer-events-none"
                  style={{ width: 18, height: 18 }}
                />
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder={messages.booking.namePlaceholder}
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white text-gray-800 placeholder-gray-300 transition"
                />
              </div>

              {/* Número — marca d'água */}
              <div className="relative">
                <Phone
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-orange-200 pointer-events-none"
                  style={{ width: 18, height: 18 }}
                />
                <input
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder={messages.booking.phonePlaceholder}
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white text-gray-800 placeholder-gray-300 transition"
                />
              </div>
            </div>

            <button
              onClick={handleBooking}
              disabled={submitting}
              className="w-full mt-6 bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-4 rounded-2xl hover:from-orange-500 hover:to-orange-600 transition shadow-lg shadow-orange-200 flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {submitting ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> {messages.booking.bookingBtnLoading}</>
              ) : (
                messages.booking.confirmBtn
              )}
            </button>

            <p className="text-center text-xs text-gray-400 mt-3">
              {formatMsg(messages.booking.notifyNotice, { name: business.name })}
            </p>
          </div>
        )}

        {/* ══════════════ STEP 4 — Sucesso ══════════════ */}
        {step === "success" && selectedDate && selectedSlot && (
          <div className="animate-slide-up text-center py-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">{messages.booking.successTitle}</h2>
            <p className="text-gray-500 mb-6">{messages.booking.successSubtitle}</p>

            <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-2xl p-5 border border-orange-200 text-left mb-5">
              <h3 className="font-bold text-gray-700 mb-3">{messages.booking.detailsTitle}</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar className="w-4 h-4 text-orange-400" />
                  <span>{format(selectedDate, messages.common.dateLongFormat, { locale: dateLocale })}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-4 h-4 text-orange-400" />
                  <span>{selectedSlot.startTime} — {selectedSlot.endTime}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <User className="w-4 h-4 text-orange-400" />
                  <span>{business.name}</span>
                </div>
                {message && (
                  <div className="flex items-start gap-2 text-gray-600">
                    <MessageSquare className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                    <span className="italic">&quot;{message}&quot;</span>
                  </div>
                )}
              </div>
            </div>

            {createdBookingId && (
              <div className="bg-white rounded-2xl border border-orange-200 p-4 text-left space-y-3 mb-6">
                <p className="text-xs font-semibold text-gray-600">
                  {formatMsg(messages.booking.pushInviteText, { name: business.name })}
                </p>
                <PushNotificationManager
                  endpoint={`/api/bookings/${createdBookingId}/subscribe`}
                  checkServerMatch
                  buttonLabel={messages.booking.pushInviteBtn}
                  subscribedLabel={messages.booking.pushInviteActive}
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href={`/agendamento/${createdBookingId}`}
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 font-semibold text-xs py-2.5 px-3 rounded-xl transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {messages.booking.openChatBtn}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/agendamento/${createdBookingId}`;
                      navigator.clipboard.writeText(url);
                      setCopiedLink(true);
                      toast.success(messages.booking.bookingLinkCopiedToast);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-200 font-semibold text-xs py-2.5 px-3 rounded-xl transition"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    {copiedLink ? messages.common.copied : messages.booking.copyBookingLinkBtn}
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setStep("calendar");
                setSelectedDate(undefined);
                setSelectedSlot(null);
                setCreatedBookingId(null);
                setClientName("");
                setClientPhone("");
                setMessage("");
              }}
              className="bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold px-8 py-3.5 rounded-2xl hover:from-orange-500 hover:to-orange-600 transition shadow-lg shadow-orange-200"
            >
              {messages.booking.anotherBookingBtn}
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center py-6 mt-4">
        <p className="text-xs text-gray-300">
          {messages.booking.poweredBy} <span className="text-orange-400 font-semibold">{messages.common.brand}</span>
        </p>
      </div>
    </main>
  );
}
