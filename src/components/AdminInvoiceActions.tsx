"use client";

import { useState } from "react";
import { Loader2, CheckCircle, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/components/I18nProvider";

export default function AdminInvoiceActions({
  invoiceId,
  businessId,
  currentStatus,
  isSuspended,
}: {
  invoiceId: string;
  businessId: string;
  currentStatus: string;
  isSuspended: boolean;
}) {
  const { messages } = useI18n();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(currentStatus);
  const [suspended, setSuspended] = useState(isSuspended);

  async function markPaid() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/invoices/${invoiceId}/pay`, { method: "PUT" });
      if (res.ok) {
        setStatus("PAID");
        setSuspended(false);
        toast.success(messages.admin.markedPaidToast);
      } else toast.error(messages.admin.markPaidErrorToast);
    } finally {
      setLoading(false);
    }
  }

  async function reactivate() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/businesses/${businessId}/toggle`, { method: "PUT" });
      if (res.ok) {
        setSuspended(false);
        toast.success(messages.admin.reactivatedToast);
      } else toast.error(messages.admin.reactivateErrorToast);
    } finally {
      setLoading(false);
    }
  }

  if (status === "PAID") return null;

  return (
    <div className="flex gap-2">
      <button
        onClick={markPaid}
        disabled={loading}
        className="flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 font-semibold text-xs px-3 py-1.5 rounded-xl hover:bg-green-100 transition disabled:opacity-50"
      >
        {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
        {messages.admin.markPaidBtn}
      </button>
      {suspended && (
        <button
          onClick={reactivate}
          disabled={loading}
          className="flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-xs px-3 py-1.5 rounded-xl hover:bg-blue-100 transition disabled:opacity-50"
        >
          <RotateCcw className="w-3 h-3" />
          {messages.admin.reactivateBtn}
        </button>
      )}
    </div>
  );
}
