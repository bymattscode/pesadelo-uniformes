"use client";

import { calcularGradeConfeccao } from "@/lib/conflicts";
import { TAMANHOS_UNIFORME, type RegistroUniforme } from "@/types/uniforme";

interface ProductionGridProps {
  registros: RegistroUniforme[];
  escopoLabel: string;
}

export function ProductionGrid({ registros, escopoLabel }: ProductionGridProps) {
  const grade = calcularGradeConfeccao(registros);

  return (
    <section className="border border-[#232329] bg-[#121215]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232329] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 bg-[#10B981]" />
          <div>
            <h3 className="font-display text-base font-bold tracking-[0.04em] text-[#F4F4F5] uppercase">
              Grade de Confecção: {escopoLabel}
            </h3>
          </div>
        </div>
        <span className="text-[11px] font-medium text-[#34D399]">
          Contagem exclusiva de pedidos com pagamento PAGO
        </span>
      </div>

      <div className="grid grid-cols-4 divide-x divide-y divide-[#232329] sm:grid-cols-7 sm:divide-y-0">
        {TAMANHOS_UNIFORME.map((tam) => {
          const qtd = grade.porTamanho[tam];
          return (
            <div key={tam} className="px-3 py-3 text-left">
              <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#71717A] uppercase">
                TAM {tam}
              </span>
              <span
                className={`mt-1 block font-display text-2xl font-extrabold tabular-nums ${
                  qtd > 0 ? "text-[#F4F4F5]" : "text-[#3F3F46]"
                }`}
              >
                {qtd}
              </span>
            </div>
          );
        })}

        <div className="col-span-2 bg-[#0D1412] px-3 py-3 text-left sm:col-span-1">
          <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#34D399] uppercase">
            TOTAL PAGOS
          </span>
          <span className="mt-1 block font-display text-2xl font-extrabold tabular-nums text-[#10B981]">
            {grade.totalPecas}
          </span>
        </div>
      </div>

      {grade.registrosDuasCamisasPagos > 0 && (
        <div className="border-t border-[#232329] bg-[#09090B] px-4 py-2 text-[11px] text-[#FBBF24]">
          Nota de confecção: {grade.registrosDuasCamisasPagos} registro(s) pago(s) neste escopo estão marcados como &quot;Comprar 2 camisas&quot;. Confirme a numeração da segunda peça antes de fechar o lote.
        </div>
      )}
    </section>
  );
}
