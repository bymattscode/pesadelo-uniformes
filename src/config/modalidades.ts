export interface ModalidadeConfig {
  id: string;
  nome: string;
  esporte: string;
  naipe: "Masculino" | "Feminino";
  sigla: string;
  sheetName: string;
}

export const MODALIDADES: readonly ModalidadeConfig[] = [
  {
    id: "volei-masculino",
    nome: "Vôlei Masculino",
    esporte: "Vôlei",
    naipe: "Masculino",
    sigla: "VOL-M",
    sheetName: "Volei Masculino",
  },
  {
    id: "volei-feminino",
    nome: "Vôlei Feminino",
    esporte: "Vôlei",
    naipe: "Feminino",
    sigla: "VOL-F",
    sheetName: "Volei Feminino",
  },
  {
    id: "futsal-masculino",
    nome: "Futsal Masculino",
    esporte: "Futsal",
    naipe: "Masculino",
    sigla: "FUT-M",
    sheetName: "Futsal Masculino",
  },
  {
    id: "futsal-feminino",
    nome: "Futsal Feminino",
    esporte: "Futsal",
    naipe: "Feminino",
    sigla: "FUT-F",
    sheetName: "Futsal Feminino",
  },
  {
    id: "basquete-masculino",
    nome: "Basquete Masculino",
    esporte: "Basquete",
    naipe: "Masculino",
    sigla: "BAS-M",
    sheetName: "Basquete Masculino",
  },
  {
    id: "basquete-feminino",
    nome: "Basquete Feminino",
    esporte: "Basquete",
    naipe: "Feminino",
    sigla: "BAS-F",
    sheetName: "Basquete Feminino",
  },
  {
    id: "handebol-masculino",
    nome: "Handebol Masculino",
    esporte: "Handebol",
    naipe: "Masculino",
    sigla: "HAN-M",
    sheetName: "Handebol Masculino",
  },
  {
    id: "handebol-feminino",
    nome: "Handebol Feminino",
    esporte: "Handebol",
    naipe: "Feminino",
    sigla: "HAN-F",
    sheetName: "Handebol Feminino",
  },
] as const;

export type ModalidadeId = (typeof MODALIDADES)[number]["id"];

export const MODALIDADE_BY_ID: Record<string, ModalidadeConfig> = Object.fromEntries(
  MODALIDADES.map((m) => [m.id, m]),
);

export function getModalidadeNome(id: string): string {
  return MODALIDADE_BY_ID[id]?.nome ?? id;
}

export function getModalidadeSigla(id: string): string {
  return MODALIDADE_BY_ID[id]?.sigla ?? id.toUpperCase();
}
