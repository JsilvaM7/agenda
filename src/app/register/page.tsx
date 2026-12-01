"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import AgendaBrandHeader from "@/components/AgendaBrandHeader";
import ConglomerateBar from "@/components/ConglomerateBar";
import { useI18n } from "@/components/I18nProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { messages } = useI18n();
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ businessName: "", password: "" });

  function slugify(text: string) {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error(messages.auth.passwordMinLength);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || messages.auth.createAccountError);
      } else {
        toast.success(messages.auth.accountCreated);
        router.push("/");
      }
    } finally {
      setLoading(false);
    }
  }

  const slug = slugify(form.businessName);

  const inputStyle = {
    width: "100%",
    padding: "1rem 1.25rem",
    borderRadius: 16,
    border: "2px solid #fed7aa",
    background: "rgba(255,247,237,0.5)",
    fontSize: "1rem",
    fontWeight: 500,
    color: "#1f2937",
    outline: "none",
    boxSizing: "border-box" as const,
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  };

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

            {/* Nome do serviço */}
            <div>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder={messages.auth.serviceNamePlaceholder}
                style={inputStyle}
                onFocus={(e) => (e.target.style.borderColor = "#fb923c")}
                onBlur={(e) => (e.target.style.borderColor = "#fed7aa")}
              />
              {form.businessName && slug && (
                <p style={{ margin: "6px 0 0 4px", fontSize: "0.75rem", color: "#fb923c", fontWeight: 600 }}>
                  🔗 /b/{slug}
                </p>
              )}
            </div>

            {/* Senha */}
            <div style={{ position: "relative" }}>
              <input
                type={showPass ? "text" : "password"}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={messages.auth.passwordPlaceholder}
                style={{ ...inputStyle, paddingRight: "3.5rem" }}
                onFocus={(e) => (e.target.style.borderColor = "#fb923c")}
                onBlur={(e) => (e.target.style.borderColor = "#fed7aa")}
              />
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
                fontFamily: "inherit",
              }}
            >
              {loading
                ? <><Loader2 style={{ width: 20, height: 20 }} /> {messages.auth.creatingAccount}</>
                : messages.auth.createAccount}
            </button>
          </form>
        </div>

        {/* Link entrar */}
        <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.875rem", color: "#9ca3af" }}>
          {messages.auth.alreadyHaveAccount}{" "}
          <Link href="/" style={{ color: "#f97316", fontWeight: 700, textDecoration: "none" }}>
            {messages.auth.signIn}
          </Link>
        </p>

        </div>
      </div>
    </div>
  );
}
