"use client";

import { useEffect, useState } from "react";
import { PesadeloCrest } from "@/components/PesadeloCrest";

interface BoardLoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: string) => void;
}

export function BoardLoginModal({
  open,
  onClose,
  onSuccess,
}: BoardLoginModalProps) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario, senha }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setErro(data.error ?? "Credenciais inválidas.");
        return;
      }
      setUsuario("");
      setSenha("");
      onSuccess(data.user ?? "pesadelo");
    } catch {
      setErro("Erro de conexão ao validar acesso da Diretoria.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-login-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md border border-[#32323B] bg-[#121215] shadow-2xl">
        {/* Cabecalho */}
        <div className="flex items-start justify-between gap-3 border-b border-[#232329] px-5 py-4">
          <div className="flex items-center gap-3">
            <PesadeloCrest className="h-12 w-12 shrink-0" />
            <div>
              <p className="text-[10px] font-semibold tracking-[0.14em] text-[#A91D48] uppercase">
                AAAEFGA // CONTROLE INTERNO
              </p>
              <h2
                id="board-login-title"
                className="font-display text-xl font-bold tracking-[0.03em] text-[#F4F4F5] uppercase"
              >
                Área Restrita: Acesso exclusivo para Diretoria
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="border border-[#232329] px-2 py-1 text-xs text-[#A1A1AA] hover:border-[#3A3A44] hover:text-white"
          >
            ESC
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label
              htmlFor="dir-usuario"
              className="block text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase"
            >
              Usuário
            </label>
            <input
              id="dir-usuario"
              type="text"
              autoFocus
              required
              autoComplete="username"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="Usuário da diretoria"
              className="mt-1.5 w-full border border-[#232329] bg-[#09090B] px-3 py-2 text-sm text-[#F4F4F5] placeholder-[#52525B] focus:border-[#A91D48] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="dir-senha"
              className="block text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase"
            >
              Senha
            </label>
            <input
              id="dir-senha"
              type="password"
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full border border-[#232329] bg-[#09090B] px-3 py-2 text-sm text-[#F4F4F5] placeholder-[#52525B] focus:border-[#A91D48] focus:outline-none"
            />
          </div>

          {erro && (
            <div
              role="alert"
              className="border border-[#A91D48] bg-[#A91D48]/15 px-3 py-2 text-xs font-medium text-[#FDA4AF]"
            >
              {erro}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#232329] bg-[#09090B] px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:border-[#3A3A44] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={carregando}
              className="bg-[#A91D48] px-5 py-2 text-xs font-bold tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#C22354] disabled:opacity-50"
            >
              {carregando ? "Validando..." : "Entrar no Painel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
