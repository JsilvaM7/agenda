"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import MerchantBookingsList from "@/components/MerchantBookingsList";
import type { MerchantBookingItem } from "@/components/BookingMessagesModal";
import { useI18n } from "@/components/I18nProvider";
import { formatMsg } from "@/lib/i18n/types";

function BookingsContent() {
  const searchParams = useSearchParams();
  const initialOpenBookingId = searchParams.get("booking");
  const { messages } = useI18n();

  const [bookings, setBookings] = useState<MerchantBookingItem[]>([]);
  const [businessName, setBusinessName] = useState(messages.common.brand);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPage() {
      try {
        const res = await fetch(`/api/dashboard/bookings?page=${page}`);
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active) return;
        setBookings(data.bookings || []);
        if (data.businessName) setBusinessName(data.businessName);
        setTotal(data.total || 0);
        setTotalPages(Math.max(1, data.totalPages || 1));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPage();
    return () => {
      active = false;
    };
  }, [page]);

  function changePage(nextPage: number) {
    setLoading(true);
    setPage(nextPage);
  }

  const trimmedQuery = query.trim().toLowerCase();
  const filteredBookings = trimmedQuery
    ? bookings.filter((b) => {
        const name = (b.clientName || messages.common.anonymousClient).toLowerCase();
        const phone = (b.clientPhone || "").toLowerCase();
        const msg = (b.message || "").toLowerCase();
        return (
          name.includes(trimmedQuery) ||
          phone.includes(trimmedQuery) ||
          msg.includes(trimmedQuery)
        );
      })
    : bookings;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-orange-500 hover:text-orange-600 font-medium mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> {messages.dashboard.backToOverview}
          </Link>
          <h1 className="text-2xl font-bold text-gray-800">{messages.dashboard.allBookingsTitle}</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {formatMsg(messages.dashboard.allBookingsSubtitle, {
              count: total,
              plural: total === 1 ? "" : "s",
            })}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={messages.dashboard.searchPlaceholder}
            className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-orange-200 bg-white text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-300"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-orange-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-8 h-8 text-orange-400 animate-spin" />
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="py-14 text-center px-4">
            <Calendar className="w-12 h-12 text-orange-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">
              {trimmedQuery
                ? messages.dashboard.noBookingsSearch
                : messages.dashboard.noBookingsTitle}
            </p>
          </div>
        ) : (
          <MerchantBookingsList
            initialBookings={filteredBookings}
            businessName={businessName}
            initialOpenBookingId={initialOpenBookingId}
          />
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => changePage(Math.max(1, page - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-orange-200 bg-white text-sm font-medium text-gray-600 hover:bg-orange-50 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> {messages.dashboard.prevPage}
          </button>
          <span className="text-sm text-gray-500 font-medium">
            {formatMsg(messages.dashboard.pageOf, { page, total: totalPages })}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => changePage(Math.min(totalPages, page + 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-orange-200 bg-white text-sm font-medium text-gray-600 hover:bg-orange-50 disabled:opacity-40"
          >
            {messages.dashboard.nextPage} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function DashboardBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 text-orange-400 animate-spin" />
        </div>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}
