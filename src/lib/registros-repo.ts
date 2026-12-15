import { formatarNumeroCamisa } from "@/lib/conflicts";
import { SEED_REGISTROS } from "@/lib/seed-data";
import {
  TAMANHOS_UNIFORME,
  type AtualizacaoRegistroInput,
  type NovoRegistroInput,
  type RegistroUniforme,
  type ResolucaoConflito,
  type SituacaoUniforme,
  type StatusPagamento,
  type TamanhoUniforme,
} from "@/types/uniforme";

export interface RegistrosRepository {
  list(): Promise<RegistroUniforme[]>;
  create(input: NovoRegistroInput): Promise<RegistroUniforme>;
  update(id: string, patch: AtualizacaoRegistroInput): Promise<RegistroUniforme | null>;
  remove(id: string): Promise<boolean>;
}

export function isGoogleSheetsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SHEETS_WEBAPP_URL?.trim() &&
      process.env.GOOGLE_SHEETS_TOKEN?.trim(),
  );
}

function getGoogleSheetsConfig(): { url: string; token: string } {
  return {
    url: (process.env.GOOGLE_SHEETS_WEBAPP_URL ?? "").trim(),
    token: (process.env.GOOGLE_SHEETS_TOKEN ?? "").trim(),
  };
}

function parseModalidades(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fallback para lista separada por virgula
      }
    }
    return trimmed
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function parseBoolean(raw: unknown): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") {
    const norm = raw.trim().toLowerCase();
    return norm === "true" || norm === "sim" || norm === "1";
  }
  return raw === 1;
}

function normalizeRemoteRecord(raw: unknown): RegistroUniforme | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" ? r.id.trim() : String(r.id ?? "").trim();
  if (!id) return null;

  const numero = formatarNumeroCamisa(
    typeof r.numero === "number" || typeof r.numero === "string"
      ? r.numero
      : "",
  );
  const tamanhoRaw = String(r.tamanho ?? "M").trim().toUpperCase();
  const tamanho: TamanhoUniforme = TAMANHOS_UNIFORME.includes(
    tamanhoRaw as TamanhoUniforme,
  )
    ? (tamanhoRaw as TamanhoUniforme)
    : "M";

  const situacao: SituacaoUniforme =
    r.situacao === "JA_POSSUI" ? "JA_POSSUI" : "VAI_COMPRAR";

  const pagamento: StatusPagamento =
    r.pagamento === "PAGO" ||
    r.pagamento === "PENDENTE" ||
    r.pagamento === "NAO_SE_APLICA"
      ? r.pagamento
      : situacao === "JA_POSSUI"
        ? "NAO_SE_APLICA"
        : "PENDENTE";

  const resolucaoConflito: ResolucaoConflito =
    r.resolucaoConflito === "DUAS_CAMISAS" ||
    r.resolucaoConflito === "TROCA_PENDENTE" ||
    r.resolucaoConflito === "NENHUM"
      ? r.resolucaoConflito
      : "NENHUM";

  const telefone =
    typeof r.telefone === "string" && r.telefone.trim()
      ? r.telefone.trim()
      : undefined;
  const comprovanteUrl =
    typeof r.comprovanteUrl === "string" && r.comprovanteUrl.trim()
      ? r.comprovanteUrl.trim()
      : undefined;
  const comprovanteNome =
    typeof r.comprovanteNome === "string" && r.comprovanteNome.trim()
      ? r.comprovanteNome.trim()
      : undefined;
  const comprovanteEnviadoEm =
    typeof r.comprovanteEnviadoEm === "string" && r.comprovanteEnviadoEm.trim()
      ? r.comprovanteEnviadoEm.trim()
      : undefined;

  return {
    id,
    nomeCompleto: String(r.nomeCompleto ?? "").trim(),
    nomeCamisa: String(r.nomeCamisa ?? "").trim().toUpperCase(),
    telefone,
    modalidades: parseModalidades(r.modalidades),
    numero: numero || "00",
    tamanho,
    situacao,
    pagamento,
    resolucaoConflito,
    comprovanteUrl,
    comprovanteNome,
    comprovanteEnviadoEm,
    entregue: parseBoolean(r.entregue),
    criadoEm:
      typeof r.criadoEm === "string" && r.criadoEm.trim()
        ? r.criadoEm.trim()
        : new Date().toISOString(),
  };
}

function mergeRecordWithPatch(
  current: RegistroUniforme,
  patch: AtualizacaoRegistroInput,
): RegistroUniforme {
  return {
    ...current,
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
      : [...current.modalidades],
  };
}

function serializeRecordForSheets(record: RegistroUniforme): Record<string, unknown> {
  return {
    id: record.id,
    nomeCompleto: record.nomeCompleto,
    nomeCamisa: record.nomeCamisa,
    telefone: record.telefone ?? "",
    modalidades: record.modalidades,
    numero: record.numero,
    tamanho: record.tamanho,
    situacao: record.situacao,
    pagamento: record.pagamento,
    resolucaoConflito: record.resolucaoConflito,
    comprovanteUrl: record.comprovanteUrl ?? "",
    comprovanteNome: record.comprovanteNome ?? "",
    comprovanteEnviadoEm: record.comprovanteEnviadoEm ?? "",
    entregue: Boolean(record.entregue),
    criadoEm: record.criadoEm,
  };
}

class GoogleSheetsRegistrosRepository implements RegistrosRepository {
  private async requestPost(
    body: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const { url } = getGoogleSheetsConfig();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "follow",
    });

    if (!res.ok) {
      throw new Error(`Google Sheets Web App respondeu com HTTP ${res.status}.`);
    }

    const text = await res.text();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error("Resposta inválida do Google Sheets Web App.");
    }

    if (parsed.ok === false || typeof parsed.error === "string") {
      throw new Error(
        typeof parsed.error === "string"
          ? parsed.error
          : "Erro retornado pelo Google Sheets Web App.",
      );
    }

    return parsed;
  }

  async list(): Promise<RegistroUniforme[]> {
    const { url, token } = getGoogleSheetsConfig();
    const endpoint = new URL(url);
    endpoint.searchParams.set("token", token);

    const res = await fetch(endpoint.toString(), {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
    });

    if (!res.ok) {
      throw new Error(`Erro ao listar registros no Google Sheets (HTTP ${res.status}).`);
    }

    const parsed = (await res.json()) as {
      ok?: boolean;
      data?: unknown[];
      error?: string;
    };

    if (parsed.ok === false || typeof parsed.error === "string") {
      throw new Error(parsed.error ?? "Erro ao consultar Google Sheets.");
    }

    const rows = Array.isArray(parsed.data) ? parsed.data : [];
    const normalized: RegistroUniforme[] = [];
    for (const row of rows) {
      const reg = normalizeRemoteRecord(row);
      if (reg) normalized.push(reg);
    }
    return normalized;
  }

  async create(input: NovoRegistroInput): Promise<RegistroUniforme> {
    const { token } = getGoogleSheetsConfig();
    const novo: RegistroUniforme = {
      ...input,
      entregue: input.entregue ?? false,
      modalidades: [...input.modalidades],
      id: `reg-${crypto.randomUUID().slice(0, 8)}`,
      criadoEm: new Date().toISOString(),
    };

    const payload = await this.requestPost({
      token,
      action: "create",
      record: serializeRecordForSheets(novo),
    });

    const returned = normalizeRemoteRecord(payload.record ?? payload.data);
    return returned ?? novo;
  }

  async update(
    id: string,
    patch: AtualizacaoRegistroInput,
  ): Promise<RegistroUniforme | null> {
    const { token } = getGoogleSheetsConfig();
    const todos = await this.list();
    const atual = todos.find((r) => r.id === id);
    if (!atual) return null;

    const merged = mergeRecordWithPatch(atual, patch);
    const payload = await this.requestPost({
      token,
      action: "update",
      id,
      record: serializeRecordForSheets(merged),
    });

    const returned = normalizeRemoteRecord(payload.record ?? payload.data);
    return returned ?? merged;
  }

  async remove(id: string): Promise<boolean> {
    const { token } = getGoogleSheetsConfig();
    const payload = await this.requestPost({
      token,
      action: "delete",
      id,
    });
    if (payload.found === false || payload.removed === false) {
      return false;
    }
    return true;
  }
}

const globalForRepo = globalThis as unknown as {
  __pesadeloRegistrosStore?: RegistroUniforme[];
};

function getMemoryStore(): RegistroUniforme[] {
  if (!globalForRepo.__pesadeloRegistrosStore) {
    globalForRepo.__pesadeloRegistrosStore = SEED_REGISTROS.map((r) => ({
      ...r,
      modalidades: [...r.modalidades],
    }));
  }
  return globalForRepo.__pesadeloRegistrosStore;
}

class InMemoryRegistrosRepository implements RegistrosRepository {
  async list(): Promise<RegistroUniforme[]> {
    return getMemoryStore().map((r) => ({
      ...r,
      modalidades: [...r.modalidades],
    }));
  }

  async create(input: NovoRegistroInput): Promise<RegistroUniforme> {
    const store = getMemoryStore();
    const registro: RegistroUniforme = {
      ...input,
      entregue: input.entregue ?? false,
      modalidades: [...input.modalidades],
      id: `reg-${crypto.randomUUID().slice(0, 8)}`,
      criadoEm: new Date().toISOString(),
    };
    store.unshift(registro);
    return { ...registro, modalidades: [...registro.modalidades] };
  }

  async update(
    id: string,
    patch: AtualizacaoRegistroInput,
  ): Promise<RegistroUniforme | null> {
    const store = getMemoryStore();
    const idx = store.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const updated = mergeRecordWithPatch(store[idx], patch);
    store[idx] = updated;
    return { ...updated, modalidades: [...updated.modalidades] };
  }

  async remove(id: string): Promise<boolean> {
    const store = getMemoryStore();
    const idx = store.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    store.splice(idx, 1);
    return true;
  }
}

const memoryRepo = new InMemoryRegistrosRepository();
const sheetsRepo = new GoogleSheetsRegistrosRepository();

export function getRegistrosRepository(): RegistrosRepository {
  if (isGoogleSheetsConfigured()) {
    return sheetsRepo;
  }
  return memoryRepo;
}
