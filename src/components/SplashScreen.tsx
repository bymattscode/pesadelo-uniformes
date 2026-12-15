"use client";

import { PesadeloCrest } from "@/components/PesadeloCrest";

interface SplashScreenProps {
  visible: boolean;
  exiting: boolean;
}

export function SplashScreen({ visible, exiting }: SplashScreenProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Carregando Atlética Pesadelo - Gestão de Uniformes"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#07070A] px-6 transition-opacity duration-500 ease-out ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Brilho radial suave em carmim e roxo escuro atras do conteudo central */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle 420px at 50% 45%, rgba(169, 29, 72, 0.22), rgba(88, 28, 135, 0.14) 42%, transparent 72%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Logo oficial em destaque com leve glow carmim */}
        <div className="splash-logo-in relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-28 w-28 rounded-full bg-[#A91D48]/25 blur-2xl"
          />
          <PesadeloCrest
            className="relative h-20 w-20 drop-shadow-[0_0_24px_rgba(169,29,72,0.45)] sm:h-[86px] sm:w-[86px]"
            size={172}
          />
        </div>

        {/* Mensagem principal com revelacao progressiva */}
        <h1 className="splash-reveal-x mt-6 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Bem-vindo à{" "}
          <span className="bg-gradient-to-r from-[#D81B60] via-[#E11D48] to-[#A91D48] bg-clip-text text-transparent">
            Pesadelo
          </span>
        </h1>

        {/* Subtitulo discreto */}
        <p className="splash-fade-up mt-2 text-xs font-medium tracking-wide text-[#A1A1AA] sm:text-sm">
          Gestão de Uniformes • UnB Gama
        </p>

        {/* Barra fina de progresso em degrade carmim */}
        <div className="splash-fade-up mt-7 h-[2.5px] w-[200px] overflow-hidden rounded-full bg-white/[0.08]">
          <div className="splash-progress-fill h-full w-full rounded-full bg-gradient-to-r from-[#A91D48] via-[#E11D48] to-[#BE1E56] shadow-[0_0_12px_rgba(225,29,72,0.65)]" />
        </div>
      </div>
    </div>
  );
}
