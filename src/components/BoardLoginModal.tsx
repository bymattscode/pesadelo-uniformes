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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-login-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-white/[0.09] bg-[#12151E] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-6 py-5">
          <div className="flex items-center gap-3.5">
            <PesadeloCrest className="h-11 w-11 shrink-0" />
            <div>
              <h2
                id="board-login-title"
                className="font-heading text-lg font-bold text-[#F3F4F6]"
              >
                Área Restrita
              </h2>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">
                Acesso exclusivo para Diretoria da Atlética Pesadelo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg border border-white/[0.08] bg-[#0D1017] px-2.5 py-1 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-white/[0.16] hover:text-white"
          >
            Fechar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="dir-usuario"
              className="block text-xs font-medium text-[#D1D5DB]"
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
              placeholder="Digite o usuário da diretoria"
              className="mt-1.5 w-full rounded-lg border border-white/[0.09] bg-[#0D1017] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder-[#6B7280] transition-colors focus:border-[#A91D48] focus:outline-none focus:ring-1 focus:ring-[#A91D48]/40"
            />
          </div>

          <div>
            <label
              htmlFor="dir-senha"
              className="block text-xs font-medium text-[#D1D5DB]"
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
              placeholder="Digite sua senha"
              className="mt-1.5 w-full rounded-lg border border-white/[0.09] bg-[#0D1017] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder-[#6B7280] transition-colors focus:border-[#A91D48] focus:outline-none focus:ring-1 focus:ring-[#A91D48]/40"
            />
          </div>

          {erro && (
            <div
              role="alert"
              className="rounded-lg border border-[#A91D48]/50 bg-[#A91D48]/15 px-3.5 py-2.5 text-xs font-medium text-[#FDA4AF]"
            >
              {erro}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/[0.08] bg-[#0D1017] px-4 py-2 font-heading text-xs font-semibold text-[#D1D5DB] transition-colors hover:border-white/[0.16] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={carregando}
              className="rounded-lg bg-[#A91D48] px-5 py-2 font-heading text-xs font-semibold text-white transition-colors hover:bg-[#BE2252] disabled:opacity-50"
            >
              {carregando ? "Validando..." : "Entrar no painel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
