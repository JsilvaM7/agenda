"use client";

import React from "react";
import Link from "next/link";
import MonstersDoorSymbol from "@/components/MonstersDoorSymbol";

interface ConglomerateBarProps {
  variant?: "light" | "orange" | "dark";
  compact?: boolean;
  className?: string;
}

const PROJECTS = {
  bis1: {
    label: "Scrap BIS1",
    href: "https://scrap-bis1.streamlit.app",
    title: "Scrap BIS1 — Mineração de Leads",
  },
  h11: {
    label: "11hr",
    href: "https://e-dolphin.info/",
    title: "11hr — Portal de Notícias",
  },
  agenda: {
    label: "Agenda",
    href: "/",
    title: "Agenda — Porta Monstros S.A.",
  },
} as const;

/**
 * Barra superior direita do conglomerado com logos clicáveis de redirecionamento
 * entre Scrap BIS1, 11hr e Agenda (Porta Monstros S.A.).
 */
export default function ConglomerateBar({
  variant = "light",
  compact = false,
  className = "",
}: ConglomerateBarProps) {
  const isDarkSurface = variant === "dark" || variant === "orange";

  const containerClass =
    variant === "orange"
      ? "bg-black/20 border-white/25 text-white"
      : variant === "dark"
      ? "bg-white/10 border-white/15 text-gray-100"
      : "bg-white/90 border-orange-200/80 text-gray-800 shadow-sm";

  const itemHoverClass = isDarkSurface
    ? "hover:bg-white/15 text-white/90 hover:text-white"
    : "hover:bg-orange-50 text-gray-700 hover:text-gray-900";

  const activeItemClass =
    variant === "orange"
      ? "bg-white/25 border-white/60 text-white"
      : variant === "dark"
      ? "bg-orange-500/20 border-orange-400/60 text-white"
      : "bg-orange-50 border-orange-400/70 text-orange-700";

  const iconBoxSize = compact ? "w-6 h-6" : "w-7 h-7";
  const doorSize = compact ? 16 : 18;

  return (
    <nav
      aria-label="Conglomerado de projetos"
      className={`inline-flex items-center gap-1 rounded-xl border backdrop-blur-sm ${
        compact ? "p-1" : "px-1.5 py-1"
      } ${containerClass} ${className}`}
    >
      {/* Scrap BIS1 */}
      <a
        href={PROJECTS.bis1.href}
        target="_blank"
        rel="noopener noreferrer"
        title={PROJECTS.bis1.title}
        className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border border-transparent transition-transform duration-150 hover:-translate-y-0.5 ${
          compact ? "min-w-[38px] px-1 py-0.5" : "min-w-[48px] px-1.5 py-1"
        } ${itemHoverClass}`}
      >
        <span
          aria-hidden="true"
          className={`${iconBoxSize} rounded-md bg-[#0F1B33] border border-[#FFC20E]/45 flex items-center justify-center shadow-sm shrink-0`}
        >
          <svg width={compact ? 17 : 20} height={compact ? 17 : 20} viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.5" stroke="#FFC20E" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="4.8" stroke="#FFFFFF" strokeWidth="1.6" strokeOpacity="0.88" />
            <circle cx="12" cy="12" r="2" fill="#EF4444" />
            <path
              d="M19.5 4.5L13.6 10.4M19.5 4.5H16.2M19.5 4.5V7.8"
              stroke="#FFC20E"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className={`${compact ? "text-[7.5px]" : "text-[8.5px]"} font-bold leading-none whitespace-nowrap`}>
          {PROJECTS.bis1.label}
        </span>
      </a>

      {/* 11hr */}
      <a
        href={PROJECTS.h11.href}
        target="_blank"
        rel="noopener noreferrer"
        title={PROJECTS.h11.title}
        className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border border-transparent transition-transform duration-150 hover:-translate-y-0.5 ${
          compact ? "min-w-[38px] px-1 py-0.5" : "min-w-[48px] px-1.5 py-1"
        } ${itemHoverClass}`}
      >
        <span
          aria-hidden="true"
          className={`${iconBoxSize} rounded-md bg-[#FFC20E] text-[#14213D] flex items-baseline justify-center pt-1 font-extrabold tracking-tighter shadow-sm shrink-0 ${
            compact ? "text-[11px]" : "text-[12px]"
          }`}
        >
          11<span className="text-[8px] font-bold">hr</span>
        </span>
        <span className={`${compact ? "text-[7.5px]" : "text-[8.5px]"} font-bold leading-none whitespace-nowrap`}>
          {PROJECTS.h11.label}
        </span>
      </a>

      {/* Agenda — Porta Monstros S.A. */}
      <Link
        href={PROJECTS.agenda.href}
        title={PROJECTS.agenda.title}
        className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border transition-transform duration-150 hover:-translate-y-0.5 ${
          compact ? "min-w-[38px] px-1 py-0.5" : "min-w-[48px] px-1.5 py-1"
        } ${activeItemClass}`}
      >
        <span
          aria-hidden="true"
          className={`${iconBoxSize} rounded-md bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-400/60 flex items-center justify-center overflow-hidden shadow-sm shrink-0`}
        >
          <MonstersDoorSymbol size={doorSize} />
        </span>
        <span className={`${compact ? "text-[7.5px]" : "text-[8.5px]"} font-bold leading-none whitespace-nowrap`}>
          {PROJECTS.agenda.label}
        </span>
      </Link>
    </nav>
  );
}
