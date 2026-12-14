"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AthleteRegistrationView } from "@/components/AthleteRegistrationView";
import { BoardLoginModal } from "@/components/BoardLoginModal";
import { Header } from "@/components/Header";
import { detectarConflitos } from "@/lib/conflicts";
import {
  AuthExpiredError,
  carregarRegistros,
  enviarCriacaoRegistro,
  salvarRegistrosLocais,
  sincronizarAtualizacaoRemota,
  sincronizarRemocaoRemota,
} from "@/lib/storage";
import type {
  AtualizacaoRegistroInput,
  NovoRegistroInput,
  RegistroUniforme,
} from "@/types/uniforme";

const AUTH_SESSION_STORAGE_KEY = "pesadelo_diretoria_user";

export function UniformesApp() {
  const [registros, setRegistros] = useState<RegistroUniforme[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [usuarioDiretoria, setUsuarioDiretoria] = useState("pesadelo");
  const [activeView, setActiveView] = useState<"public" | "admin">("public");
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function inicializar() {
      // Valida sessao da diretoria via cookie HttpOnly antes de carregar dados completos
      let autenticado = false;
      try {
        const res = await fetch("/api/auth", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            user?: string;
          };
          if (ativo && data.authenticated) {
            autenticado = true;
            const user = data.user ?? "pesadelo";
            setIsAuthenticated(true);
            setUsuarioDiretoria(user);
            try {
              window.sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, user);
            } catch {
              // Ignora erro de sessionStorage
            }
          } else if (ativo) {
            try {
              window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
            } catch {
              // Ignora erro de sessionStorage
            }
          }
        }
      } catch {
        // Sem bypass de autenticacao em caso de falha de rede
      }

      const lista = await carregarRegistros({ forcarServidor: autenticado });
      if (!ativo) return;
      setRegistros(lista);
      setCarregandoDados(false);
    }

    void inicializar();
    return () => {
      ativo = false;
    };
  }, []);

  const resumoConflitos = useMemo(
    () => detectarConflitos(registros),
    [registros],
  );

  function tratarSessaoExpirada() {
    setIsAuthenticated(false);
    setActiveView("public");
    setLoginModalOpen(true);
    try {
      window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } catch {
      // Ignora erro de sessionStorage
    }
  }

  async function handleRegistrar(input: NovoRegistroInput): Promise<RegistroUniforme> {
    const registro = await enviarCriacaoRegistro(input);
    setRegistros((prev) => {
      const novaLista = [registro, ...prev];
      salvarRegistrosLocais(novaLista);
      return novaLista;
    });
    return registro;
  }

  async function handleAtualizarVarios(
    updates: { id: string; patch: AtualizacaoRegistroInput }[],
  ) {
    if (updates.length === 0) return;

    // Primeiro sincroniza com a API para respeitar validacao e cookie da Diretoria
    try {
      await Promise.all(
        updates.map(({ id, patch }) => sincronizarAtualizacaoRemota(id, patch)),
      );
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        tratarSessaoExpirada();
        return;
      }
      throw err;
    }

    // Atualiza todos os registros atomicamente em uma unica transicao de estado + localStorage
    const patchPorId = new Map(updates.map((u) => [u.id, u.patch]));
    setRegistros((prev) => {
      const novaLista = prev.map((reg) => {
        const patch = patchPorId.get(reg.id);
        if (!patch) return reg;
        return {
          ...reg,
          ...patch,
          modalidades: patch.modalidades
            ? [...patch.modalidades]
            : [...reg.modalidades],
        };
      });
      salvarRegistrosLocais(novaLista);
      return novaLista;
    });
  }

  async function handleAtualizar(id: string, patch: AtualizacaoRegistroInput) {
    await handleAtualizarVarios([{ id, patch }]);
  }

  async function handleRemover(id: string) {
    try {
      await sincronizarRemocaoRemota(id);
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        tratarSessaoExpirada();
        return;
      }
      throw err;
    }

    setRegistros((prev) => {
      const novaLista = prev.filter((reg) => reg.id !== id);
      salvarRegistrosLocais(novaLista);
      return novaLista;
    });
  }

  function handleSecretTrigger() {
    if (isAuthenticated) {
      setActiveView("admin");
    } else {
      setLoginModalOpen(true);
    }
  }

  async function handleLoginSuccess(user: string) {
    setIsAuthenticated(true);
    setUsuarioDiretoria(user);
    setLoginModalOpen(false);
    setActiveView("admin");
    try {
      window.sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, user);
    } catch {
      // Ignora erro de sessionStorage
    }
    // Recarrega registros autenticados para enriquecer dados administrativos (ex: telefone)
    const lista = await carregarRegistros({ forcarServidor: true });
    setRegistros(lista);
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth", { method: "DELETE" });
    } catch {
      // Ignora erro de rede ao encerrar sessao
    }
    try {
      window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } catch {
      // Ignora erro de sessionStorage
    }
    setIsAuthenticated(false);
    setActiveView("public");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#F4F4F5]">
      <Header
        isAuthenticated={isAuthenticated}
        activeView={activeView}
        unresolvedConflictsCount={resumoConflitos.totalAtivos}
        onSecretTrigger={handleSecretTrigger}
        onChangeView={setActiveView}
        onLogout={handleLogout}
      />

      <div className="flex-1">
        {carregandoDados ? (
          <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6">
            <div className="border border-[#232329] bg-[#121215] p-6">
              <p className="font-display text-lg font-bold tracking-[0.06em] text-[#A1A1AA] uppercase">
                Carregando inventário de uniformes AAAEFGA...
              </p>
            </div>
          </div>
        ) : activeView === "admin" && isAuthenticated ? (
          <AdminDashboard
            registros={registros}
            usuarioDiretoria={usuarioDiretoria}
            onAtualizarRegistro={handleAtualizar}
            onAtualizarVarios={handleAtualizarVarios}
            onRemoverRegistro={handleRemover}
          />
        ) : (
          <AthleteRegistrationView
            registros={registros}
            onRegistrar={handleRegistrar}
          />
        )}
      </div>

      <footer className="mt-8 border-t border-[#232329] bg-[#0B0B0E]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-[11px] text-[#71717A] sm:px-6">
          <span>ATLÉTICA PESADELO • AAAEFGA (UnB Campus Gama • Engenharias)</span>
          <span className="tabular-nums">
            Sistema Interno de Gestão de Numeração Oficial
          </span>
        </div>
      </footer>

      <BoardLoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
}
