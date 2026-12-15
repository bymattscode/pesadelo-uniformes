"use client";

import { useRef } from "react";
import { PesadeloCrest } from "@/components/PesadeloCrest";

interface HeaderProps {
  isAuthenticated: boolean;
  activeView: "public" | "admin";
  unresolvedConflictsCount: number;
  onSecretTrigger: () => void;
  onChangeView: (view: "public" | "admin") => void;
  onLogout: () => void;
}

const CLICK_WINDOW_MS = 3000;
const REQUIRED_CLICKS = 5;

export function Header({
  isAuthenticated,
  activeView,
  unresolvedConflictsCount,
  onSecretTrigger,
  onChangeView,
  onLogout,
}: HeaderProps) {
  const clickTimestampsRef = useRef<number[]>([]);

  function handleLogoClick() {
    const now = Date.now();
    const recent = clickTimestampsRef.current.filter(
      (ts) => now - ts <= CLICK_WINDOW_MS,
    );
    recent.push(now);

    if (recent.length >= REQUIRED_CLICKS) {
      clickTimestampsRef.current = [];
      onSecretTrigger();
    } else {
      clickTimestampsRef.current = recent;
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#050507]/75 backdrop-blur-xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-[#A91D48]/55 to-transparent"
      />
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Area da Logo: 5 cliques consecutivos abrem o acesso da Diretoria */}
        <button
          type="button"
          onClick={handleLogoClick}
          className="group flex items-center gap-3 text-left select-none focus:outline-none"
          aria-label="Atlética Pesadelo AAAEFGA"
        >
          <PesadeloCrest className="h-10 w-10 shrink-0 transition-transform duration-150 group-active:scale-95" />
          <div className="flex flex-col">
            <span className="font-heading text-base font-bold leading-tight tracking-tight text-white sm:text-lg">
              Atlética{" "}
              <span className="relative inline-block whitespace-nowrap">
                <span className="splash-pesadelo-metallic inline-block whitespace-nowrap drop-shadow-[0_0_12px_rgba(225,29,72,0.35)]">
                  Pesadelo
                </span>
                <span
                  aria-hidden="true"
                  className="header-pesadelo-shimmer pointer-events-none absolute inset-0 select-none whitespace-nowrap"
                >
                  Pesadelo
                </span>
              </span>
            </span>
            <span className="text-xs text-[#71717A]">UnB Gama</span>
          </div>
        </button>

        {/* Controles da direita */}
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <nav
                aria-label="Navegação de área"
                className="flex items-center gap-1 rounded-xl border border-white/[0.09] bg-[#0B0B10]/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => onChangeView("public")}
                  className={`rounded-lg px-3 py-1.5 font-heading text-xs font-semibold transition-all ${
                    activeView === "public"
                      ? "bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "text-[#A1A1AA] hover:text-white"
                  }`}
                >
                  Cadastro público
                </button>
                <button
                  type="button"
                  onClick={() => onChangeView("admin")}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 font-heading text-xs font-semibold transition-all ${
                    activeView === "admin"
                      ? "obsidian-btn-primary text-white"
                      : "text-[#A1A1AA] hover:text-white"
                  }`}
                >
                  <span>Painel da Diretoria</span>
                  {unresolvedConflictsCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        activeView === "admin"
                          ? "bg-black/30 text-white"
                          : "bg-[#BE1E56] text-white"
                      }`}
                    >
                      {unresolvedConflictsCount}
                    </span>
                  )}
                </button>
              </nav>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-white/[0.09] bg-[#0B0B10]/80 px-3 py-2 font-heading text-xs font-semibold text-[#A1A1AA] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-md transition-colors hover:border-white/[0.16] hover:text-white"
              >
                Sair
              </button>
            </>
          ) : (
            <span className="hidden rounded-full border border-white/[0.09] bg-[#0B0B10]/80 px-3.5 py-1.5 text-xs font-medium text-[#A1A1AA] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md sm:inline-flex sm:items-center sm:gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#BE1E56] shadow-[0_0_8px_rgba(190,30,86,0.85)]" />
              Gestão de Uniformes
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
