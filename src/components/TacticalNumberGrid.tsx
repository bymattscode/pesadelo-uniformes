"use client";

import { useMemo, useState } from "react";
import { getModalidadeNome } from "@/config/modalidades";
import { avaliarNumeroNaGrade, TODOS_NUMEROS } from "@/lib/conflicts";
import type {
  AvaliacaoNumeroGrade,
  RegistroUniforme,
  SituacaoUniforme,
} from "@/types/uniforme";

interface TacticalNumberGridProps {
  modalidadesSelecionadas: string[];
  registros: RegistroUniforme[];
  numeroSelecionado: string;
  situacao: SituacaoUniforme;
  onSelectNumero: (numero: string, avaliacao: AvaliacaoNumeroGrade) => void;
}

export function TacticalNumberGrid({
  modalidadesSelecionadas,
  registros,
  numeroSelecionado,
  situacao,
  onSelectNumero,
}: TacticalNumberGridProps) {
  const [hoveredNumero, setHoveredNumero] = useState<string | null>(null);

  const avaliacoes = useMemo(() => {
    const map = new Map<string, AvaliacaoNumeroGrade>();
    for (const num of TODOS_NUMEROS) {
      map.set(num, avaliarNumeroNaGrade(num, modalidadesSelecionadas, registros));
    }
    return map;
  }, [modalidadesSelecionadas, registros]);

  const contadores = useMemo(() => {
    let livres = 0;
    let multi = 0;
    let ocupados = 0;
    for (const av of avaliacoes.values()) {
      if (av.estado === "LIVRE") livres += 1;
      else if (av.estado === "CONFLITO_MULTI") multi += 1;
      else ocupados += 1;
    }
    return { livres, multi, ocupados };
  }, [avaliacoes]);

  const semModalidades = modalidadesSelecionadas.length === 0;
  const inspecionado = hoveredNumero
    ? avaliacoes.get(hoveredNumero) ?? null
    : numeroSelecionado
      ? avaliacoes.get(numeroSelecionado) ?? null
      : null;

  return (
    <section className="obsidian-card relative z-20 rounded-xl">
      {/* Cabecalho */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
        <div>
          <h2 className="font-heading text-base font-bold text-white">
            Quadro de números (00 a 99)
          </h2>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Consulte a disponibilidade em tempo real e clique para escolher seu número.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
          <span className="flex items-center gap-1.5 text-[#D4D4D8]">
            <span className="h-2.5 w-2.5 rounded-sm border border-white/[0.15] bg-[#060609]/90" />
            Livres ({contadores.livres})
          </span>
          <span className="flex items-center gap-1.5 text-[#F472B6]">
            <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-r from-[#A91D48] to-[#BE1E56]" />
            Selecionado
          </span>
          <span className="flex items-center gap-1.5 text-[#FBBF24]">
            <span className="h-2.5 w-2.5 rounded-sm border border-[#D97706]/80 bg-[#D97706]/30" />
            Multi-modalidade ({contadores.multi})
          </span>
          <span className="flex items-center gap-1.5 text-[#71717A]">
            <span className="h-2.5 w-2.5 rounded-sm border border-white/[0.05] bg-white/[0.02]" />
            Ocupados ({contadores.ocupados})
          </span>
        </div>
      </div>

      {semModalidades ? (
        <div className="px-5 py-8">
          <p className="text-sm font-medium text-[#E4E4E7]">
            Selecione ao menos uma modalidade acima para ver os números disponíveis.
          </p>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Se você selecionar mais de uma modalidade, números livres em uma e ocupados em outra aparecerão em âmbar.
          </p>
        </div>
      ) : (
        <div className="p-5">
          <div
            className="grid grid-cols-5 gap-2 sm:grid-cols-10"
            role="radiogroup"
            aria-label="Grade de números de uniforme de 00 a 99"
          >
            {TODOS_NUMEROS.map((num, index) => {
              const av = avaliacoes.get(num)!;
              const colIndex = index % 10;
              const tooltipPositionClass =
                colIndex === 0
                  ? "sm:left-0 sm:translate-x-0"
                  : colIndex === 9
                    ? "sm:left-auto sm:right-0 sm:translate-x-0"
                    : "left-1/2 -translate-x-1/2";
              const isSelected = numeroSelecionado === num;
              const isBlocked = av.estado === "OCUPADO" && situacao === "VAI_COMPRAR";

              let cellClass =
                "border-white/[0.08] bg-[#060609]/85 text-[#E4E4E7] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:-translate-y-0.5 hover:border-white/[0.22] hover:bg-white/[0.06] hover:text-white cursor-pointer";

              if (isSelected && av.estado === "CONFLITO_MULTI") {
                cellClass =
                  "border-[#F59E0B] bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#050507] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_0_20px_-4px_rgba(245,158,11,0.62)] cursor-pointer";
              } else if (isSelected) {
                cellClass =
                  "border-[#C22354]/85 bg-gradient-to-r from-[#A91D48] via-[#BE1E56] to-[#8A1448] text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_0_22px_-4px_rgba(190,30,86,0.72)] cursor-pointer";
              } else if (av.estado === "CONFLITO_MULTI") {
                cellClass =
                  "border-[#D97706]/55 bg-[#D97706]/12 text-[#FBBF24] hover:-translate-y-0.5 hover:border-[#F59E0B]/80 hover:bg-[#D97706]/20 cursor-pointer";
              } else if (av.estado === "OCUPADO") {
                cellClass =
                  situacao === "JA_POSSUI"
                    ? "border-white/[0.06] bg-white/[0.02] text-[#71717A] hover:border-[#C22354]/60 hover:text-[#D4D4D8] cursor-pointer"
                    : "border-white/[0.04] bg-white/[0.015] text-[#3F3F46] cursor-not-allowed";
              }

              const ownerSummary = av.modalidadesOcupadas
                .map(
                  (m) =>
                    `${getModalidadeNome(m.modalidadeId)}: ${m.donos
                      .map((d) => d.nomeCompleto)
                      .join(", ")}`,
                )
                .join(" | ");

              return (
                <div key={num} className="group relative">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-disabled={isBlocked}
                    aria-label={`Número ${num}, ${
                      av.estado === "LIVRE"
                        ? "livre"
                        : av.estado === "CONFLITO_MULTI"
                          ? `conflito multi-modalidade. ${ownerSummary}`
                          : `ocupado. ${ownerSummary}`
                    }`}
                    onMouseEnter={() => setHoveredNumero(num)}
                    onMouseLeave={() =>
                      setHoveredNumero((prev) => (prev === num ? null : prev))
                    }
                    onFocus={() => setHoveredNumero(num)}
                    onBlur={() =>
                      setHoveredNumero((prev) => (prev === num ? null : prev))
                    }
                    onClick={() => {
                      if (isBlocked) return;
                      onSelectNumero(num, av);
                    }}
                    className={`relative flex h-10 w-full items-center justify-center rounded-lg border font-heading text-sm font-semibold tabular-nums transition-all duration-150 focus:outline-none focus:ring-1 focus:ring-[#C22354]/60 ${cellClass}`}
                  >
                    <span>{num}</span>
                    {av.estado === "OCUPADO" && !isSelected && (
                      <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#A91D48]/60" />
                    )}
                    {av.estado === "CONFLITO_MULTI" && !isSelected && (
                      <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                    )}
                  </button>

                  {/* Tooltip limpa no hover/focus */}
                  {av.modalidadesOcupadas.length > 0 && (
                    <div
                      className={`pointer-events-none absolute bottom-full z-40 mb-2 hidden w-60 rounded-xl border border-white/[0.12] bg-[#09090E]/95 p-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_20px_48px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:group-hover:block sm:group-focus-within:block ${tooltipPositionClass}`}
                    >
                      <div className="flex items-center justify-between border-b border-white/[0.06] pb-1.5">
                        <span className="font-heading text-xs font-bold text-white">
                          Camisa #{num}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            av.estado === "CONFLITO_MULTI"
                              ? "bg-[#D97706]/20 text-[#FBBF24]"
                              : "bg-[#A91D48]/20 text-[#F472B6]"
                          }`}
                        >
                          {av.estado === "CONFLITO_MULTI"
                            ? "Multi-modalidade"
                            : "Ocupado"}
                        </span>
                      </div>
                      <div className="mt-2 space-y-1.5 text-[11px] leading-snug">
                        {av.modalidadesOcupadas.map((oc) => (
                          <div key={oc.modalidadeId}>
                            <span className="font-medium text-[#A1A1AA]">
                              {getModalidadeNome(oc.modalidadeId)}:
                            </span>{" "}
                            <span className="text-[#F4F4F6]">
                              {oc.donos
                                .map((d) => `${d.nomeCompleto} (${d.nomeCamisa})`)
                                .join(", ")}
                            </span>
                          </div>
                        ))}
                        {av.modalidadesLivres.length > 0 && (
                          <div className="pt-1 text-[#34D399]">
                            Livre em:{" "}
                            {av.modalidadesLivres.map(getModalidadeNome).join(", ")}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Linha de status do numero focado/selecionado */}
          <div className="mt-4 flex min-h-[44px] items-center rounded-lg border border-white/[0.08] bg-[#060609]/85 px-3.5 py-2.5 text-xs">
            {inspecionado ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-white/[0.08] bg-white/[0.05] px-2 py-0.5 font-heading text-xs font-bold text-white tabular-nums">
                  #{inspecionado.numero}
                </span>
                {inspecionado.estado === "LIVRE" ? (
                  <span className="text-[#34D399]">
                    Disponível em todas as modalidades selecionadas.
                  </span>
                ) : inspecionado.estado === "CONFLITO_MULTI" ? (
                  <span className="text-[#FBBF24]">
                    Livre em {inspecionado.modalidadesLivres.map(getModalidadeNome).join(", ")} • Ocupado em{" "}
                    {inspecionado.modalidadesOcupadas
                      .map(
                        (m) =>
                          `${getModalidadeNome(m.modalidadeId)} (${m.donos
                            .map((d) => d.nomeCompleto)
                            .join(", ")})`,
                      )
                      .join("; ")}
                  </span>
                ) : (
                  <span className="text-[#A1A1AA]">
                    Ocupado por{" "}
                    <strong className="font-medium text-[#F4F4F6]">
                      {inspecionado.modalidadesOcupadas
                        .map(
                          (m) =>
                            `${m.donos.map((d) => d.nomeCompleto).join(", ")} (${getModalidadeNome(
                              m.modalidadeId,
                            )})`,
                        )
                        .join("; ")}
                    </strong>
                    {situacao === "VAI_COMPRAR"
                      ? ". Escolha outro número disponível."
                      : ". Como você já possui a camisa, pode registrar para análise da Diretoria."}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[#71717A]">
                Passe o mouse ou clique em um número para verificar o titular na modalidade.
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
