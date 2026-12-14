"use client";

import { useState } from "react";
import { getModalidadeNome, getModalidadeSigla } from "@/config/modalidades";
import { formatarNumeroCamisa } from "@/lib/conflicts";
import type {
  AtualizacaoRegistroInput,
  RegistroUniforme,
  ResumoConflitos,
} from "@/types/uniforme";

interface ConflictsPanelProps {
  resumo: ResumoConflitos;
  onAtualizarRegistro: (
    id: string,
    patch: AtualizacaoRegistroInput,
  ) => Promise<void>;
  onAtualizarVarios: (
    updates: { id: string; patch: AtualizacaoRegistroInput }[],
  ) => Promise<void>;
}

export function ConflictsPanel({
  resumo,
  onAtualizarRegistro,
  onAtualizarVarios,
}: ConflictsPanelProps) {
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [novoNumero, setNovoNumero] = useState("");
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);

  function iniciarEdicao(reg: RegistroUniforme) {
    setEditandoId(reg.id);
    setNovoNumero(reg.numero);
    setErroEdicao(null);
  }

  async function salvarNumero(
    reg: RegistroUniforme,
    irmaosGrupo?: RegistroUniforme[],
  ) {
    const formatted = formatarNumeroCamisa(novoNumero);
    if (!formatted) {
      setErroEdicao("Informe um número válido entre 00 e 99.");
      return;
    }
    setOcupadoId(reg.id);
    try {
      const updates: { id: string; patch: AtualizacaoRegistroInput }[] = [
        {
          id: reg.id,
          patch: { numero: formatted, resolucaoConflito: "NENHUM" },
        },
      ];
      if (irmaosGrupo) {
        for (const irmao of irmaosGrupo) {
          if (irmao.id !== reg.id && irmao.resolucaoConflito === "DUAS_CAMISAS") {
            updates.push({
              id: irmao.id,
              patch: { resolucaoConflito: "NENHUM" },
            });
          }
        }
      }
      if (updates.length > 1) {
        await onAtualizarVarios(updates);
      } else {
        await onAtualizarRegistro(reg.id, updates[0].patch);
      }
      setEditandoId(null);
      setNovoNumero("");
      setErroEdicao(null);
    } finally {
      setOcupadoId(null);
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
      <div className="border border-[#10B981]/40 bg-[#10B981]/10 p-6">
        <p className="font-display text-xl font-bold tracking-[0.04em] text-[#34D399] uppercase">
          Nenhum Conflito de Numeração Detectado
        </p>
        <p className="mt-1 text-xs text-[#D4D4D8]">
          Todas as modalidades estão com numeração única e consistente.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Conflitos Multi-Modalidade */}
      <section className="border border-[#232329] bg-[#121215]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232329] px-4 py-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#D97706] uppercase">
              DETECÇÃO AUTOMÁTICA // CRUZAMENTO POR NOME NORMALIZADO
            </p>
            <h3 className="font-display text-lg font-bold tracking-[0.04em] text-[#F4F4F5] uppercase">
              Conflitos Multi-Modalidade ({resumo.multiModalidade.length})
            </h3>
          </div>
          <span className="text-xs text-[#A1A1AA]">
            Resolva em 1 clique marcando &quot;Comprar 2 camisas&quot; ou editando o número.
          </span>
        </div>

        {resumo.multiModalidade.length === 0 ? (
          <p className="px-4 py-4 text-xs text-[#71717A]">
            Nenhum conflito multi-modalidade encontrado.
          </p>
        ) : (
          <div className="divide-y divide-[#232329]">
            {resumo.multiModalidade.map((conf) => {
              const principalReg = conf.registrosAtleta[0];
              const isEditingThis = conf.registrosAtleta.some(
                (r) => r.id === editandoId,
              );

              return (
                <div
                  key={conf.id}
                  className={`p-4 ${
                    conf.resolvidoDuasCamisas ? "bg-[#0E0E11]" : "bg-[#D97706]/[0.05]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="border border-[#D97706]/70 bg-[#D97706]/20 px-2 py-0.5 font-display text-base font-extrabold tabular-nums text-[#FBBF24]">
                          #{conf.numero}
                        </span>
                        <span className="text-sm font-semibold text-[#F4F4F5]">
                          {conf.nomeAtleta}
                        </span>
                        {conf.resolvidoDuasCamisas ? (
                          <span className="border border-[#10B981]/50 bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#34D399] uppercase">
                            Resolvido: 2 Camisas
                          </span>
                        ) : (
                          <span className="border border-[#D97706]/70 bg-[#D97706]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#FBBF24] uppercase">
                            Pendente de Resolução
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-[#D4D4D8]">
                        <p>
                          <span className="font-semibold text-[#34D399]">Livre em:</span>{" "}
                          {conf.modalidadesLivres.map(getModalidadeNome).join(", ")}
                        </p>
                        <p>
                          <span className="font-semibold text-[#FBBF24]">Ocupado em:</span>{" "}
                          {conf.modalidadesOcupadas
                            .map(
                              (m) =>
                                `${getModalidadeNome(m.modalidadeId)} por ${m.donos
                                  .map((d) => `${d.nomeCompleto} (${d.nomeCamisa})`)
                                  .join(", ")}`,
                            )
                            .join(" | ")}
                        </p>
                      </div>
                    </div>

                    {/* Acoes em 1 clique */}
                    <div className="flex flex-wrap items-center gap-2">
                      {!conf.resolvidoDuasCamisas && (
                        <button
                          type="button"
                          onClick={() => resolverComoDuasCamisas(conf.registrosAtleta)}
                          className="border border-[#D97706] bg-[#D97706] px-3 py-1.5 text-xs font-bold text-[#09090B] transition-colors hover:bg-[#F59E0B]"
                        >
                          Comprar 2 camisas
                        </button>
                      )}
                      {!isEditingThis && principalReg && (
                        <button
                          type="button"
                          onClick={() => iniciarEdicao(principalReg)}
                          className="border border-[#32323B] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:border-[#A91D48] hover:text-white"
                        >
                          Editar número
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Editor inline para o(s) registro(s) do atleta */}
                  {isEditingThis && (
                    <div className="mt-3 space-y-2 border-t border-[#232329] pt-3">
                      {conf.registrosAtleta.map((reg) => (
                        <div
                          key={reg.id}
                          className="flex flex-wrap items-center justify-between gap-2 bg-[#09090B] px-3 py-2 text-xs"
                        >
                          <span className="text-[#A1A1AA]">
                            Registro <strong className="text-[#F4F4F5]">{reg.id}</strong> (
                            {reg.modalidades.map(getModalidadeSigla).join(", ")}) • Atual: #
                            {reg.numero}
                          </span>
                          {editandoId === reg.id ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={2}
                                value={novoNumero}
                                onChange={(e) =>
                                  setNovoNumero(e.target.value.replace(/\D/g, ""))
                                }
                                placeholder="00"
                                className="w-16 border border-[#A91D48] bg-[#121215] px-2 py-1 text-center font-display text-base font-bold tabular-nums text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={ocupadoId === reg.id}
                                onClick={() => salvarNumero(reg, conf.registrosAtleta)}
                                className="bg-[#A91D48] px-3 py-1 text-xs font-bold text-white hover:bg-[#C22354]"
                              >
                                Salvar
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditandoId(null)}
                                className="border border-[#232329] px-2.5 py-1 text-xs text-[#A1A1AA] hover:text-white"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => iniciarEdicao(reg)}
                              className="border border-[#232329] px-2.5 py-1 text-xs text-[#D4D4D8] hover:border-[#A91D48]"
                            >
                              Alterar este registro
                            </button>
                          )}
                        </div>
                      ))}
                      {erroEdicao && (
                        <p className="text-xs text-[#FDA4AF]">{erroEdicao}</p>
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
      <section className="border border-[#232329] bg-[#121215]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232329] px-4 py-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#A91D48] uppercase">
              COLISÃO DIRETA NA MESMA ABA
            </p>
            <h3 className="font-display text-lg font-bold tracking-[0.04em] text-[#F4F4F5] uppercase">
              Conflitos na Mesma Modalidade ({resumo.mesmaModalidade.length})
            </h3>
          </div>
          <span className="text-xs text-[#A1A1AA]">
            2 ou mais atletas disputando o mesmo número na mesma modalidade.
          </span>
        </div>

        {resumo.mesmaModalidade.length === 0 ? (
          <p className="px-4 py-4 text-xs text-[#71717A]">
            Nenhuma colisão direta na mesma modalidade.
          </p>
        ) : (
          <div className="divide-y divide-[#232329]">
            {resumo.mesmaModalidade.map((conf) => (
              <div key={conf.id} className="p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2.5">
                  <span className="border border-[#A91D48] bg-[#A91D48]/20 px-2 py-0.5 font-display text-base font-extrabold tabular-nums text-[#F472B6]">
                    #{conf.numero}
                  </span>
                  <span className="font-display text-base font-bold tracking-[0.04em] text-[#F4F4F5] uppercase">
                    {getModalidadeNome(conf.modalidadeId)}
                  </span>
                  <span className="tabular-nums text-xs text-[#8E8E98]">
                    ({conf.registros.length} atletas disputando)
                  </span>
                </div>

                <div className="divide-y divide-[#232329] border border-[#232329] bg-[#09090B]">
                  {conf.registros.map((reg) => (
                    <div
                      key={reg.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold text-[#F4F4F5]">
                          {reg.nomeCompleto}
                        </span>
                        <span className="font-display text-sm font-bold tracking-wider text-[#A1A1AA]">
                          {reg.nomeCamisa}
                        </span>
                        <span className="border border-[#232329] bg-[#121215] px-1.5 py-0.5 text-[10px] text-[#D4D4D8]">
                          {reg.situacao === "JA_POSSUI" ? "Já possui" : "Vai comprar"}
                        </span>
                        {reg.pagamento === "PAGO" && (
                          <span className="border border-[#10B981]/50 bg-[#10B981]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#34D399]">
                            PAGO
                          </span>
                        )}
                        {reg.resolucaoConflito === "DUAS_CAMISAS" && (
                          <span className="border border-[#D97706]/50 bg-[#D97706]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#FBBF24]">
                            2 Camisas
                          </span>
                        )}
                      </div>

                      <div>
                        {editandoId === reg.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={2}
                              value={novoNumero}
                              onChange={(e) =>
                                setNovoNumero(e.target.value.replace(/\D/g, ""))
                              }
                              className="w-14 border border-[#A91D48] bg-[#121215] px-2 py-1 text-center font-display text-base font-bold tabular-nums text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={ocupadoId === reg.id}
                              onClick={() => salvarNumero(reg)}
                              className="bg-[#A91D48] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#C22354]"
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditandoId(null)}
                              className="border border-[#232329] px-2 py-1 text-xs text-[#A1A1AA]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => iniciarEdicao(reg)}
                            className="border border-[#32323B] bg-[#121215] px-2.5 py-1 text-xs font-medium text-[#E4E4E7] hover:border-[#A91D48] hover:text-white"
                          >
                            Editar número
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
