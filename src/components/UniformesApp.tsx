"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AthleteRegistrationView } from "@/components/AthleteRegistrationView";
import { BoardLoginModal } from "@/components/BoardLoginModal";
import { Header } from "@/components/Header";
import { SplashScreen } from "@/components/SplashScreen";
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
const SPLASH_MIN_DURATION_MS = 1100;
const SPLASH_FADE_OUT_MS = 500;

function aplicarPatchRegistro(
  reg: RegistroUniforme,
  patch: AtualizacaoRegistroInput,
): RegistroUniforme {
  return {
    ...reg,
    ...(patch.nomeCompleto !== undefined ? { nomeCompleto: patch.nomeCompleto } : {}),
    ...(patch.nomeCamisa !== undefined ? { nomeCamisa: patch.nomeCamisa } : {}),
    ...(patch.telefone !== undefined ? { telefone: patch.telefone } : {}),
    ...(patch.numero !== undefined ? { numero: patch.numero } : {}),
    ...(patch.tamanho !== undefined ? { tamanho: patch.tamanho } : {}),
    ...(patch.situacao !== undefined ? { situacao: patch.situacao } : {}),
    ...(patch.pagamento !== undefined ? { pagamento: patch.pagamento } : {}),
    ...(patch.resolucaoConflito !== undefined
      ? { resolucaoConflito: patch.resolucaoConflito }
      : {}),
    ...(patch.comprovanteUrl !== undefined
      ? { comprovanteUrl: patch.comprovanteUrl || undefined }
      : {}),
    ...(patch.comprovanteNome !== undefined
      ? { comprovanteNome: patch.comprovanteNome || undefined }
      : {}),
    ...(patch.comprovanteEnviadoEm !== undefined
      ? { comprovanteEnviadoEm: patch.comprovanteEnviadoEm || undefined }
      : {}),
    ...(patch.entregue !== undefined ? { entregue: patch.entregue } : {}),
    modalidades: patch.modalidades
      ? [...patch.modalidades]
      : [...reg.modalidades],
  };
}

export function UniformesApp() {
  const [registros, setRegistros] = useState<RegistroUniforme[]>([]);
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [usuarioDiretoria, setUsuarioDiretoria] = useState("pesadelo");
  const [activeView, setActiveView] = useState<"public" | "admin">("public");
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  useEffect(() => {
    let ativo = true;
    let fadeTimeoutId: ReturnType<typeof setTimeout> | null = null;

    async function inicializar() {
      const inicio = Date.now();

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

      // Garante tempo minimo de exibicao para completar a abertura sem piscar
      const decorrido = Date.now() - inicio;
      const restante = Math.max(0, SPLASH_MIN_DURATION_MS - decorrido);
      if (restante > 0) {
        await new Promise((resolve) => setTimeout(resolve, restante));
      }
      if (!ativo) return;

      setSplashExiting(true);
      fadeTimeoutId = setTimeout(() => {
        if (ativo) setSplashVisible(false);
      }, SPLASH_FADE_OUT_MS);
    }

    void inicializar();
    return () => {
      ativo = false;
      if (fadeTimeoutId) clearTimeout(fadeTimeoutId);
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

    // Primeiro sincroniza com a API para respeitar validacao, cookie da Diretoria e URLs retornadas (ex: Google Drive)
    let atualizadosRemotos: (RegistroUniforme | null)[];
    try {
      atualizadosRemotos = await Promise.all(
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
    const remotoPorId = new Map<string, RegistroUniforme>();
    for (const r of atualizadosRemotos) {
      if (r) remotoPorId.set(r.id, r);
    }
    setRegistros((prev) => {
      const novaLista = prev.map((reg) => {
        const remoto = remotoPorId.get(reg.id);
        if (remoto) return remoto;
        const patch = patchPorId.get(reg.id);
        return patch ? aplicarPatchRegistro(reg, patch) : reg;
      });
      salvarRegistrosLocais(novaLista);
      return novaLista;
    });
  }

  async function handleAtualizar(id: string, patch: AtualizacaoRegistroInput) {
    await handleAtualizarVarios([{ id, patch }]);
  }

  async function handleDividirRegistro(params: {
    registroOriginalId: string;
    patchOriginal: AtualizacaoRegistroInput;
    novoRegistro: NovoRegistroInput;
    patchesIrmaos?: { id: string; patch: AtualizacaoRegistroInput }[];
  }) {
    const { registroOriginalId, patchOriginal, novoRegistro, patchesIrmaos = [] } =
      params;

    // 1. Cria o novo registro na modalidade conflitante (valida disponibilidade no servidor)
    const registroCriado = await enviarCriacaoRegistro(novoRegistro);

    // 2. Atualiza o registro original (e eventuais irmaos) removendo a modalidade conflitante
    const updates = [
      { id: registroOriginalId, patch: patchOriginal },
      ...patchesIrmaos,
    ];
    let atualizadosRemotos: (RegistroUniforme | null)[];
    try {
      atualizadosRemotos = await Promise.all(
        updates.map(({ id, patch }) => sincronizarAtualizacaoRemota(id, patch)),
      );
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        tratarSessaoExpirada();
        return;
      }
      throw err;
    }

    // 3. Atualiza estado e localStorage atomicamente sem recarregar a pagina
    const patchPorId = new Map(updates.map((u) => [u.id, u.patch]));
    const remotoPorId = new Map<string, RegistroUniforme>();
    for (const r of atualizadosRemotos) {
      if (r) remotoPorId.set(r.id, r);
    }
    setRegistros((prev) => {
      const atualizados = prev.map((reg) => {
        const remoto = remotoPorId.get(reg.id);
        if (remoto) return remoto;
        const patch = patchPorId.get(reg.id);
        return patch ? aplicarPatchRegistro(reg, patch) : reg;
      });
      const novaLista = [registroCriado, ...atualizados];
      salvarRegistrosLocais(novaLista);
      return novaLista;
    });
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
    <div className="relative flex min-h-screen flex-col bg-[#050507] text-[#F4F4F6]">
      {/* Iluminacao ambiente fixa combinando carmim Pesadelo e roxo-ameixa escuro */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 68% 46% at 32% -8%, rgba(169, 29, 72, 0.16), transparent 68%), radial-gradient(ellipse 60% 44% at 72% -10%, rgba(88, 28, 135, 0.12), transparent 68%)",
        }}
      />

      <Header
        isAuthenticated={isAuthenticated}
        activeView={activeView}
        unresolvedConflictsCount={resumoConflitos.totalAtivos}
        onSecretTrigger={handleSecretTrigger}
        onChangeView={setActiveView}
        onLogout={handleLogout}
      />

      <div className="relative z-10 flex-1">
        {activeView === "admin" && isAuthenticated ? (
          <AdminDashboard
            registros={registros}
            usuarioDiretoria={usuarioDiretoria}
            onAtualizarRegistro={handleAtualizar}
            onAtualizarVarios={handleAtualizarVarios}
            onDividirRegistro={handleDividirRegistro}
            onRemoverRegistro={handleRemover}
          />
        ) : (
          <AthleteRegistrationView
            registros={registros}
            onRegistrar={handleRegistrar}
          />
        )}
      </div>

      <SplashScreen visible={splashVisible} exiting={splashExiting} />

      <footer className="relative z-10 mt-10 border-t border-white/[0.06] bg-[#050507]/80">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[#71717A] sm:px-6">
          <span>Atlética Pesadelo • AAAEFGA (Universidade de Brasília - Campus Gama)</span>
          <span>Sistema de Gestão de Uniformes</span>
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
