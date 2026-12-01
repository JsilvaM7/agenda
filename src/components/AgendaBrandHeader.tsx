import React from "react";
import { Calendar } from "lucide-react";
import MonstersDoorSymbol from "@/components/MonstersDoorSymbol";

/**
 * Cabeçalho de marca da Agenda com ícone e título no topo
 * e o símbolo da porta do Monstros S.A. posicionado entre eles e o card de login/cadastro.
 */
export default function AgendaBrandHeader() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginBottom: "1.1rem",
      }}
    >
      {/* Ícone + Agenda mais no alto */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginBottom: "0.9rem",
        }}
      >
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: 18,
            background: "linear-gradient(135deg, #fb923c, #ea580c)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 18px 36px rgba(251,146,60,0.32)",
            marginBottom: "0.7rem",
          }}
        >
          <Calendar style={{ width: 32, height: 32, color: "white" }} />
        </div>
        <h1
          style={{
            fontSize: "2.35rem",
            fontWeight: 800,
            color: "#f97316",
            letterSpacing: "-1px",
            lineHeight: 1.05,
            margin: 0,
          }}
        >
          Agenda
        </h1>
      </div>

      {/* Porta do Monstros S.A. entre o cabeçalho da Agenda e o card de login */}
      <MonstersDoorSymbol size={68} />
    </div>
  );
}
