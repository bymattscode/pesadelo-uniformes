export const TAMANHOS_UNIFORME = ["PP", "P", "M", "G", "GG", "XG"] as const;
export type TamanhoUniforme = (typeof TAMANHOS_UNIFORME)[number];

export type SituacaoUniforme = "JA_POSSUI" | "VAI_COMPRAR";
export type StatusPagamento = "NAO_SE_APLICA" | "PENDENTE" | "PAGO";
export type ResolucaoConflito = "NENHUM" | "DUAS_CAMISAS" | "TROCA_PENDENTE";

export interface RegistroUniforme {
  id: string;
  nomeCompleto: string;
  nomeCamisa: string;
  telefone?: string;
  modalidades: string[];
  numero: string; // "00" a "99"
  tamanho: TamanhoUniforme;
  situacao: SituacaoUniforme;
  pagamento: StatusPagamento;
  resolucaoConflito: ResolucaoConflito;
  comprovanteUrl?: string;
  comprovanteNome?: string;
  comprovanteEnviadoEm?: string;
  entregue?: boolean;
  criadoEm: string;
}

export type NovoRegistroInput = Omit<RegistroUniforme, "id" | "criadoEm">;

export interface AtualizacaoRegistroInput {
  nomeCompleto?: string;
  nomeCamisa?: string;
  telefone?: string;
  modalidades?: string[];
  numero?: string;
  tamanho?: TamanhoUniforme;
  situacao?: SituacaoUniforme;
  pagamento?: StatusPagamento;
  resolucaoConflito?: ResolucaoConflito;
  comprovanteUrl?: string | null;
  comprovanteNome?: string | null;
  comprovanteEnviadoEm?: string | null;
  entregue?: boolean;
}

export type FiltroPagamentoAdmin = "TODOS" | "JA_POSSUI" | "PENDENTE" | "PAGO";

export interface ConflitoMesmaModalidade {
  id: string;
  tipo: "MESMA_MODALIDADE";
  modalidadeId: string;
  numero: string;
  registros: RegistroUniforme[];
}

export interface OcupanteModalidade {
  modalidadeId: string;
  donos: { id: string; nomeCompleto: string; nomeCamisa: string }[];
}

export interface ConflitoMultiModalidade {
  id: string;
  tipo: "MULTI_MODALIDADE";
  nomeNormalizado: string;
  nomeAtleta: string;
  numero: string;
  registrosAtleta: RegistroUniforme[];
  modalidadesLivres: string[];
  modalidadesOcupadas: OcupanteModalidade[];
  resolvidoDuasCamisas: boolean;
}

export interface ResumoConflitos {
  mesmaModalidade: ConflitoMesmaModalidade[];
  multiModalidade: ConflitoMultiModalidade[];
  totalAtivos: number;
  totalResolvidos: number;
}

export type EstadoNumeroGrade = "LIVRE" | "OCUPADO" | "CONFLITO_MULTI";

export interface AvaliacaoNumeroGrade {
  numero: string;
  estado: EstadoNumeroGrade;
  modalidadesLivres: string[];
  modalidadesOcupadas: OcupanteModalidade[];
}

export interface GradeConfeccao {
  porTamanho: Record<TamanhoUniforme, number>;
  totalPecas: number;
  registrosDuasCamisasPagos: number;
}
