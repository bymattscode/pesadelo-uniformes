"use client";

import { useMemo, useState } from "react";
import { getModalidadeNome, getModalidadeSigla, MODALIDADES } from "@/config/modalidades";
import { ConflictsPanel } from "@/components/ConflictsPanel";
import { ProductionGrid } from "@/components/ProductionGrid";
import { detectarConflitos, formatarNumeroCamisa, normalizeName } from "@/lib/conflicts";
import { exportarPlanilhaUniformes } from "@/lib/excel-export";
import type {
  AtualizacaoRegistroInput,
  FiltroPagamentoAdmin,
  RegistroUniforme,
} from "@/types/uniforme";

interface AdminDashboardProps {
  registros: RegistroUniforme[];
  usuarioDiretoria: string;
  onAtualizarRegistro: (
    id: string,
    patch: AtualizacaoRegistroInput,
  ) => Promise<void>;
  onAtualizarVarios: (
    updates: { id: string; patch: AtualizacaoRegistroInput }[],
  ) => Promise<void>;
  onRemoverRegistro: (id: string) => Promise<void>;
}

type AdminTabId = "visao-geral" | "conflitos" | string;

export function AdminDashboard({
  registros,
  usuarioDiretoria,
  onAtualizarRegistro,
  onAtualizarVarios,
  onRemoverRegistro,
}: AdminDashboardProps) {
  const [abaAtiva, setAbaAtiva] = useState<AdminTabId>("visao-geral");
  const [filtro, setFiltro] = useState<FiltroPagamentoAdmin>("TODOS");
  const [busca, setBusca] = useState("");
  const [editNumeroId, setEditNumeroId] = useState<string | null>(null);
  const [editNumeroValor, setEditNumeroValor] = useState("");
  const [erroNumeroInline, setErroNumeroInline] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resumoConflitos = useMemo(
    () => detectarConflitos(registros),
    [registros],
  );

  // Conjunto de IDs envolvidos em conflito ativo para destacar na tabela
  const idsEmConflito = useMemo(() => {
    const set = new Set<string>();
    for (const c of resumoConflitos.mesmaModalidade) {
      for (const r of c.registros) set.add(r.id);
    }
    for (const c of resumoConflitos.multiModalidade) {
      if (!c.resolvidoDuasCamisas) {
        for (const r of c.registrosAtleta) set.add(r.id);
      }
    }
    return set;
  }, [resumoConflitos]);

  const contagemPorModalidade = useMemo(() => {
    const map: Record<string, number> = {};
    for (const mod of MODALIDADES) {
      map[mod.id] = 0;
    }
    for (const reg of registros) {
      for (const modId of reg.modalidades) {
        map[modId] = (map[modId] ?? 0) + 1;
      }
    }
    return map;
  }, [registros]);

  const kpis = useMemo(() => {
    let pagos = 0;
    let pendentes = 0;
    let jaPossui = 0;
    for (const r of registros) {
      if (r.pagamento === "PAGO") pagos += 1;
      else if (r.pagamento === "PENDENTE") pendentes += 1;
      else jaPossui += 1;
    }
    return { total: registros.length, pagos, pendentes, jaPossui };
  }, [registros]);

  const registrosDaAba = useMemo(() => {
    if (abaAtiva === "visao-geral" || abaAtiva === "conflitos") {
      return registros;
    }
    return registros.filter((r) => r.modalidades.includes(abaAtiva));
  }, [registros, abaAtiva]);

  const registrosFiltrados = useMemo(() => {
    const termo = normalizeName(busca.replace(/^#/, ""));
    return registrosDaAba
      .filter((r) => {
        if (filtro === "JA_POSSUI" && r.situacao !== "JA_POSSUI") return false;
        if (filtro === "PENDENTE" && r.pagamento !== "PENDENTE") return false;
        if (filtro === "PAGO" && r.pagamento !== "PAGO") return false;
        if (!termo) return true;
        return (
          normalizeName(r.nomeCompleto).includes(termo) ||
          normalizeName(r.nomeCamisa).includes(termo) ||
          r.numero.includes(termo) ||
          (r.telefone ?? "").includes(termo)
        );
      })
      .sort((a, b) => a.numero.localeCompare(b.numero));
  }, [registrosDaAba, filtro, busca]);

  async function confirmarPagamento(reg: RegistroUniforme) {
    await onAtualizarRegistro(reg.id, { pagamento: "PAGO" });
  }

  async function estornarPagamento(reg: RegistroUniforme) {
    await onAtualizarRegistro(reg.id, { pagamento: "PENDENTE" });
  }

  async function salvarEdicaoNumero(reg: RegistroUniforme) {
    const formatted = formatarNumeroCamisa(editNumeroValor);
    if (!formatted) {
      setErroNumeroInline("Use 00 a 99");
      return;
    }
    await onAtualizarRegistro(reg.id, {
      numero: formatted,
      resolucaoConflito: "NENHUM",
    });
    setEditNumeroId(null);
    setEditNumeroValor("");
    setErroNumeroInline(null);
  }

  const tituloEscopo =
    abaAtiva === "visao-geral" ? "Todas as Modalidades" : getModalidadeNome(abaAtiva);

  return (
    <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6">
      {/* Cabecalho Administrativo */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[#232329] pb-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#A91D48] uppercase">
            DIRETORIA AAAEFGA // OPERADOR: {usuarioDiretoria.toUpperCase()}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[0.03em] text-[#F4F4F5] uppercase">
            Painel de Gestão de Uniformes
          </h1>
        </div>

        <button
          type="button"
          onClick={() => exportarPlanilhaUniformes(registros)}
          className="inline-flex items-center gap-2 bg-[#A91D48] px-4 py-2.5 text-xs font-bold tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#C22354]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M10 3v9m0 0l-3.5-3.5M10 12l3.5-3.5M4 15.5h12" />
          </svg>
          <span>Baixar Excel (.xlsx)</span>
        </button>
      </div>

      {/* Faixa de KPIs compacta */}
      <div className="mb-5 grid grid-cols-2 divide-x divide-y divide-[#232329] border border-[#232329] bg-[#121215] sm:grid-cols-5 sm:divide-y-0">
        <div className="px-4 py-3">
          <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#71717A] uppercase">
            Total Registros
          </span>
          <span className="mt-1 block font-display text-2xl font-extrabold tabular-nums text-[#F4F4F5]">
            {kpis.total}
          </span>
        </div>
        <div className="px-4 py-3">
          <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#10B981] uppercase">
            Pagamentos Confirmados
          </span>
          <span className="mt-1 block font-display text-2xl font-extrabold tabular-nums text-[#34D399]">
            {kpis.pagos}
          </span>
        </div>
        <div className="px-4 py-3">
          <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#D97706] uppercase">
            Pagamentos Pendentes
          </span>
          <span className="mt-1 block font-display text-2xl font-extrabold tabular-nums text-[#FBBF24]">
            {kpis.pendentes}
          </span>
        </div>
        <div className="px-4 py-3">
          <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#71717A] uppercase">
            Já Possuem Camisa
          </span>
          <span className="mt-1 block font-display text-2xl font-extrabold tabular-nums text-[#D4D4D8]">
            {kpis.jaPossui}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setAbaAtiva("conflitos")}
          className="col-span-2 px-4 py-3 text-left transition-colors hover:bg-[#19191E] sm:col-span-1"
        >
          <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#A91D48] uppercase">
            Conflitos Ativos
          </span>
          <span className="mt-1 block font-display text-2xl font-extrabold tabular-nums text-[#F472B6]">
            {resumoConflitos.totalAtivos}
          </span>
        </button>
      </div>

      {/* Navegacao por abas estilo planilha multi-abas */}
      <div
        role="tablist"
        aria-label="Abas de planilha por modalidade"
        className="mb-5 flex items-center gap-1 overflow-x-auto border-b border-[#232329] pb-px"
      >
        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === "visao-geral"}
          onClick={() => setAbaAtiva("visao-geral")}
          className={`shrink-0 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors ${
            abaAtiva === "visao-geral"
              ? "border-[#A91D48] bg-[#121215] text-white"
              : "border-transparent text-[#A1A1AA] hover:bg-[#121215]/60 hover:text-[#F4F4F5]"
          }`}
        >
          Visão Geral{" "}
          <span className="ml-1 tabular-nums text-[11px] text-[#71717A]">
            ({registros.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === "conflitos"}
          onClick={() => setAbaAtiva("conflitos")}
          className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors ${
            abaAtiva === "conflitos"
              ? "border-[#A91D48] bg-[#121215] text-white"
              : "border-transparent text-[#A1A1AA] hover:bg-[#121215]/60 hover:text-[#F4F4F5]"
          }`}
        >
          <span>Conflitos</span>
          <span
            className={`tabular-nums px-1.5 py-0.5 text-[10px] font-bold ${
              resumoConflitos.totalAtivos > 0
                ? "bg-[#A91D48] text-white"
                : "bg-[#232329] text-[#A1A1AA]"
            }`}
          >
            {resumoConflitos.totalAtivos}
          </span>
        </button>

        {MODALIDADES.map((mod) => {
          const active = abaAtiva === mod.id;
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setAbaAtiva(mod.id)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
                active
                  ? "border-[#A91D48] bg-[#121215] font-semibold text-white"
                  : "border-transparent text-[#A1A1AA] hover:bg-[#121215]/60 hover:text-[#F4F4F5]"
              }`}
            >
              <span>{mod.nome}</span>
              <span className="ml-1.5 tabular-nums text-[11px] text-[#71717A]">
                ({contagemPorModalidade[mod.id] ?? 0})
              </span>
            </button>
          );
        })}
      </div>

      {/* Conteudo da aba selecionada */}
      {abaAtiva === "conflitos" ? (
        <ConflictsPanel
          resumo={resumoConflitos}
          onAtualizarRegistro={onAtualizarRegistro}
          onAtualizarVarios={onAtualizarVarios}
        />
      ) : (
        <div className="space-y-5">
          {/* Grade de Confeccao (Apenas Pagos) */}
          <ProductionGrid registros={registrosDaAba} escopoLabel={tituloEscopo} />

          {/* Barra de Filtros e Busca */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#232329] bg-[#121215] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "TODOS", label: "Todos" },
                  { id: "JA_POSSUI", label: "Já possui" },
                  { id: "PENDENTE", label: "Pendente" },
                  { id: "PAGO", label: "Pago" },
                ] as const
              ).map((item) => {
                const active = filtro === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFiltro(item.id)}
                    className={`border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#A91D48] bg-[#A91D48] text-white"
                        : "border-[#232329] bg-[#09090B] text-[#A1A1AA] hover:border-[#3A3A44] hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome, camisa ou número..."
                className="w-64 border border-[#232329] bg-[#09090B] px-3 py-1.5 text-xs text-[#F4F4F5] placeholder-[#52525B] focus:border-[#A91D48] focus:outline-none sm:w-72"
              />
              <span className="tabular-nums text-xs text-[#71717A]">
                {registrosFiltrados.length} linha(s)
              </span>
            </div>
          </div>

          {/* Tabela de Atletas estilo Planilha */}
          <div className="overflow-x-auto border border-[#232329] bg-[#121215]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#232329] bg-[#0D0D10] text-[10px] font-semibold tracking-[0.12em] text-[#8E8E98] uppercase">
                  <th className="px-3 py-2.5">Nº</th>
                  <th className="px-3 py-2.5">Atleta</th>
                  <th className="px-3 py-2.5">Nome Camisa</th>
                  {abaAtiva === "visao-geral" && (
                    <th className="px-3 py-2.5">Modalidades</th>
                  )}
                  <th className="px-3 py-2.5">Tam</th>
                  <th className="px-3 py-2.5">Situação</th>
                  <th className="px-3 py-2.5">Pagamento</th>
                  <th className="px-3 py-2.5">Status Conflito</th>
                  <th className="px-3 py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232329] tabular-nums">
                {registrosFiltrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={abaAtiva === "visao-geral" ? 9 : 8}
                      className="px-4 py-8 text-center text-xs text-[#71717A]"
                    >
                      Nenhum registro encontrado com os filtros atuais.
                    </td>
                  </tr>
                ) : (
                  registrosFiltrados.map((reg) => {
                    const emConflito = idsEmConflito.has(reg.id);
                    const editandoEste = editNumeroId === reg.id;

                    return (
                      <tr
                        key={reg.id}
                        className={`transition-colors hover:bg-[#17171C] ${
                          emConflito ? "bg-[#A91D48]/[0.04]" : ""
                        }`}
                      >
                        {/* Numero */}
                        <td className="px-3 py-2.5">
                          {editandoEste ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  maxLength={2}
                                  value={editNumeroValor}
                                  onChange={(e) => {
                                    setEditNumeroValor(e.target.value.replace(/\D/g, ""));
                                    setErroNumeroInline(null);
                                  }}
                                  className="w-11 border border-[#A91D48] bg-[#09090B] px-1 py-0.5 text-center font-display text-base font-bold text-white focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => salvarEdicaoNumero(reg)}
                                  className="bg-[#A91D48] px-1.5 py-1 text-[10px] font-bold text-white"
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditNumeroId(null);
                                    setErroNumeroInline(null);
                                  }}
                                  className="border border-[#232329] px-1.5 py-1 text-[10px] text-[#A1A1AA]"
                                >
                                  X
                                </button>
                              </div>
                              {erroNumeroInline && (
                                <span className="block text-[10px] text-[#FDA4AF]">
                                  {erroNumeroInline}
                                </span>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              title="Clique para editar o número"
                              onClick={() => {
                                setEditNumeroId(reg.id);
                                setEditNumeroValor(reg.numero);
                                setErroNumeroInline(null);
                              }}
                              className="inline-flex min-w-[36px] items-center justify-center border border-[#232329] bg-[#09090B] px-2 py-0.5 font-display text-lg font-extrabold text-[#F4F4F5] hover:border-[#A91D48]"
                            >
                              {reg.numero}
                            </button>
                          )}
                        </td>

                        {/* Atleta */}
                        <td className="px-3 py-2.5">
                          <span className="block font-medium text-[#F4F4F5]">
                            {reg.nomeCompleto}
                          </span>
                          {reg.telefone && (
                            <span className="block text-[11px] text-[#71717A]">
                              {reg.telefone}
                            </span>
                          )}
                        </td>

                        {/* Nome na Camisa */}
                        <td className="px-3 py-2.5 font-display text-sm font-bold tracking-[0.06em] text-[#E4E4E7]">
                          {reg.nomeCamisa}
                        </td>

                        {/* Modalidades (na Visao Geral) */}
                        {abaAtiva === "visao-geral" && (
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {reg.modalidades.map((m) => (
                                <span
                                  key={m}
                                  title={getModalidadeNome(m)}
                                  className="border border-[#232329] bg-[#09090B] px-1.5 py-0.5 font-display text-[11px] font-bold tracking-wider text-[#D4D4D8]"
                                >
                                  {getModalidadeSigla(m)}
                                </span>
                              ))}
                            </div>
                          </td>
                        )}

                        {/* Tamanho */}
                        <td className="px-3 py-2.5 font-display text-sm font-bold text-[#F4F4F5]">
                          {reg.tamanho}
                        </td>

                        {/* Situacao */}
                        <td className="px-3 py-2.5 text-[#A1A1AA]">
                          {reg.situacao === "JA_POSSUI" ? "Já possui" : "Vai comprar"}
                        </td>

                        {/* Pagamento */}
                        <td className="px-3 py-2.5">
                          {reg.pagamento === "PAGO" ? (
                            <span className="inline-block border border-[#10B981]/50 bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#34D399] uppercase">
                              Pago
                            </span>
                          ) : reg.pagamento === "PENDENTE" ? (
                            <span className="inline-block border border-[#D97706]/60 bg-[#D97706]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#FBBF24] uppercase">
                              Pendente
                            </span>
                          ) : (
                            <span className="inline-block border border-[#232329] bg-[#09090B] px-2 py-0.5 text-[10px] font-medium text-[#71717A] uppercase">
                              N/A
                            </span>
                          )}
                        </td>

                        {/* Status Conflito */}
                        <td className="px-3 py-2.5">
                          {emConflito ? (
                            <button
                              type="button"
                              onClick={() => setAbaAtiva("conflitos")}
                              className="inline-block border border-[#A91D48] bg-[#A91D48]/15 px-2 py-0.5 text-[10px] font-bold text-[#F472B6] hover:bg-[#A91D48]/25"
                            >
                              Em Conflito
                            </button>
                          ) : reg.resolucaoConflito === "DUAS_CAMISAS" ? (
                            <span className="inline-block border border-[#D97706]/50 bg-[#D97706]/10 px-2 py-0.5 text-[10px] font-semibold text-[#FBBF24]">
                              2 Camisas
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#52525B]">OK</span>
                          )}
                        </td>

                        {/* Acoes (Confirmacao 1-clique + excluir) */}
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {reg.pagamento === "PENDENTE" && (
                              <button
                                type="button"
                                onClick={() => confirmarPagamento(reg)}
                                className="border border-[#10B981] bg-[#10B981]/15 px-2.5 py-1 text-[11px] font-bold text-[#34D399] transition-colors hover:bg-[#10B981] hover:text-[#09090B]"
                              >
                                Confirmar Pago
                              </button>
                            )}
                            {reg.pagamento === "PAGO" && (
                              <button
                                type="button"
                                onClick={() => estornarPagamento(reg)}
                                className="border border-[#232329] bg-[#09090B] px-2 py-1 text-[11px] text-[#A1A1AA] hover:border-[#D97706] hover:text-[#FBBF24]"
                              >
                                Marcar Pendente
                              </button>
                            )}

                            {confirmDeleteId === reg.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onRemoverRegistro(reg.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="bg-[#A91D48] px-2 py-1 text-[10px] font-bold text-white"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="border border-[#232329] px-1.5 py-1 text-[10px] text-[#A1A1AA]"
                                >
                                  Não
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(reg.id)}
                                className="border border-[#232329] bg-[#09090B] px-2 py-1 text-[11px] text-[#71717A] hover:border-[#A91D48] hover:text-[#FDA4AF]"
                              >
                                Excluir
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
