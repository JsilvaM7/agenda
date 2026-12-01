import React from "react";
import { Calendar } from "lucide-react";
import ConglomerateBar from "@/components/ConglomerateBar";

interface PublicAgendaHeaderProps {
  title: string;
  badge: string;
  description?: string | null;
}

/**
 * Cabeçalho laranja das páginas públicas do cliente com a barra do conglomerado
 * (Scrap BIS1, 11hr e Agenda Porta Monstros S.A.) no canto superior direito.
 */
export default function PublicAgendaHeader({
  title,
  badge,
  description,
}: PublicAgendaHeaderProps) {
  return (
    <header className="relative bg-gradient-to-r from-orange-400 to-orange-500 text-white px-4 pt-3 pb-6 sm:py-6 shadow-lg">
      <div className="flex justify-end mb-3 lg:mb-0 lg:absolute lg:top-3 lg:right-5 z-10">
        <ConglomerateBar variant="orange" />
      </div>
      <div className="max-w-lg mx-auto text-center px-2 sm:px-6">
        <div className="inline-flex items-center gap-1.5 bg-white/20 text-white/90 text-xs font-semibold px-3 py-1 rounded-full mb-3">
          <Calendar className="w-3.5 h-3.5" />
          {badge}
        </div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && (
          <p className="text-orange-100 text-sm mt-1">{description}</p>
        )}
      </div>
    </header>
  );
}
