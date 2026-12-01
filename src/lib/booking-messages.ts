import { getMessages, type Messages } from "@/lib/i18n/dictionaries";
import { formatMsg } from "@/lib/i18n/types";

export interface ChatMessageDTO {
  id: string;
  bookingId: string;
  sender: "merchant" | "client";
  content: string;
  createdAt: string;
}

interface BookingNoteSource {
  id: string;
  message: string | null;
  createdAt: Date;
}

interface StoredMessageSource {
  id: string;
  bookingId: string;
  sender: string;
  content: string;
  createdAt: Date;
}

/** Builds the chronological conversation thread, including any initial booking note from the client. */
export function buildBookingMessageThread(
  booking: BookingNoteSource,
  storedMessages: StoredMessageSource[]
): ChatMessageDTO[] {
  const thread: ChatMessageDTO[] = [];

  if (booking.message && booking.message.trim()) {
    thread.push({
      id: `initial-${booking.id}`,
      bookingId: booking.id,
      sender: "client",
      content: booking.message.trim(),
      createdAt: booking.createdAt.toISOString(),
    });
  }

  for (const msg of storedMessages) {
    thread.push({
      id: msg.id,
      bookingId: msg.bookingId,
      sender: msg.sender === "merchant" ? "merchant" : "client",
      content: msg.content,
      createdAt: msg.createdAt.toISOString(),
    });
  }

  return thread;
}

export const MAX_BOOKING_MESSAGE_LENGTH = 1000;

/** Validates and normalizes an incoming chat message body. */
export function parseMessageContent(
  rawContent: unknown,
  messages: Messages = getMessages("pt")
): { ok: true; content: string } | { ok: false; error: string } {
  if (typeof rawContent !== "string") {
    return { ok: false, error: messages.chat.invalidMessage };
  }
  const content = rawContent.trim();
  if (!content) {
    return { ok: false, error: messages.chat.emptyMessageError };
  }
  if (content.length > MAX_BOOKING_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: formatMsg(messages.chat.maxLengthError, {
        max: MAX_BOOKING_MESSAGE_LENGTH,
      }),
    };
  }
  return { ok: true, content };
}

/** Normalizes a phone number into a wa.me URL when it has enough digits to be valid. */
export function buildWhatsAppUrl(phone: string | null | undefined, text: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) return null;

  // Assume Brazilian country code (55) for standard 10/11-digit local numbers
  const normalized =
    (digits.length === 10 || digits.length === 11) && !digits.startsWith("55")
      ? `55${digits}`
      : digits;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
