"use client";

import { useState } from "react";
import { getModalidadeNome } from "@/config/modalidades";
import { avaliarNumeroNaGrade, formatarNumeroCamisa } from "@/lib/conflicts";
import type {
  AtualizacaoRegistroInput,
  ConflitoMultiModalidade,
  NovoRegistroInput,
  RegistroUniforme,
  ResumoConflitos,
} from "@/types/uniforme";

interface ConflictsPanelProps {
  registros: RegistroUniforme[];
  resumo: ResumoConflitos;
  onAtualizarRegistro: (
    id: string,
    patch: AtualizacaoRegistroInput,
  ) => Promise<void>;
  onAtualizarVarios: (
    updates: { id: string; patch: AtualizacaoRegistroInput }[],
  ) => Promise<void>;
  onDividirRegistro: (params: {
    registroOriginalId: string;
    patchOriginal: AtualizacaoRegistroInput;
    novoRegistro: NovoRegistroInput;
    patchesIrmaos?: { id: string; patch: AtualizacaoRegistroInput }[];
  }) => Promise<void>;
}

export function ConflictsPanel({
  registros,
  resumo,
  onAtualizarRegistro,
  onAtualizarVarios,
  onDividirRegistro,
}: ConflictsPanelProps) {
  // Estado de edicao para conflitos multi-modalidade (por conflito + modalidade ocupada alvo)
  const [editMultiConfId, setEditMultiConfId] = useState<string | null>(null);
  const [editMultiModId, setEditMultiModId] = useState<string>("");
  const [novoNumeroMulti, setNovoNumeroMulti] = useState("");
  const [erroMulti, setErroMulti] = useState<string | null>(null);
  const [salvandoMultiId, setSalvandoMultiId] = useState<string | null>(null);

  // Estado de edicao para conflitos na mesma modalidade (por registro)
  const [editMesmaRegId, setEditMesmaRegId] = useState<string | null>(null);
  const [novoNumeroMesma, setNovoNumeroMesma] = useState("");
  const [erroMesma, setErroMesma] = useState<string | null>(null);
  const [salvandoMesmaId, setSalvandoMesmaId] = useState<string | null>(null);

  function iniciarEdicaoMulti(conf: ConflitoMultiModalidade) {
    const primeiraOcupada = conf.modalidadesOcupadas[0]?.modalidadeId ?? "";
    setEditMultiConfId(conf.id);
    setEditMultiModId(primeiraOcupada);
    setNovoNumeroMulti("");
    setErroMulti(null);
  }

  function cancelarEdicaoMulti() {
    setEditMultiConfId(null);
    setEditMultiModId("");
    setNovoNumeroMulti("");
    setErroMulti(null);
  }

  async function salvarNumeroMulti(conf: ConflitoMultiModalidade) {
    setErroMulti(null);
    const formatted = formatarNumeroCamisa(novoNumeroMulti);
    if (!formatted) {
      setErroMulti("Informe um número válido entre 00 e 99.");
      return;
    }

    const modAlvo = editMultiModId || conf.modalidadesOcupadas[0]?.modalidadeId;
    if (!modAlvo) {
      setErroMulti("Selecione a modalidade conflitante para alterar o número.");
      return;
    }

    // 1. Valida se o novo numero ja esta ocupado na modalidade conflitante
    const avaliacao = avaliarNumeroNaGrade(formatted, [modAlvo], registros);
    if (avaliacao.estado !== "LIVRE") {
      const ocupante = avaliacao.modalidadesOcupadas[0]?.donos
        .map((d) => d.nomeCompleto)
        .join(", ");
      setErroMulti(
        `O número #${formatted} já está ocupado em ${getModalidadeNome(modAlvo)}${
          ocupante ? ` por ${ocupante}` : ""
        }. Escolha outro número.`,
      );
      return;
    }

    // Encontra o registro do atleta que contem a modalidade ocupada
    const regAlvo = conf.registrosAtleta.find((r) =>
      r.modalidades.includes(modAlvo),
    );
    if (!regAlvo) {
      setErroMulti("Não foi possível localizar o registro desta modalidade.");
      return;
    }

    const restantesOcupadas = conf.modalidadesOcupadas.filter(
      (m) => m.modalidadeId !== modAlvo,
    );
    const proximaResolucao =
      restantesOcupadas.length > 0 ? regAlvo.resolucaoConflito : "NENHUM";

    const patchesIrmaos: { id: string; patch: AtualizacaoRegistroInput }[] =
      restantesOcupadas.length === 0
        ? conf.registrosAtleta
            .filter(
              (r) => r.id !== regAlvo.id && r.resolucaoConflito === "DUAS_CAMISAS",
            )
            .map((r) => ({
              id: r.id,
              patch: { resolucaoConflito: "NENHUM" as const },
            }))
        : [];

    setSalvandoMultiId(conf.id);
    try {
      if (regAlvo.modalidades.length > 1) {
        // 2 & 3. Divide o registro: mantem as modalidades livres no original (#original)
        // e cria novo registro apenas com a modalidade conflitante (#novoNumero)
        const modalidadesPreservadas = regAlvo.modalidades.filter(
          (m) => m !== modAlvo,
        );

        await onDividirRegistro({
          registroOriginalId: regAlvo.id,
          patchOriginal: {
            modalidades: modalidadesPreservadas,
            resolucaoConflito: proximaResolucao,
          },
          novoRegistro: {
            nomeCompleto: regAlvo.nomeCompleto,
            nomeCamisa: regAlvo.nomeCamisa,
            telefone: regAlvo.telefone,
            modalidades: [modAlvo],
            numero: formatted,
            tamanho: regAlvo.tamanho,
            situacao: regAlvo.situacao,
            pagamento: regAlvo.pagamento,
            resolucaoConflito: "NENHUM",
          },
          patchesIrmaos,
        });
      } else {
        // Caso o atleta ja tenha registros separados por modalidade, atualiza apenas o registro da modalidade ocupada
        await onAtualizarVarios([
          {
            id: regAlvo.id,
            patch: { numero: formatted, resolucaoConflito: "NENHUM" },
          },
          ...patchesIrmaos,
        ]);
      }

      cancelarEdicaoMulti();
    } catch (err) {
      setErroMulti(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar o novo número.",
      );
    } finally {
      setSalvandoMultiId(null);
    }
  }

  function iniciarEdicaoMesma(reg: RegistroUniforme) {
    setEditMesmaRegId(reg.id);
    setNovoNumeroMesma(reg.numero);
    setErroMesma(null);
  }

  async function salvarNumeroMesma(
    reg: RegistroUniforme,
    modalidadeId: string,
  ) {
    setErroMesma(null);
    const formatted = formatarNumeroCamisa(novoNumeroMesma);
    if (!formatted) {
      setErroMesma("Informe um número válido entre 00 e 99.");
      return;
    }

    const avaliacao = avaliarNumeroNaGrade(formatted, [modalidadeId], registros, {
      ignorarRegistroId: reg.id,
    });
    if (avaliacao.estado !== "LIVRE") {
      const ocupante = avaliacao.modalidadesOcupadas[0]?.donos
        .map((d) => d.nomeCompleto)
        .join(", ");
      setErroMesma(
        `O número #${formatted} já está ocupado em ${getModalidadeNome(
          modalidadeId,
        )}${ocupante ? ` por ${ocupante}` : ""}.`,
      );
      return;
    }

    setSalvandoMesmaId(reg.id);
    try {
      await onAtualizarRegistro(reg.id, {
        numero: formatted,
        resolucaoConflito: "NENHUM",
      });
      setEditMesmaRegId(null);
      setNovoNumeroMesma("");
      setErroMesma(null);
    } catch (err) {
      setErroMesma(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível atualizar o número.",
      );
    } finally {
      setSalvandoMesmaId(null);
    }
  }

  async function resolverComoDuasCamisas(registrosAtleta: RegistroUniforme[]) {
    await onAtualizarVarios(
      registrosAtleta.map((reg) => ({
        id: reg.id,
        patch: { resolucaoConflito: "DUAS_CAMISAS" as const },
      })),
    );
  }

  const semConflitos =
    resumo.mesmaModalidade.length === 0 && resumo.multiModalidade.length === 0;

  if (semConflitos) {
    return (
      <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
        <p className="font-heading text-base font-bold text-[#34D399]">
          Nenhum conflito de numeração detectado
        </p>
        <p className="mt-1 text-xs text-[#D4D4D8]">
          Todas as modalidades estão com numeração única e consistente.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Conflitos Multi-Modalidade */}
      <section className="obsidian-card overflow-hidden rounded-xl">
        <div className="border-b border-white/[0.06] px-5 py-4">
          <h2 className="font-heading text-base font-bold text-white">
            Conflitos multi-modalidade ({resumo.multiModalidade.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Mesmo atleta em 2 ou mais equipes com número livre em uma e ocupado em outra.
          </p>
        </div>

        {resumo.multiModalidade.length === 0 ? (
          <p className="px-5 py-5 text-xs text-[#71717A]">
            Nenhum conflito nesta categoria.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {resumo.multiModalidade.map((conf) => {
              const isEditingThis = editMultiConfId === conf.id;
              const modAlvoNome = getModalidadeNome(
                isEditingThis
                  ? editMultiModId
                  : (conf.modalidadesOcupadas[0]?.modalidadeId ?? ""),
              );
              const modsLivresLabel = conf.modalidadesLivres
                .map(getModalidadeNome)
                .join(", ");

              return (
                <div
                  key={conf.id}
                  className={`p-5 ${
                    conf.resolvidoDuasCamisas ? "bg-transparent" : "bg-[#D97706]/[0.035]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-lg border border-[#D97706]/40 bg-[#D97706]/15 px-2.5 py-1 font-heading text-sm font-bold tabular-nums text-[#FBBF24]">
                          #{conf.numero}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {conf.nomeAtleta}
                        </span>
                        {conf.resolvidoDuasCamisas ? (
                          <span className="whitespace-nowrap rounded-full border border-[#D97706]/40 bg-[#D97706]/15 px-2.5 py-0.5 text-xs font-medium text-[#FBBF24]">
                            2 camisas (definir 2º número)
                          </span>
                        ) : (
                          <span className="whitespace-nowrap rounded-full border border-[#D97706]/40 bg-[#D97706]/15 px-2.5 py-0.5 text-xs font-medium text-[#FBBF24]">
                            Pendente de resolução
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-[#D4D4D8]">
                        <p>
                          <span className="font-medium text-[#34D399]">Livre em:</span>{" "}
                          {modsLivresLabel}
                        </p>
                        <p>
                          <span className="font-medium text-[#FBBF24]">Ocupado em:</span>{" "}
                          {conf.modalidadesOcupadas
                            .map(
                              (m) =>
                                `${getModalidadeNome(m.modalidadeId)} por ${m.donos
                                  .map((d) => `${d.nomeCompleto} (${d.nomeCamisa})`)
                                  .join(", ")}`,
                            )
                            .join(" • ")}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!conf.resolvidoDuasCamisas && (
                        <button
                          type="button"
                          onClick={() => resolverComoDuasCamisas(conf.registrosAtleta)}
                          className="whitespace-nowrap rounded-lg bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-3.5 py-2 font-heading text-xs font-semibold text-[#050507] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] transition-all hover:brightness-110"
                        >
                          Comprar 2 camisas
                        </button>
                      )}
                      {!isEditingThis && (
                        <button
                          type="button"
                          onClick={() => iniciarEdicaoMulti(conf)}
                          className="whitespace-nowrap rounded-lg border border-white/[0.09] bg-[#07070A] px-3.5 py-2 font-heading text-xs font-semibold text-[#E4E4E7] transition-colors hover:border-[#C22354]/70 hover:text-white"
                        >
                          Editar número
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Editor direcionado apenas para a modalidade ocupada (divide o registro) */}
                  {isEditingThis && (
                    <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#07070A] px-4 py-3 text-xs">
                        <div className="space-y-1">
                          <p className="font-medium text-white">
                            Novo número apenas para{" "}
                            <span className="text-[#FBBF24]">{modAlvoNome}</span> •{" "}
                            <span className="text-[#34D399]">
                              {modsLivresLabel} mantém #{conf.numero}
                            </span>
                          </p>
                          {conf.modalidadesOcupadas.length > 1 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[11px] text-[#A1A1AA]">
                                Modalidade a alterar:
                              </span>
                              {conf.modalidadesOcupadas.map((oc) => (
                                <button
                                  key={oc.modalidadeId}
                                  type="button"
                                  onClick={() => {
                                    setEditMultiModId(oc.modalidadeId);
                                    setErroMulti(null);
                                  }}
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                    editMultiModId === oc.modalidadeId
                                      ? "border-[#C22354]/70 bg-[#A91D48]/20 text-white"
                                      : "border-white/[0.08] bg-white/[0.02] text-[#A1A1AA] hover:text-white"
                                  }`}
                                >
                                  {getModalidadeNome(oc.modalidadeId)}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={2}
                            autoFocus
                            value={novoNumeroMulti}
                            onChange={(e) => {
                              setNovoNumeroMulti(e.target.value.replace(/\D/g, ""));
                              setErroMulti(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                void salvarNumeroMulti(conf);
                              } else if (e.key === "Escape") {
                                cancelarEdicaoMulti();
                              }
                            }}
                            placeholder="00"
                            aria-label={`Novo número para ${modAlvoNome}`}
                            className="w-16 rounded-lg border border-[#C22354]/70 bg-[#09090D] px-2 py-1.5 text-center font-heading text-sm font-bold tabular-nums text-white placeholder-[#52525B] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={salvandoMultiId === conf.id}
                            onClick={() => salvarNumeroMulti(conf)}
                            className="obsidian-btn-primary whitespace-nowrap rounded-lg px-3.5 py-1.5 font-heading text-xs font-semibold text-white disabled:opacity-50"
                          >
                            {salvandoMultiId === conf.id ? "Salvando..." : "Salvar"}
                          </button>
                          <button
                            type="button"
                            onClick={cancelarEdicaoMulti}
                            className="whitespace-nowrap rounded-lg border border-white/[0.09] px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-white"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>

                      {erroMulti && (
                        <p
                          role="alert"
                          className="rounded-lg border border-[#C22354]/50 bg-[#A91D48]/15 px-3 py-2 text-xs font-medium text-[#FDA4AF]"
                        >
                          {erroMulti}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Conflitos na Mesma Modalidade */}
      <section className="obsidian-card overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-4">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Conflitos na mesma modalidade ({resumo.mesmaModalidade.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">
              Dois ou mais atletas usando o mesmo número dentro da mesma equipe.
            </p>
          </div>
        </div>

        {resumo.mesmaModalidade.length === 0 ? (
          <p className="px-5 py-5 text-xs text-[#71717A]">
            Nenhum conflito nesta categoria.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {resumo.mesmaModalidade.map((conf) => (
              <div key={conf.id} className="p-5">
                <div className="mb-3 flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg border border-[#C22354]/50 bg-[#A91D48]/15 px-2.5 py-1 font-heading text-sm font-bold tabular-nums text-[#F472B6]">
                    #{conf.numero}
                  </span>
                  <span className="font-heading text-sm font-bold text-white">
                    {getModalidadeNome(conf.modalidadeId)}
                  </span>
                  <span className="tabular-nums text-xs text-[#A1A1AA]">
                    ({conf.registros.length} atletas disputando)
                  </span>
                </div>

                <div className="divide-y divide-white/[0.05] overflow-hidden rounded-lg border border-white/[0.07] bg-[#07070A]">
                  {[...conf.registros]
                    .sort((a, b) => {
                      if (a.situacao !== b.situacao) {
                        return a.situacao === "JA_POSSUI" ? -1 : 1;
                      }
                      return a.criadoEm.localeCompare(b.criadoEm);
                    })
                    .map((reg) => {
                      const temPrioridade = reg.situacao === "JA_POSSUI";
                      return (
                        <div
                          key={reg.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-medium text-white">
                              {reg.nomeCompleto}
                            </span>
                            <span className="font-heading text-xs font-bold text-[#A1A1AA]">
                              {reg.nomeCamisa}
                            </span>
                            <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[11px] text-[#D4D4D8]">
                              {temPrioridade ? "Já possui" : "Vai comprar"}
                            </span>
                            {reg.pagamento === "PAGO" && (
                              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                                Pago
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1.5">
                            {temPrioridade ? (
                              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#D4D4D8]">
                                <svg
                                  className="h-3 w-3 text-[#A1A1AA]"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                                <span>Prioridade</span>
                              </span>
                            ) : editMesmaRegId === reg.id ? (
                              <>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    maxLength={2}
                                    autoFocus
                                    value={novoNumeroMesma}
                                    onChange={(e) => {
                                      setNovoNumeroMesma(e.target.value.replace(/\D/g, ""));
                                      setErroMesma(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        void salvarNumeroMesma(reg, conf.modalidadeId);
                                      } else if (e.key === "Escape") {
                                        setEditMesmaRegId(null);
                                        setErroMesma(null);
                                      }
                                    }}
                                    className="w-14 rounded-lg border border-[#C22354]/70 bg-[#09090D] px-2 py-1 text-center font-heading text-sm font-bold tabular-nums text-white focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    disabled={salvandoMesmaId === reg.id}
                                    onClick={() => salvarNumeroMesma(reg, conf.modalidadeId)}
                                    className="obsidian-btn-primary whitespace-nowrap rounded-lg px-3 py-1 font-heading text-xs font-semibold text-white disabled:opacity-50"
                                  >
                                    Salvar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditMesmaRegId(null);
                                      setErroMesma(null);
                                    }}
                                    className="whitespace-nowrap rounded-lg border border-white/[0.09] px-2.5 py-1 text-xs text-[#A1A1AA]"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                                {erroMesma && (
                                  <span className="text-[11px] text-[#FDA4AF]">
                                    {erroMesma}
                                  </span>
                                )}
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => iniciarEdicaoMesma(reg)}
                                className="whitespace-nowrap rounded-lg border border-white/[0.09] bg-[#09090D] px-3 py-1.5 font-heading text-xs font-semibold text-[#E4E4E7] transition-colors hover:border-[#C22354]/70 hover:text-white"
                              >
                                Editar número
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
