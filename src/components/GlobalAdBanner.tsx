"use client";

import React, { useEffect, useState } from "react";

interface AdEntry {
  foto: string;
  link?: string;
}

const DATA_URLS = [
  "https://e-dolphin.info/data.json",
  "https://raw.githubusercontent.com/JsilvaM7/11hr/main/data.json",
];

function isValidHttpUrl(url?: string): boolean {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}

function getBrtHourIndex(): number {
  return ((Math.floor((Date.now() - 3 * 3600000) / 3600000) % 24) + 24) % 24;
}

function extractGeneralAds(data: {
  anuncios_geral?: Array<{ foto?: string; link?: string }>;
  anuncios?: Array<{ foto?: string; link?: string; alvo?: string }>;
}): AdEntry[] {
  const geral = (data.anuncios_geral || [])
    .filter((item) => isValidHttpUrl(item.foto))
    .slice(0, 24)
    .map((item) => ({ foto: item.foto!.trim(), link: item.link?.trim() || "" }));

  if (geral.length > 0) return geral;

  return (data.anuncios || [])
    .filter(
      (item) =>
        (item.alvo || "todas").trim() === "todas" && isValidHttpUrl(item.foto)
    )
    .slice(0, 24)
    .map((item) => ({ foto: item.foto!.trim(), link: item.link?.trim() || "" }));
}

/**
 * Widget flutuante de Publicidade Geral idêntico ao 11hr,
 * sincronizado com o painel admin do 11hr e com rotação automática a cada hora.
 */
export default function GlobalAdBanner() {
  const [ads, setAds] = useState<AdEntry[]>([]);
  const [hourSlot, setHourSlot] = useState<number>(() => getBrtHourIndex());
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadAds() {
      for (const base of DATA_URLS) {
        try {
          const res = await fetch(`${base}?v=${Date.now()}`, { cache: "no-store" });
          if (!res.ok) continue;
          const json = await res.json();
          const parsed = extractGeneralAds(json);
          if (!cancelled) {
            setAds(parsed);
            setHourSlot(getBrtHourIndex());
          }
          return;
        } catch {
          // try fallback URL
        }
      }
    }

    loadAds();
    const refreshDataTimer = setInterval(loadAds, 5 * 60 * 1000);
    const hourCheckTimer = setInterval(() => {
      const nextHour = getBrtHourIndex();
      setHourSlot((prev) => (prev === nextHour ? prev : nextHour));
    }, 30 * 1000);

    return () => {
      cancelled = true;
      clearInterval(refreshDataTimer);
      clearInterval(hourCheckTimer);
    };
  }, []);

  if (!ads.length) return null;

  const currentAd = ads[hourSlot % ads.length];
  if (!currentAd || !isValidHttpUrl(currentAd.foto)) return null;

  const hasLink = isValidHttpUrl(currentAd.link);

  return (
    <div
      className="fixed bottom-3 right-2.5 md:bottom-auto md:top-[82px] md:right-3 z-40 w-[142px] md:w-[170px] rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.35)] flex flex-col items-stretch transition-all duration-300"
      aria-label="Publicidade"
    >
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="flex items-center justify-between bg-[#14213D] text-white font-bold text-[9px] tracking-[0.08em] px-2.5 py-1.5 rounded-t-xl cursor-pointer select-none border-0 w-full"
        aria-expanded={!collapsed}
      >
        <span>PUBLICIDADE</span>
        <span
          className="text-[10px] leading-none transition-transform duration-300"
          style={{ transform: collapsed ? "rotate(0deg)" : "rotate(180deg)" }}
        >
          ▾
        </span>
      </button>
      <div
        className="overflow-hidden bg-white border border-[#D9DEE8] border-t-0 rounded-b-xl transition-all duration-300"
        style={{
          maxHeight: collapsed ? "0px" : "220px",
          opacity: collapsed ? 0 : 1,
        }}
      >
        {hasLink ? (
          <a href={currentAd.link} target="_blank" rel="noopener noreferrer" className="block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentAd.foto}
              alt="Anúncio"
              className="w-full block object-cover rounded-b-xl cursor-pointer"
            />
          </a>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={currentAd.foto}
            alt="Anúncio"
            className="w-full block object-cover rounded-b-xl"
          />
        )}
      </div>
    </div>
  );
}
