import React from "react";
import { Calendar } from "lucide-react";
import MonstersDoorSymbol from "@/components/MonstersDoorSymbol";

interface PublicAgendaHeaderProps {
  title: string;
  badge: string;
  description?: string | null;
}

/**
 * Cabeçalho laranja das páginas públicas do cliente com a porta do Monstros S.A. no canto superior direito.
 */
export default function PublicAgendaHeader({
  title,
  badge,
  description,
}: PublicAgendaHeaderProps) {
  return (
    <header className="relative bg-gradient-to-r from-orange-400 to-orange-500 text-white px-4 py-6 shadow-lg">
      <div className="absolute top-2.5 right-3 sm:top-3 sm:right-6 pointer-events-none">
        <MonstersDoorSymbol size={44} />
      </div>
      <div className="max-w-lg mx-auto text-center px-10 sm:px-14">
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
