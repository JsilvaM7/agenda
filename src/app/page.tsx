"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import AgendaBrandHeader from "@/components/AgendaBrandHeader";
import ConglomerateBar from "@/components/ConglomerateBar";
import { useI18n } from "@/components/I18nProvider";

export default function HomePage() {
  const router = useRouter();
  const { messages } = useI18n();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        identifier: form.identifier,
        password: form.password,
        isAdmin: "false",
        redirect: false,
      });
      if (res?.error) {
        toast.error(messages.auth.invalidLogin);
      } else {
        router.push("/dashboard");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        background: "linear-gradient(135deg, #fff7ed 0%, #ffffff 50%, #ffedd5 100%)",
        padding: "0.75rem 1rem 1.5rem",
        overflowY: "auto",
      }}
    >
      <div style={{ display: "flex", justifyContent: "flex-end", width: "100%", flexShrink: 0, marginBottom: "0.5rem" }}>
        <ConglomerateBar variant="light" />
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: "100%", maxWidth: "360px" }}>

        <AgendaBrandHeader />

        {/* Card */}
        <div
          style={{
            background: "white",
            borderRadius: 24,
            boxShadow: "0 25px 60px rgba(251,146,60,0.12), 0 4px 16px rgba(0,0,0,0.06)",
            border: "1.5px solid #fed7aa",
            padding: "2rem",
          }}
        >
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>

            {/* Nome */}
            <input
              type="text"
              required
              autoComplete="username"
              value={form.identifier}
              onChange={(e) => setForm({ ...form, identifier: e.target.value })}
              placeholder={messages.auth.serviceNamePlaceholder}
              style={{
                width: "100%",
                padding: "1rem 1.25rem",
                borderRadius: 16,
                border: "2px solid #fed7aa",
                background: "rgba(255,247,237,0.5)",
                fontSize: "1rem",
                fontWeight: 500,
                color: "#1f2937",
                outline: "none",
                boxSizing: "border-box",
                transition: "border-color 0.2s",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#fb923c")}
              onBlur={(e) => (e.target.style.borderColor = "#fed7aa")}
            />

            {/* Senha */}
            <div style={{ position: "relative" }}>
              <input
                type={showPass ? "text" : "password"}
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={messages.auth.passwordPlaceholder}
                style={{
                  width: "100%",
                  padding: "1rem 3.5rem 1rem 1.25rem",
                  borderRadius: 16,
                  border: "2px solid #fed7aa",
                  background: "rgba(255,247,237,0.5)",
                  fontSize: "1rem",
                  fontWeight: 500,
                  color: "#1f2937",
                  outline: "none",
                  boxSizing: "border-box",
                  transition: "border-color 0.2s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#fb923c")}
                onBlur={(e) => (e.target.style.borderColor = "#fed7aa")}
              />
              {/* Olhinho — marca d'água quando vazio, botão quando preenchido */}
              {!form.password ? (
                <Eye
                  style={{
                    position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)",
                    width: 20, height: 20, color: "#d1d5db", pointerEvents: "none",
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)",
                    background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 0,
                  }}
                >
                  {showPass
                    ? <EyeOff style={{ width: 20, height: 20 }} />
                    : <Eye style={{ width: 20, height: 20 }} />}
                </button>
              )}
            </div>

            {/* Botão */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "1rem",
                borderRadius: 16,
                border: "none",
                background: loading ? "#fdba74" : "linear-gradient(135deg, #fb923c, #f97316)",
                color: "white",
                fontSize: "1rem",
                fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                boxShadow: "0 8px 24px rgba(251,146,60,0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                marginTop: "0.25rem",
                transition: "opacity 0.2s",
              }}
            >
              {loading
                ? <><Loader2 style={{ width: 20, height: 20, animation: "spin 1s linear infinite" }} /> {messages.auth.signingIn}</>
                : messages.auth.signIn}
            </button>
          </form>
        </div>

        {/* Criar conta */}
        <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.875rem", color: "#9ca3af" }}>
          {messages.auth.noAccountYet}{" "}
          <Link href="/register" style={{ color: "#f97316", fontWeight: 700, textDecoration: "none" }}>
            {messages.auth.createAccount}
          </Link>
        </p>

        </div>
      </div>
    </div>
  );
}
