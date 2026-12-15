"use client";

import { MODALIDADES } from "@/config/modalidades";
import { calcularGradeConfeccao } from "@/lib/conflicts";
import { TAMANHOS_UNIFORME, type RegistroUniforme } from "@/types/uniforme";

interface ProductionGridProps {
  registros: RegistroUniforme[];
}

export function ProductionGrid({ registros }: ProductionGridProps) {
  const gradeGeral = calcularGradeConfeccao(registros);

  return (
    <div className="space-y-5">
      {/* Resumo geral por tamanho (somente pedidos pagos) */}
      <section className="obsidian-card overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-4">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Resumo geral para confecção
            </h2>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">
              Contagem exata de peças considerando apenas pedidos com pagamento confirmado.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/12 px-3 py-1 text-xs font-medium text-[#34D399]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            Somente pagos
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 p-5 sm:grid-cols-7">
          {TAMANHOS_UNIFORME.map((tam) => {
            const qtd = gradeGeral.porTamanho[tam];
            return (
              <div
                key={tam}
                className="rounded-lg border border-white/[0.07] bg-[#07070A] px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
              >
                <span className="block text-xs font-medium text-[#A1A1AA]">
                  Tamanho {tam}
                </span>
                <span
                  className={`mt-1.5 block font-heading text-2xl font-bold tabular-nums ${
                    qtd > 0 ? "text-white" : "text-[#3F3F46]"
                  }`}
                >
                  {qtd}
                </span>
              </div>
            );
          })}

          <div className="col-span-3 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:col-span-1">
            <span className="block text-xs font-medium text-[#34D399]">Total</span>
            <span className="mt-1.5 block font-heading text-2xl font-bold tabular-nums text-[#10B981]">
              {gradeGeral.totalPecas}
            </span>
          </div>
        </div>

        {gradeGeral.registrosDuasCamisasPagos > 0 && (
          <div className="border-t border-white/[0.06] bg-[#D97706]/10 px-5 py-3 text-xs text-[#FBBF24]">
            Atenção: {gradeGeral.registrosDuasCamisasPagos} pedido(s) pago(s) estão marcados como &quot;Comprar 2 camisas&quot;. Confirme a numeração da segunda peça antes de fechar o lote.
          </div>
        )}
      </section>

      {/* Detalhamento por modalidade */}
      <section className="obsidian-card overflow-hidden rounded-xl">
        <div className="border-b border-white/[0.06] px-5 py-4">
          <h2 className="font-heading text-base font-bold text-white">
            Distribuição por modalidade
          </h2>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Peças pagas agrupadas em cada equipe (atletas multi-modalidade aparecem em todas as equipes em que estão inscritos).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02] text-xs font-medium text-[#A1A1AA]">
                <th className="px-5 py-3">Modalidade</th>
                {TAMANHOS_UNIFORME.map((tam) => (
                  <th key={tam} className="px-3 py-3 text-right">
                    {tam}
                  </th>
                ))}
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] tabular-nums">
              {MODALIDADES.map((mod) => {
                const pagosMod = registros.filter(
                  (r) => r.pagamento === "PAGO" && r.modalidades.includes(mod.id),
                );
                const gradeMod = calcularGradeConfeccao(pagosMod);
                return (
                  <tr
                    key={mod.id}
                    className="transition-colors hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-3 font-medium text-[#F4F4F6]">
                      {mod.nome}
                    </td>
                    {TAMANHOS_UNIFORME.map((tam) => {
                      const qtd = gradeMod.porTamanho[tam];
                      return (
                        <td
                          key={tam}
                          className={`px-3 py-3 text-right ${
                            qtd > 0 ? "text-[#E4E4E7]" : "text-[#3F3F46]"
                          }`}
                        >
                          {qtd}
                        </td>
                      );
                    })}
                    <td className="px-5 py-3 text-right font-heading text-sm font-bold text-[#34D399]">
                      {gradeMod.totalPecas}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
