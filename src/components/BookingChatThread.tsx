"use client";

import { useEffect, useRef } from "react";
import { format } from "date-fns";
import { Loader2, MessageSquare, Send } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import type { ChatMessageDTO } from "@/lib/booking-messages";
import { MAX_BOOKING_MESSAGE_LENGTH } from "@/lib/booking-messages";

interface BookingChatThreadProps {
  messages: ChatMessageDTO[];
  viewer: "merchant" | "client";
  otherPartyLabel: string;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: (e: React.FormEvent) => void;
  sending: boolean;
  loading?: boolean;
  suggestions?: string[];
  placeholder?: string;
}

export default function BookingChatThread({
  messages,
  viewer,
  otherPartyLabel,
  draft,
  onDraftChange,
  onSend,
  sending,
  loading = false,
  suggestions = [],
  placeholder,
}: BookingChatThreadProps) {
  const { messages: t, dateLocale } = useI18n();
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <div className="flex flex-col gap-3">
      {/* Histórico */}
      <div className="bg-orange-50/40 border border-orange-100 rounded-2xl p-3 sm:p-4 max-h-72 min-h-[160px] overflow-y-auto space-y-2.5">
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <MessageSquare className="w-8 h-8 text-orange-200 mx-auto mb-2" />
            <p className="text-xs sm:text-sm">{t.chat.empty}</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.sender === viewer;
            const timeLabel = format(new Date(msg.createdAt), t.common.chatTimeFormat, {
              locale: dateLocale,
            });
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
              >
                <span className="text-[11px] text-gray-400 px-1 mb-0.5">
                  {isOwn ? t.chat.you : otherPartyLabel} • {timeLabel}
                </span>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words shadow-xs ${
                    isOwn
                      ? "bg-gradient-to-r from-orange-400 to-orange-500 text-white rounded-br-sm"
                      : "bg-white text-gray-800 border border-orange-100 rounded-bl-sm"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Sugestões rápidas */}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => onDraftChange(text)}
              className="text-xs bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 px-2.5 py-1 rounded-full transition"
            >
              {text}
            </button>
          ))}
        </div>
      )}

      {/* Formulário de envio */}
      <form onSubmit={onSend} className="space-y-2">
        <textarea
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder={placeholder ?? t.chat.placeholder}
          maxLength={MAX_BOOKING_MESSAGE_LENGTH}
          rows={3}
          className="w-full px-3.5 py-2.5 rounded-xl border border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white text-gray-800 placeholder-gray-400 text-sm resize-none"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-orange-400 to-orange-500 text-white font-semibold py-2.5 px-4 rounded-xl hover:from-orange-500 hover:to-orange-600 transition shadow-md shadow-orange-100 disabled:opacity-50 text-sm"
        >
          {sending ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> {t.chat.sending}</>
          ) : (
            <><Send className="w-4 h-4" /> {t.chat.send}</>
          )}
        </button>
      </form>
    </div>
  );
}
