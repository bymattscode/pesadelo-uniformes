"use client";

import { useState } from "react";
import { getModalidadeNome } from "@/config/modalidades";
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-4">
          <div>
            <h2 className="font-heading text-base font-bold text-white">
              Conflitos multi-modalidade ({resumo.multiModalidade.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">
              Mesmo atleta em 2 ou mais equipes com número livre em uma e ocupado em outra.
            </p>
          </div>
          <span className="rounded-full border border-[#D97706]/30 bg-[#D97706]/12 px-2.5 py-1 text-xs font-medium text-[#FBBF24]">
            Cruzamento automático por nome
          </span>
        </div>

        {resumo.multiModalidade.length === 0 ? (
          <p className="px-5 py-5 text-xs text-[#71717A]">
            Nenhum conflito multi-modalidade encontrado.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {resumo.multiModalidade.map((conf) => {
              const principalReg = conf.registrosAtleta[0];
              const isEditingThis = conf.registrosAtleta.some(
                (r) => r.id === editandoId,
              );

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
                          <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#34D399]">
                            Resolvido: 2 camisas
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#D97706]/40 bg-[#D97706]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#FBBF24]">
                            Pendente de resolução
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-[#D4D4D8]">
                        <p>
                          <span className="font-medium text-[#34D399]">Livre em:</span>{" "}
                          {conf.modalidadesLivres.map(getModalidadeNome).join(", ")}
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
                          className="rounded-lg bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-3.5 py-2 font-heading text-xs font-semibold text-[#050507] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] transition-all hover:brightness-110"
                        >
                          Comprar 2 camisas
                        </button>
                      )}
                      {!isEditingThis && principalReg && (
                        <button
                          type="button"
                          onClick={() => iniciarEdicao(principalReg)}
                          className="rounded-lg border border-white/[0.09] bg-[#07070A] px-3.5 py-2 font-heading text-xs font-semibold text-[#E4E4E7] transition-colors hover:border-[#C22354]/70 hover:text-white"
                        >
                          Editar número
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditingThis && (
                    <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-3.5">
                      {conf.registrosAtleta.map((reg) => (
                        <div
                          key={reg.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#07070A] px-3.5 py-2.5 text-xs"
                        >
                          <span className="text-[#A1A1AA]">
                            Registro <strong className="text-white">{reg.id}</strong> (
                            {reg.modalidades.map(getModalidadeNome).join(", ")}) • Atual: #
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
                                className="w-16 rounded-lg border border-[#C22354]/70 bg-[#09090D] px-2 py-1 text-center font-heading text-sm font-bold tabular-nums text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={ocupadoId === reg.id}
                                onClick={() => salvarNumero(reg, conf.registrosAtleta)}
                                className="obsidian-btn-primary rounded-lg px-3 py-1.5 font-heading text-xs font-semibold text-white"
                              >
                                Salvar
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditandoId(null)}
                                className="rounded-lg border border-white/[0.09] px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-white"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => iniciarEdicao(reg)}
                              className="rounded-lg border border-white/[0.09] px-2.5 py-1 text-xs text-[#D4D4D8] hover:border-[#C22354]/70"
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
            Nenhuma colisão direta na mesma modalidade.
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
                  {conf.registros.map((reg) => (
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
                          {reg.situacao === "JA_POSSUI" ? "Já possui" : "Vai comprar"}
                        </span>
                        {reg.pagamento === "PAGO" && (
                          <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/12 px-2 py-0.5 text-[11px] font-medium text-[#34D399]">
                            Pago
                          </span>
                        )}
                      </div>

                      <div>
                        {editandoId === reg.id ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={2}
                              value={novoNumero}
                              onChange={(e) =>
                                setNovoNumero(e.target.value.replace(/\D/g, ""))
                              }
                              className="w-14 rounded-lg border border-[#C22354]/70 bg-[#09090D] px-2 py-1 text-center font-heading text-sm font-bold tabular-nums text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={ocupadoId === reg.id}
                              onClick={() => salvarNumero(reg)}
                              className="obsidian-btn-primary rounded-lg px-3 py-1 font-heading text-xs font-semibold text-white"
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditandoId(null)}
                              className="rounded-lg border border-white/[0.09] px-2.5 py-1 text-xs text-[#A1A1AA]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => iniciarEdicao(reg)}
                            className="rounded-lg border border-white/[0.09] bg-[#09090D] px-3 py-1.5 font-heading text-xs font-semibold text-[#E4E4E7] transition-colors hover:border-[#C22354]/70 hover:text-white"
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
