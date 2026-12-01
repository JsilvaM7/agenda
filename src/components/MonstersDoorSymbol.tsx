"use client";

import React, { useId } from "react";
import { useI18n } from "@/components/I18nProvider";

interface MonstersDoorSymbolProps {
  size?: number;
  className?: string;
}

/**
 * Ícone estilizado inspirado na porta de estação do Monstros S.A.
 * (moldura metálica com luz vermelha no topo + porta floral clássica).
 */
export default function MonstersDoorSymbol({
  size = 76,
  className = "",
}: MonstersDoorSymbolProps) {
  const { messages } = useI18n();
  const uid = useId();
  const shadowId = `doorShadow-${uid}`;
  const frameId = `metalFrame-${uid}`;
  const woodId = `doorWood-${uid}`;
  const height = Math.round(size * 1.32);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 96 126"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={messages.common.doorAria}
    >
      <defs>
        <filter id={shadowId} x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#7c2d12" floodOpacity="0.22" />
        </filter>
        <linearGradient id={frameId} x1="14" y1="16" x2="82" y2="118" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={woodId} x1="25" y1="24" x2="71" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdf2f8" />
          <stop offset="55%" stopColor="#fbcfe8" />
          <stop offset="100%" stopColor="#f9a8d4" />
        </linearGradient>
      </defs>

      <g filter={`url(#${shadowId})`}>
        {/* Luz indicadora vermelha no topo da estação */}
        <circle cx="48" cy="11" r="8" fill="#fecaca" fillOpacity="0.45" />
        <rect x="41" y="13" width="14" height="5" rx="2" fill="#1e293b" />
        <path d="M43 13C43 9.5 45.2 7 48 7C50.8 7 53 9.5 53 13H43Z" fill="#ef4444" />
        <circle cx="46.5" cy="10.2" r="1.4" fill="#fee2e2" />

        {/* Garras/trilhos laterais mecânicos */}
        <rect x="10" y="34" width="6" height="14" rx="2" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="80" y="34" width="6" height="14" rx="2" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="10" y="84" width="6" height="14" rx="2" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="80" y="84" width="6" height="14" rx="2" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />

        {/* Moldura metálica externa */}
        <rect
          x="15"
          y="17"
          width="66"
          height="100"
          rx="7"
          fill={`url(#${frameId})`}
          stroke="#e2e8f0"
          strokeWidth="1.5"
        />

        {/* Rebites da moldura */}
        <circle cx="20" cy="22" r="1.3" fill="#cbd5e1" />
        <circle cx="76" cy="22" r="1.3" fill="#cbd5e1" />
        <circle cx="20" cy="112" r="1.3" fill="#cbd5e1" />
        <circle cx="76" cy="112" r="1.3" fill="#cbd5e1" />

        {/* Base/batente inferior */}
        <rect x="12" y="114" width="72" height="6" rx="3" fill="#1e293b" />

        {/* Folha da porta rosa pastel */}
        <rect
          x="23"
          y="25"
          width="50"
          height="86"
          rx="3"
          fill={`url(#${woodId})`}
          stroke="#f472b6"
          strokeWidth="1.5"
        />

        {/* Painéis superiores da porta */}
        <rect x="28" y="31" width="17" height="27" rx="2" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.2" />
        <rect x="51" y="31" width="17" height="27" rx="2" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.2" />

        {/* Painéis inferiores da porta */}
        <rect x="28" y="66" width="17" height="37" rx="2" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.2" />
        <rect x="51" y="66" width="17" height="37" rx="2" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.2" />

        {/* Florzinha roxa no painel esquerdo superior */}
        <g transform="translate(36.5, 43)">
          <circle cx="0" cy="-4" r="2.2" fill="#c084fc" />
          <circle cx="3.8" cy="-1.2" r="2.2" fill="#c084fc" />
          <circle cx="2.4" cy="3.2" r="2.2" fill="#c084fc" />
          <circle cx="-2.4" cy="3.2" r="2.2" fill="#c084fc" />
          <circle cx="-3.8" cy="-1.2" r="2.2" fill="#c084fc" />
          <circle cx="0" cy="0" r="2" fill="#fde047" />
          <path d="M0 5V10" stroke="#4ade80" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Florzinha lilás no painel direito inferior */}
        <g transform="translate(59.5, 83)">
          <circle cx="0" cy="-3.5" r="2" fill="#a855f7" />
          <circle cx="3.3" cy="-1" r="2" fill="#a855f7" />
          <circle cx="2" cy="2.8" r="2" fill="#a855f7" />
          <circle cx="-2" cy="2.8" r="2" fill="#a855f7" />
          <circle cx="-3.3" cy="-1" r="2" fill="#a855f7" />
          <circle cx="0" cy="0" r="1.8" fill="#fde047" />
          <path d="M0 4.5V9" stroke="#4ade80" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        {/* Maçaneta dourada */}
        <circle cx="66.5" cy="63" r="4" fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
        <circle cx="65.5" cy="61.8" r="1.3" fill="#fef08a" />
      </g>
    </svg>
  );
}
