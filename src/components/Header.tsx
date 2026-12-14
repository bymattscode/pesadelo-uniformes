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
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0D13]/90 backdrop-blur-md">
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
            <div className="flex items-center gap-2">
              <span className="font-heading text-base font-bold tracking-tight text-[#F3F4F6] sm:text-lg leading-tight">
                Atlética Pesadelo
              </span>
              <span className="rounded-full border border-[#A91D48]/35 bg-[#A91D48]/15 px-2 py-0.5 font-heading text-[11px] font-semibold text-[#F472B6]">
                AAAEFGA
              </span>
            </div>
            <span className="text-xs text-[#9CA3AF]">
              Universidade de Brasília - Campus Gama • Engenharias
            </span>
          </div>
        </button>

        {/* Controles da direita */}
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <nav
                aria-label="Navegação de área"
                className="flex items-center gap-1 rounded-xl border border-white/[0.07] bg-[#12151E] p-1"
              >
                <button
                  type="button"
                  onClick={() => onChangeView("public")}
                  className={`rounded-lg px-3 py-1.5 font-heading text-xs font-semibold transition-colors ${
                    activeView === "public"
                      ? "bg-white/[0.09] text-white"
                      : "text-[#9CA3AF] hover:text-white"
                  }`}
                >
                  Cadastro público
                </button>
                <button
                  type="button"
                  onClick={() => onChangeView("admin")}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 font-heading text-xs font-semibold transition-colors ${
                    activeView === "admin"
                      ? "bg-[#A91D48] text-white"
                      : "text-[#9CA3AF] hover:text-white"
                  }`}
                >
                  <span>Painel da Diretoria</span>
                  {unresolvedConflictsCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        activeView === "admin"
                          ? "bg-black/25 text-white"
                          : "bg-[#A91D48] text-white"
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
                className="rounded-lg border border-white/[0.08] bg-[#12151E] px-3 py-2 font-heading text-xs font-semibold text-[#9CA3AF] transition-colors hover:border-white/[0.15] hover:text-white"
              >
                Sair
              </button>
            </>
          ) : (
            <span className="hidden rounded-full border border-white/[0.07] bg-[#12151E] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] sm:inline-flex sm:items-center sm:gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A91D48]" />
              Gestão de Uniformes
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
