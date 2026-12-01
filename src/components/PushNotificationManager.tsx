"use client";

import { useState, useEffect } from "react";
import { Bell, BellOff, Loader2, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/components/I18nProvider";

interface PushNotificationManagerProps {
  endpoint?: string;
  buttonLabel?: string;
  subscribedLabel?: string;
  checkServerMatch?: boolean;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export default function PushNotificationManager({
  endpoint = "/api/notifications/subscribe",
  buttonLabel,
  subscribedLabel,
  checkServerMatch = false,
}: PushNotificationManagerProps) {
  const { messages } = useI18n();
  const [status, setStatus] = useState<
    "loading" | "unsupported" | "denied" | "subscribed" | "unsubscribed"
  >("loading");
  const [loading, setLoading] = useState(false);

  const effectiveButtonLabel = buttonLabel ?? messages.push.activateDefault;
  const effectiveSubscribedLabel = subscribedLabel ?? messages.push.subscribedDefault;

  useEffect(() => {
    let cancelled = false;

    async function runCheck() {
      let nextStatus: "unsupported" | "denied" | "subscribed" | "unsubscribed" =
        "unsubscribed";

      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        nextStatus = "unsupported";
      } else if (Notification.permission === "denied") {
        nextStatus = "denied";
      } else {
        try {
          const reg = await navigator.serviceWorker.getRegistration("/sw.js");
          const sub = reg ? await reg.pushManager.getSubscription() : null;
          if (sub) {
            if (checkServerMatch) {
              const res = await fetch(endpoint);
              const data = res.ok ? await res.json() : null;
              nextStatus = data?.subscribed ? "subscribed" : "unsubscribed";
            } else {
              nextStatus = "subscribed";
            }
          }
        } catch {
          nextStatus = "unsubscribed";
        }
      }

      if (!cancelled) {
        setStatus(nextStatus);
      }
    }

    void runCheck();
    return () => {
      cancelled = true;
    };
  }, [checkServerMatch, endpoint]);

  async function subscribe() {
    setLoading(true);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatus("denied");
        toast.error(messages.push.permissionDeniedToast);
        return;
      }

      const res = await fetch(endpoint);
      const { publicKey } = await res.json();
      if (!publicKey) {
        toast.error(messages.push.vapidMissingToast);
        return;
      }

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const saveRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });

      if (!saveRes.ok) {
        toast.error(messages.push.saveSubErrorToast);
        return;
      }

      setStatus("subscribed");
      toast.success(messages.push.activatedToast);
    } catch (err) {
      console.error(err);
      toast.error(messages.push.activateErrorToast);
    } finally {
      setLoading(false);
    }
  }

  async function unsubscribe() {
    setLoading(true);
    try {
      if (!checkServerMatch) {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        if (reg) {
          const sub = await reg.pushManager.getSubscription();
          if (sub) await sub.unsubscribe();
        }
      }
      await fetch(endpoint, { method: "DELETE" });
      setStatus("unsubscribed");
      toast.success(messages.push.disabledToast);
    } catch {
      toast.error(messages.push.disableErrorToast);
    } finally {
      setLoading(false);
    }
  }

  if (status === "unsupported") {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
        <BellOff className="w-4 h-4 flex-shrink-0" />
        {messages.push.unsupported}
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div className="flex items-center gap-2 text-xs text-orange-600 bg-orange-50 px-3 py-2 rounded-xl border border-orange-100">
        <BellOff className="w-4 h-4 flex-shrink-0" />
        {messages.push.denied}
      </div>
    );
  }

  if (status === "subscribed") {
    return (
      <div className="flex items-center justify-between gap-3 bg-green-50 border border-green-100 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span className="text-sm font-medium">{effectiveSubscribedLabel}</span>
        </div>
        <button
          type="button"
          onClick={unsubscribe}
          disabled={loading}
          className="text-xs text-gray-400 hover:text-red-500 transition font-medium"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : messages.push.disable}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={subscribe}
      disabled={loading || status === "loading"}
      className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-orange-400 to-orange-500 text-white font-semibold px-4 py-3 rounded-xl hover:from-orange-500 hover:to-orange-600 transition shadow-md shadow-orange-100 disabled:opacity-70 text-sm"
    >
      {loading ? (
        <><Loader2 className="w-4 h-4 animate-spin" /> {messages.push.activating}</>
      ) : status === "loading" ? (
        <><Loader2 className="w-4 h-4 animate-spin" /> {messages.push.checking}</>
      ) : (
        <><Bell className="w-4 h-4" /> {effectiveButtonLabel}</>
      )}
    </button>
  );
}
