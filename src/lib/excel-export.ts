import * as XLSX from "xlsx";
import { MODALIDADES } from "@/config/modalidades";
import { calcularGradeConfeccao } from "@/lib/conflicts";
import type { RegistroUniforme, ResolucaoConflito, SituacaoUniforme, StatusPagamento } from "@/types/uniforme";
import { TAMANHOS_UNIFORME } from "@/types/uniforme";

function labelSituacao(s: SituacaoUniforme): string {
  return s === "JA_POSSUI" ? "Já possui camisa" : "Vai comprar";
}

function labelPagamento(p: StatusPagamento): string {
  if (p === "PAGO") return "Pago";
  if (p === "PENDENTE") return "Pendente";
  return "Não se aplica";
}

function labelResolucao(r: ResolucaoConflito): string {
  if (r === "DUAS_CAMISAS") return "Comprar 2 camisas";
  if (r === "TROCA_PENDENTE") return "Troca pendente";
  return "Nenhum";
}

function sanitizeSheetName(name: string): string {
  return name.replace(/[\\/?*[\]:]/g, "").slice(0, 31);
}

function formatDatePtBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function exportarPlanilhaUniformes(registros: RegistroUniforme[]): void {
  const wb = XLSX.utils.book_new();

  // 1 aba por modalidade
  for (const mod of MODALIDADES) {
    const daModalidade = registros
      .filter((r) => r.modalidades.includes(mod.id))
      .sort((a, b) => a.numero.localeCompare(b.numero));

    const rows = daModalidade.map((r) => ({
      "Número": r.numero,
      "Nome Completo": r.nomeCompleto,
      "Nome na Camisa": r.nomeCamisa,
      "WhatsApp": r.telefone ?? "",
      "Tamanho": r.tamanho,
      "Situação": labelSituacao(r.situacao),
      "Pagamento": labelPagamento(r.pagamento),
      "Comprovante": r.comprovanteUrl ? "Anexado" : "Pendente",
      "Entrega": r.entregue ? "Entregue" : "Pendente",
      "Resolução Conflito": labelResolucao(r.resolucaoConflito),
      "Multi-Modalidade": r.modalidades.length > 1 ? "Sim" : "Não",
      "Registrado Em": formatDatePtBr(r.criadoEm),
    }));

    const ws =
      rows.length > 0
        ? XLSX.utils.json_to_sheet(rows)
        : XLSX.utils.aoa_to_sheet([
            [
              "Número",
              "Nome Completo",
              "Nome na Camisa",
              "WhatsApp",
              "Tamanho",
              "Situação",
              "Pagamento",
              "Comprovante",
              "Entrega",
              "Resolução Conflito",
              "Multi-Modalidade",
              "Registrado Em",
            ],
          ]);

    ws["!cols"] = [
      { wch: 9 },
      { wch: 30 },
      { wch: 18 },
      { wch: 18 },
      { wch: 10 },
      { wch: 18 },
      { wch: 15 },
      { wch: 14 },
      { wch: 12 },
      { wch: 20 },
      { wch: 17 },
      { wch: 18 },
    ];

    XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(mod.sheetName));
  }

  // Aba "Resumo Confecção (Pagos)"
  const gradeGeral = calcularGradeConfeccao(registros);
  const resumoRows: (string | number)[][] = [
    ["ATLÉTICA PESADELO (AAAEFGA) - GRADE DE CONFECÇÃO (APENAS PAGOS)"],
    ["Gerado em", formatDatePtBr(new Date().toISOString())],
    [],
    ["RESUMO GERAL (PEDIDOS ÚNICOS COM PAGAMENTO PAGO)"],
    ["Tamanho", "Quantidade de Peças"],
    ...TAMANHOS_UNIFORME.map((tam) => [tam, gradeGeral.porTamanho[tam]]),
    ["TOTAL GERAL", gradeGeral.totalPecas],
    [],
    ["OBSERVAÇÃO: Pedidos pagos marcados como 'Comprar 2 camisas'", gradeGeral.registrosDuasCamisasPagos],
    [],
    ["DETALHAMENTO POR MODALIDADE (PEDIDOS COM PAGAMENTO PAGO)"],
    ["Modalidade", ...TAMANHOS_UNIFORME, "Total"],
  ];

  for (const mod of MODALIDADES) {
    const pagosMod = registros.filter(
      (r) => r.pagamento === "PAGO" && r.modalidades.includes(mod.id),
    );
    const gradeMod = calcularGradeConfeccao(pagosMod);
    resumoRows.push([
      mod.nome,
      ...TAMANHOS_UNIFORME.map((tam) => gradeMod.porTamanho[tam]),
      gradeMod.totalPecas,
    ]);
  }

  const wsResumo = XLSX.utils.aoa_to_sheet(resumoRows);
  wsResumo["!cols"] = [
    { wch: 28 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
  ];

  XLSX.utils.book_append_sheet(wb, wsResumo, sanitizeSheetName("Resumo Confecção (Pagos)"));

  const hoje = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `pesadelo-uniformes-${hoje}.xlsx`);
}
