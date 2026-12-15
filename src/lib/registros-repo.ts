import { SEED_REGISTROS } from "@/lib/seed-data";
import type {
  AtualizacaoRegistroInput,
  NovoRegistroInput,
  RegistroUniforme,
} from "@/types/uniforme";

/**
 * Contrato de repositorio para persistencia de registros.
 * Para integrar Google Sheets no futuro, basta implementar esta interface
 * e selecionar o adaptador em `getRegistrosRepository()` via variavel de ambiente
 * (ex: GOOGLE_SHEETS_SPREADSHEET_ID) sem alterar componentes ou rotas.
 */
export interface RegistrosRepository {
  list(): Promise<RegistroUniforme[]>;
  create(input: NovoRegistroInput): Promise<RegistroUniforme>;
  update(id: string, patch: AtualizacaoRegistroInput): Promise<RegistroUniforme | null>;
  remove(id: string): Promise<boolean>;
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
    const current = store[idx];
    const updated: RegistroUniforme = {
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

const defaultRepo = new InMemoryRegistrosRepository();

export function getRegistrosRepository(): RegistrosRepository {
  // Ponto de extensao para Google Sheets API:
  // if (process.env.GOOGLE_SHEETS_SPREADSHEET_ID) return new GoogleSheetsRegistrosRepository();
  return defaultRepo;
}
