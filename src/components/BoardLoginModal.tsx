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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030305]/82 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-login-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="obsidian-card-dense relative w-full max-w-md overflow-hidden rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_24px_60px_-12px_rgba(0,0,0,0.9)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A91D48]/65 to-transparent"
        />
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] px-6 py-5">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#A91D48]/35 bg-[#060609]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_24px_-8px_rgba(169,29,72,0.5)]">
              <PesadeloCrest className="h-9 w-9 shrink-0" />
            </div>
            <div>
              <h2
                id="board-login-title"
                className="obsidian-heading font-heading text-lg font-bold"
              >
                Área Restrita
              </h2>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                Acesso exclusivo para Diretoria da Atlética Pesadelo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg border border-white/[0.09] bg-[#060609]/90 px-2.5 py-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/[0.16] hover:text-white"
          >
            Fechar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="dir-usuario"
              className="block text-xs font-medium text-[#D4D4D8]"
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
              className="obsidian-input mt-1.5 w-full rounded-lg px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-[#52525B]"
            />
          </div>

          <div>
            <label
              htmlFor="dir-senha"
              className="block text-xs font-medium text-[#D4D4D8]"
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
              className="obsidian-input mt-1.5 w-full rounded-lg px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-[#52525B]"
            />
          </div>

          {erro && (
            <div
              role="alert"
              className="rounded-lg border border-[#C22354]/50 bg-[#A91D48]/15 px-3.5 py-2.5 text-xs font-medium text-[#FDA4AF]"
            >
              {erro}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/[0.09] bg-[#060609]/90 px-4 py-2 font-heading text-xs font-semibold text-[#D4D4D8] transition-colors hover:border-white/[0.16] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={carregando}
              className="obsidian-btn-primary rounded-lg px-5 py-2 font-heading text-xs font-semibold text-white disabled:opacity-50"
            >
              {carregando ? "Validando..." : "Entrar no painel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
