"use client";

import { useEffect, useState } from "react";
import { PesadeloCrest } from "@/components/PesadeloCrest";

interface SplashScreenProps {
  visible: boolean;
  exiting: boolean;
  ready: boolean;
  onExited?: () => void;
}

export function SplashScreen({
  visible,
  exiting,
  ready,
  onExited,
}: SplashScreenProps) {
  const [progressStarted, setProgressStarted] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const frameId = window.requestAnimationFrame(() => {
        setProgressStarted(true);
      });
      return () => window.cancelAnimationFrame(frameId);
    }

    // Sincroniza o inicio do preenchimento com a entrada visivel do Beat 4 (1060ms)
    const timerId = window.setTimeout(() => {
      setProgressStarted(true);
    }, 1060);
    return () => window.clearTimeout(timerId);
  }, []);

  if (!visible) return null;

  const progressTransform = ready
    ? "translateX(0%)"
    : progressStarted
      ? "translateX(-14%)"
      : "translateX(-96%)";

  const progressTransitionClass = ready
    ? "transition-transform duration-[540ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-150"
    : "transition-transform duration-[1220ms] ease-[cubic-bezier(0.22,0.8,0.36,1)] motion-reduce:duration-150";

  return (
    <div
      aria-label="Carregando Atlética Pesadelo - Gestão de Uniformes"
      onTransitionEnd={(e) => {
        if (
          exiting &&
          e.target === e.currentTarget &&
          e.propertyName === "opacity"
        ) {
          onExited?.();
        }
      }}
      className={`splash-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#050507] px-6 select-none ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Camada 1: Grade arquitetonica ultra-sutil mascarada ao centro */}
      <div
        aria-hidden="true"
        className="splash-arch-grid pointer-events-none absolute inset-0"
      />

      {/* Camada 2: Iluminacao ambiente em camadas (carmim Pesadelo + roxo-ameixa profundo) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 520px 380px at 50% 44%, rgba(169, 29, 72, 0.24), rgba(88, 28, 135, 0.14) 44%, transparent 72%), radial-gradient(ellipse 420px 320px at 58% 52%, rgba(88, 28, 135, 0.16), transparent 68%), radial-gradient(circle 220px at 44% 38%, rgba(225, 29, 72, 0.08), transparent 70%)",
        }}
      />

      {/* Camada 3: Grao fino fotografico via SVG inline (zero rede externa) */}
      <div
        aria-hidden="true"
        className="splash-noise-layer pointer-events-none absolute inset-0 opacity-[0.032] mix-blend-overlay"
      />

      {/* Camada 4: Vinheta limpa de bordas para foco central */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 76% 74% at 50% 48%, transparent 42%, rgba(2, 2, 4, 0.88) 100%)",
        }}
      />

      {/* Conteudo central com saida coordenada */}
      <div
        className={`splash-content-exit relative z-10 flex w-full max-w-md flex-col items-center text-center ${
          exiting ? "splash-content-exiting" : ""
        }`}
      >
        {/* Beat 1: Hero Crest em moldura dark glass com halo carmim e reflexo unico */}
        <div className="splash-crest-in relative flex items-center justify-center">
          {/* Halo difuso suave atras do escudo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-40 w-40 rounded-full blur-2xl"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(169, 29, 72, 0.34) 0%, rgba(88, 28, 135, 0.2) 52%, transparent 76%)",
            }}
          />

          {/* Anel externo arquitetonico com marcadores sutis */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute flex h-[152px] w-[152px] items-center justify-center rounded-full border border-white/[0.05] sm:h-[164px] sm:w-[164px]"
          >
            <span className="absolute -top-px h-1.5 w-px bg-white/25" />
            <span className="absolute -bottom-px h-1.5 w-px bg-white/15" />
            <span className="absolute -left-px h-px w-1.5 bg-[#A91D48]/50" />
            <span className="absolute -right-px h-px w-1.5 bg-[#A91D48]/50" />
          </div>

          {/* Halo principal translucido com borda carmim e brilho metalico interno */}
          <div className="relative flex h-[132px] w-[132px] items-center justify-center rounded-full border border-[#A91D48]/35 bg-[#09090D]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-1px_0_rgba(169,29,72,0.18),0_22px_50px_-16px_rgba(0,0,0,0.92),0_0_42px_-12px_rgba(169,29,72,0.38)] backdrop-blur-md sm:h-[144px] sm:w-[144px]">
            {/* Escudo oficial Atlética Pesadelo */}
            <PesadeloCrest
              className="relative z-10 h-[104px] w-[104px] drop-shadow-[0_10px_24px_rgba(0,0,0,0.78)] sm:h-[112px] sm:w-[112px]"
              size={224}
            />

            {/* Reflexo de luz unico varrendo o emblema (100% GPU transform) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-full"
            >
              <div className="splash-crest-sweep absolute -top-[30%] left-0 h-[160%] w-[46%] bg-gradient-to-r from-transparent via-white/[0.26] to-transparent" />
            </div>
          </div>
        </div>

        {/* Beat 2: Eyebrow institucional com hairlines horizontais */}
        <div className="mt-8 flex max-w-full items-center justify-center gap-2.5 sm:gap-4">
          <span
            aria-hidden="true"
            className="splash-hairline-left h-px w-6 shrink-0 bg-gradient-to-r from-transparent via-[#A91D48]/60 to-white/25 sm:w-14"
          />
          <p className="splash-eyebrow-in whitespace-nowrap font-heading text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A1A1AA] sm:text-[11px] sm:tracking-[0.28em]">
            AAAEFGA • UNB CAMPUS GAMA
          </p>
          <span
            aria-hidden="true"
            className="splash-hairline-right h-px w-6 shrink-0 bg-gradient-to-l from-transparent via-[#A91D48]/60 to-white/25 sm:w-14"
          />
        </div>

        {/* Beat 3: Titulo principal com mascara vertical escalonada e brilho metalico */}
        <h1 className="mt-3.5 flex flex-wrap items-baseline justify-center gap-x-[0.26em] font-heading text-[1.75rem] font-extrabold leading-[1.12] tracking-[-0.03em] sm:text-[2.45rem]">
          <span className="-my-1 inline-block overflow-hidden py-1">
            <span className="splash-word-1 obsidian-heading inline-block whitespace-nowrap">
              Bem-vindo
            </span>
          </span>
          <span className="-my-1 inline-block overflow-hidden py-1">
            <span className="splash-word-2 obsidian-heading inline-block whitespace-nowrap">
              à
            </span>
          </span>
          <span className="-my-1 inline-block overflow-hidden py-1">
            <span className="splash-word-3 relative inline-block whitespace-nowrap">
              <span className="splash-pesadelo-metallic whitespace-nowrap">
                Pesadelo
              </span>
              <span
                aria-hidden="true"
                className="splash-pesadelo-shimmer pointer-events-none absolute inset-0 select-none whitespace-nowrap"
              >
                Pesadelo
              </span>
            </span>
          </span>
        </h1>

        {/* Beat 4: Trilha ultra-fina 2px com ponta luminosa GPU-accelerated + status */}
        <div className="splash-beat-4 mt-8 flex flex-col items-center">
          <div
            aria-hidden="true"
            className="relative h-[2px] w-[220px] rounded-full bg-white/[0.08]"
          >
            {/* Preenchimento interno recortado na trilha */}
            <div className="absolute inset-0 overflow-hidden rounded-full">
              <div
                className={`h-full w-full rounded-full bg-gradient-to-r from-[#581C87]/85 via-[#A91D48] to-[#F43F5E] ${progressTransitionClass}`}
                style={{ transform: progressTransform }}
              />
            </div>

            {/* Carregador da ponta luminosa sincronizado no mesmo eixo translateX */}
            <div
              className={`pointer-events-none absolute inset-0 ${progressTransitionClass}`}
              style={{ transform: progressTransform }}
            >
              <div
                className={`absolute right-0 top-1/2 flex -translate-y-1/2 translate-x-1/2 items-center justify-center transition-opacity duration-300 motion-reduce:transition-none ${
                  progressStarted || ready ? "opacity-100" : "opacity-0"
                }`}
              >
                <span className="absolute h-3 w-4 rounded-full bg-[#F43F5E]/65 blur-[4px]" />
                <span className="relative h-[4px] w-[4px] rounded-full bg-[#FFF1F2] shadow-[0_0_8px_rgba(244,63,94,0.95)]" />
              </div>
            </div>
          </div>

          {/* Legenda de status com transicao limpa entre sincronizando e pronto */}
          <div
            role="status"
            aria-live="polite"
            aria-busy={!ready}
            className="relative mt-3.5 h-4 w-[220px] overflow-hidden text-center"
          >
            <span
              aria-hidden={ready}
              className={`absolute inset-0 flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.04em] text-[#8E8E98] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-opacity ${
                ready
                  ? "-translate-y-full opacity-0 motion-reduce:translate-y-0"
                  : "translate-y-0 opacity-100"
              }`}
            >
              <span
                aria-hidden="true"
                className="splash-dot-pulse h-1 w-1 rounded-full bg-[#E11D48]"
              />
              <span>Sincronizando numeração...</span>
            </span>

            <span
              aria-hidden={!ready}
              className={`absolute inset-0 flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.04em] text-[#E4E4E9] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-opacity ${
                ready
                  ? "translate-y-0 opacity-100"
                  : "translate-y-full opacity-0 motion-reduce:translate-y-0"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.75)]"
              />
              <span>Tudo pronto</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
