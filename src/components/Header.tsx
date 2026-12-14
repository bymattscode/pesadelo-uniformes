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
    <header className="sticky top-0 z-30 border-b border-[#232329] bg-[#0B0B0E]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Area da Logo: 5 cliques consecutivos abrem o acesso da Diretoria */}
        <button
          type="button"
          onClick={handleLogoClick}
          className="group flex items-center gap-3 text-left select-none focus:outline-none"
          aria-label="Atlética Pesadelo AAAEFGA"
        >
          <PesadeloCrest className="h-11 w-11 shrink-0 transition-transform duration-150 group-active:scale-95" />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-extrabold tracking-[0.06em] text-[#F4F4F5] uppercase leading-none">
                ATLÉTICA PESADELO
              </span>
              <span className="hidden border border-[#232329] bg-[#121215] px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#A91D48] uppercase sm:inline-block">
                KIT ROOM
              </span>
            </div>
            <span className="mt-0.5 text-[10px] font-medium tracking-[0.14em] text-[#8E8E98] uppercase">
              AAAEFGA // UNB GAMA • ENGENHARIAS
            </span>
          </div>
        </button>

        {/* Lado direito: selo tecnico no modo publico ou navegacao da diretoria quando autenticado */}
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <nav
                aria-label="Navegação de área"
                className="flex items-center border border-[#232329] bg-[#121215] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => onChangeView("public")}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeView === "public"
                      ? "bg-[#232329] text-[#F4F4F5]"
                      : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                  }`}
                >
                  Cadastro Público
                </button>
                <button
                  type="button"
                  onClick={() => onChangeView("admin")}
                  className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeView === "admin"
                      ? "bg-[#A91D48] text-white"
                      : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                  }`}
                >
                  <span>Painel Diretoria</span>
                  {unresolvedConflictsCount > 0 && (
                    <span
                      className={`tabular-nums px-1.5 py-0.2 text-[10px] font-bold ${
                        activeView === "admin"
                          ? "bg-black/30 text-white"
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
                className="border border-[#232329] bg-[#121215] px-2.5 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-[#3A3A44] hover:text-[#F4F4F5]"
              >
                Sair
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2 border border-[#232329] bg-[#121215] px-2.5 py-1.5">
              <span className="h-1.5 w-1.5 bg-[#A91D48]" />
              <span className="text-[11px] font-medium tracking-[0.08em] text-[#A1A1AA] uppercase">
                NUMERAÇÃO OFICIAL 00-99
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
