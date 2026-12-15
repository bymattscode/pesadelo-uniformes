import { SEED_REGISTROS } from "@/lib/seed-data";
import type {
  AtualizacaoRegistroInput,
  NovoRegistroInput,
  RegistroUniforme,
} from "@/types/uniforme";

const STORAGE_KEY = "pesadelo_uniformes_registros_v1";

export class AuthExpiredError extends Error {
  constructor() {
    super("Sessão da Diretoria expirada. Faça login novamente.");
    this.name = "AuthExpiredError";
  }
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function lerRegistrosLocais(): RegistroUniforme[] | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed as RegistroUniforme[];
  } catch {
    return null;
  }
}

export function salvarRegistrosLocais(registros: RegistroUniforme[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(registros));
  } catch {
    // Ignora erro de quota do localStorage sem interromper o fluxo
  }
}

export async function carregarRegistros(opcoes?: {
  forcarServidor?: boolean;
}): Promise<RegistroUniforme[]> {
  const local = lerRegistrosLocais();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch("/api/registros", {
      cache: "no-store",
      signal: controller.signal,
    });
    if (res.ok) {
      const data = (await res.json()) as {
        registros?: RegistroUniforme[];
        source?: "memory" | "sheets";
      };
      if (Array.isArray(data.registros)) {
        // Quando Google Sheets estiver ativo, o servidor e sempre autoritativo (inclusive planilha vazia, sem seed)
        if (data.source === "sheets") {
          salvarRegistrosLocais(data.registros);
          return data.registros;
        }
        // Em modo local/memoria, usa dados do servidor se nao houver cache local
        if (data.registros.length > 0 && (!local || local.length === 0)) {
          salvarRegistrosLocais(data.registros);
          return data.registros;
        }
        // Quando autenticado em modo localStorage, completa dados administrativos vindos do servidor sem perder edicoes locais
        if (opcoes?.forcarServidor && local && local.length > 0) {
          const remotoPorId = new Map(data.registros.map((r) => [r.id, r]));
          const enriquecidos = local.map((r) => {
            const srv = remotoPorId.get(r.id);
            if (!srv) return r;
            return {
              ...r,
              telefone: r.telefone ?? srv.telefone,
              comprovanteUrl: r.comprovanteUrl ?? srv.comprovanteUrl,
              comprovanteNome: r.comprovanteNome ?? srv.comprovanteNome,
              comprovanteEnviadoEm:
                r.comprovanteEnviadoEm ?? srv.comprovanteEnviadoEm,
              entregue: r.entregue ?? srv.entregue,
            };
          });
          salvarRegistrosLocais(enriquecidos);
          return enriquecidos;
        }
      }
    }
  } catch {
    // Fallback para localStorage/seed caso offline ou timeout
  } finally {
    clearTimeout(timeoutId);
  }

  if (local && local.length > 0) {
    return local;
  }

  // Fallback local sem expor telefones no primeiro carregamento anonimo
  const seeded = SEED_REGISTROS.map((r) => ({
    ...r,
    modalidades: [...r.modalidades],
  }));
  salvarRegistrosLocais(seeded);
  return seeded;
}

export async function enviarCriacaoRegistro(
  input: NovoRegistroInput,
): Promise<RegistroUniforme> {
  try {
    const res = await fetch("/api/registros", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (res.ok) {
      const data = (await res.json()) as { registro?: RegistroUniforme };
      if (data.registro) {
        return data.registro;
      }
    } else if (res.status === 400 || res.status === 409) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      if (errData.error) {
        throw new Error(errData.error);
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message && !err.message.includes("fetch")) {
      throw err;
    }
  }

  const fallbackId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `reg-${crypto.randomUUID().slice(0, 8)}`
      : `reg-${Date.now()}`;
  return {
    ...input,
    modalidades: [...input.modalidades],
    id: fallbackId,
    criadoEm: new Date().toISOString(),
  };
}

export async function sincronizarAtualizacaoRemota(
  id: string,
  patch: AtualizacaoRegistroInput,
): Promise<RegistroUniforme | null> {
  const res = await fetch(`/api/registros/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (res.status === 401) {
    throw new AuthExpiredError();
  }
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error ?? "Falha ao atualizar registro.");
  }
  const data = (await res.json().catch(() => ({}))) as {
    registro?: RegistroUniforme;
  };
  return data.registro ?? null;
}

export async function sincronizarRemocaoRemota(id: string): Promise<void> {
  const res = await fetch(`/api/registros/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (res.status === 401) {
    throw new AuthExpiredError();
  }
  if (!res.ok && res.status !== 404) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error ?? "Falha ao remover registro.");
  }
}
