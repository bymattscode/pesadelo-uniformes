"use client";

import { useMemo, useState } from "react";
import { getModalidadeNome, getModalidadeSigla } from "@/config/modalidades";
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
    <section className="border border-[#232329] bg-[#121215]">
      {/* Cabecalho do quadro tatico */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232329] px-4 py-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8E8E98] uppercase">
            MATRIZ 00 A 99
          </p>
          <h2 className="font-display text-lg font-bold tracking-[0.04em] text-[#F4F4F5] uppercase">
            Quadro Tático de Números
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-nums">
          <span className="flex items-center gap-1.5 text-[#D4D4D8]">
            <span className="h-2.5 w-2.5 border border-[#3F3F46] bg-[#18181D]" />
            Livre ({contadores.livres})
          </span>
          <span className="flex items-center gap-1.5 text-[#F472B6]">
            <span className="h-2.5 w-2.5 border border-[#C22354] bg-[#A91D48]" />
            Selecionado
          </span>
          <span className="flex items-center gap-1.5 text-[#FBBF24]">
            <span className="h-2.5 w-2.5 border border-[#D97706] bg-[#D97706]/30" />
            Multi-Mod ({contadores.multi})
          </span>
          <span className="flex items-center gap-1.5 text-[#A1A1AA]">
            <span className="h-2.5 w-2.5 border border-[#27272F] bg-[#09090B] slot-occupied-pattern" />
            Ocupado ({contadores.ocupados})
          </span>
        </div>
      </div>

      {/* Aviso quando nenhuma modalidade esta selecionada */}
      {semModalidades ? (
        <div className="px-4 py-8 text-left">
          <p className="text-sm font-medium text-[#E4E4E7]">
            Selecione ao menos uma modalidade acima para consultar a disponibilidade real dos números.
          </p>
          <p className="mt-1 text-xs text-[#8E8E98]">
            O quadro cruza automaticamente todos os naipes selecionados e sinaliza conflitos multi-modalidade em âmbar.
          </p>
        </div>
      ) : (
        <div className="p-4">
          <div
            className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
            role="radiogroup"
            aria-label="Grade de números de uniforme de 00 a 99"
          >
            {TODOS_NUMEROS.map((num) => {
              const av = avaliacoes.get(num)!;
              const isSelected = numeroSelecionado === num;
              const isBlocked = av.estado === "OCUPADO" && situacao === "VAI_COMPRAR";

              let cellClass =
                "border-[#232329] bg-[#16161B] text-[#E4E4E7] hover:border-[#A91D48] hover:text-white cursor-pointer";

              if (isSelected && av.estado === "CONFLITO_MULTI") {
                cellClass =
                  "border-[#F59E0B] bg-[#D97706] text-[#09090B] font-extrabold ring-1 ring-[#F59E0B] cursor-pointer";
              } else if (isSelected) {
                cellClass =
                  "border-[#C22354] bg-[#A91D48] text-white font-extrabold cursor-pointer";
              } else if (av.estado === "CONFLITO_MULTI") {
                cellClass =
                  "border-[#D97706]/75 bg-[#D97706]/15 text-[#FBBF24] hover:bg-[#D97706]/25 hover:border-[#F59E0B] cursor-pointer";
              } else if (av.estado === "OCUPADO") {
                cellClass =
                  situacao === "JA_POSSUI"
                    ? "border-[#2A2A33] bg-[#0B0B0E] slot-occupied-pattern text-[#71717A] hover:border-[#A91D48]/70 hover:text-[#D4D4D8] cursor-pointer"
                    : "border-[#1D1D23] bg-[#0B0B0E] slot-occupied-pattern text-[#52525B] cursor-not-allowed";
              }

              const ownerSummary = av.modalidadesOcupadas
                .map(
                  (m) =>
                    `${getModalidadeSigla(m.modalidadeId)}: ${m.donos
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
                    className={`relative flex h-10 w-full items-center justify-center border font-display text-lg font-bold tracking-wider tabular-nums transition-colors focus:outline-none focus:ring-1 focus:ring-[#A91D48] ${cellClass}`}
                  >
                    <span>{num}</span>
                    {av.estado === "OCUPADO" && !isSelected && (
                      <span className="absolute top-1 right-1 h-1.5 w-1.5 bg-[#A91D48]/70" />
                    )}
                    {av.estado === "CONFLITO_MULTI" && !isSelected && (
                      <span className="absolute top-1 right-1 h-1.5 w-1.5 bg-[#D97706]" />
                    )}
                  </button>

                  {/* Tooltip de dono no hover/focus para numeros ocupados ou conflito multi (em telas pequenas usa a barra de inspecao abaixo) */}
                  {av.modalidadesOcupadas.length > 0 && (
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 hidden w-56 -translate-x-1/2 border border-[#32323B] bg-[#09090B] p-2.5 text-left shadow-xl sm:group-hover:block sm:group-focus-within:block">
                      <div className="flex items-center justify-between border-b border-[#232329] pb-1">
                        <span className="font-display text-sm font-bold text-[#F4F4F5]">
                          CAMISA #{num}
                        </span>
                        <span
                          className={`text-[10px] font-semibold uppercase ${
                            av.estado === "CONFLITO_MULTI"
                              ? "text-[#FBBF24]"
                              : "text-[#F472B6]"
                          }`}
                        >
                          {av.estado === "CONFLITO_MULTI" ? "Multi-Mod" : "Ocupado"}
                        </span>
                      </div>
                      <div className="mt-1.5 space-y-1 text-[11px] leading-snug">
                        {av.modalidadesOcupadas.map((oc) => (
                          <div key={oc.modalidadeId}>
                            <span className="font-semibold text-[#A1A1AA]">
                              {getModalidadeNome(oc.modalidadeId)}:
                            </span>{" "}
                            <span className="text-[#F4F4F5]">
                              {oc.donos.map((d) => `${d.nomeCompleto} (${d.nomeCamisa})`).join(", ")}
                            </span>
                          </div>
                        ))}
                        {av.modalidadesLivres.length > 0 && (
                          <div className="pt-1 text-[#34D399]">
                            Livre em:{" "}
                            {av.modalidadesLivres.map(getModalidadeSigla).join(", ")}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Barra fixa de inspecao do numero sob cursor ou selecionado */}
          <div className="mt-3 flex min-h-[42px] flex-wrap items-center justify-between gap-2 border border-[#232329] bg-[#09090B] px-3 py-2 text-xs">
            {inspecionado ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-[#F4F4F5] tabular-nums">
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
                      <strong className="text-[#F4F4F5]">
                        {inspecionado.modalidadesOcupadas
                          .map(
                            (m) =>
                              `${m.donos.map((d) => d.nomeCompleto).join(", ")} (${getModalidadeSigla(
                                m.modalidadeId,
                              )})`,
                          )
                          .join("; ")}
                      </strong>
                      {situacao === "VAI_COMPRAR"
                        ? ". Escolha outro número disponível."
                        : ". Como você já possui a camisa, pode registrar para análise da diretoria."}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <span className="text-[#71717A]">
                Passe o mouse ou clique em um número para ver o titular na modalidade.
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
