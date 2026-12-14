"use client";

import { useMemo, useState } from "react";
import { getModalidadeNome, MODALIDADES } from "@/config/modalidades";
import { ConflictsPanel } from "@/components/ConflictsPanel";
import { ProductionGrid } from "@/components/ProductionGrid";
import {
  calcularGradeConfeccao,
  detectarConflitos,
  formatarNumeroCamisa,
  normalizeName,
} from "@/lib/conflicts";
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

type AdminViewId = "visao-geral" | "conflitos" | "confeccao" | string;

export function AdminDashboard({
  registros,
  usuarioDiretoria,
  onAtualizarRegistro,
  onAtualizarVarios,
  onRemoverRegistro,
}: AdminDashboardProps) {
  const [visaoAtiva, setVisaoAtiva] = useState<AdminViewId>("visao-geral");
  const [sidebarAbertaMobile, setSidebarAbertaMobile] = useState(false);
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

  const gradeGlobal = useMemo(
    () => calcularGradeConfeccao(registros),
    [registros],
  );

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

  const isTabelaView =
    visaoAtiva !== "conflitos" && visaoAtiva !== "confeccao";

  const registrosDoEscopo = useMemo(() => {
    if (
      visaoAtiva === "visao-geral" ||
      visaoAtiva === "conflitos" ||
      visaoAtiva === "confeccao"
    ) {
      return registros;
    }
    return registros.filter((r) => r.modalidades.includes(visaoAtiva));
  }, [registros, visaoAtiva]);

  const metricasEscopo = useMemo(() => {
    let pagos = 0;
    let pendentes = 0;
    let jaPossui = 0;
    for (const r of registrosDoEscopo) {
      if (r.pagamento === "PAGO") pagos += 1;
      else if (r.pagamento === "PENDENTE") pendentes += 1;
      else jaPossui += 1;
    }
    return { total: registrosDoEscopo.length, pagos, pendentes, jaPossui };
  }, [registrosDoEscopo]);

  const registrosFiltrados = useMemo(() => {
    const termo = normalizeName(busca.replace(/^#/, ""));
    return registrosDoEscopo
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
  }, [registrosDoEscopo, filtro, busca]);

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

  function selecionarVisao(id: AdminViewId) {
    setVisaoAtiva(id);
    setSidebarAbertaMobile(false);
  }

  const tituloVisao =
    visaoAtiva === "visao-geral"
      ? "Visão Geral"
      : visaoAtiva === "conflitos"
        ? "Conflitos"
        : visaoAtiva === "confeccao"
          ? "Grade de Confecção"
          : getModalidadeNome(visaoAtiva);

  const sidebarNav = (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="space-y-5">
        {/* Secao Geral */}
        <div>
          <p className="mb-1.5 px-2.5 text-xs font-medium text-[#6B7280]">Geral</p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => selecionarVisao("visao-geral")}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                visaoAtiva === "visao-geral"
                  ? "bg-[#A91D48]/15 text-white"
                  : "text-[#D1D5DB] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    visaoAtiva === "visao-geral" ? "bg-[#A91D48]" : "bg-transparent"
                  }`}
                />
                Visão Geral
              </span>
              <span className="tabular-nums text-xs text-[#9CA3AF]">
                {registros.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => selecionarVisao("conflitos")}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                visaoAtiva === "conflitos"
                  ? "bg-[#A91D48]/15 text-white"
                  : "text-[#D1D5DB] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    visaoAtiva === "conflitos" ? "bg-[#A91D48]" : "bg-transparent"
                  }`}
                />
                Conflitos
              </span>
              {resumoConflitos.totalAtivos > 0 ? (
                <span className="rounded-full bg-[#A91D48] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                  {resumoConflitos.totalAtivos}
                </span>
              ) : (
                <span className="tabular-nums text-xs text-[#6B7280]">0</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => selecionarVisao("confeccao")}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                visaoAtiva === "confeccao"
                  ? "bg-[#A91D48]/15 text-white"
                  : "text-[#D1D5DB] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    visaoAtiva === "confeccao" ? "bg-[#A91D48]" : "bg-transparent"
                  }`}
                />
                Grade de Confecção
              </span>
              <span className="rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#34D399]">
                {gradeGlobal.totalPecas}
              </span>
            </button>
          </div>
        </div>

        {/* Secao Modalidades */}
        <div className="border-t border-white/[0.07] pt-4">
          <p className="mb-1.5 px-2.5 text-xs font-medium text-[#6B7280]">
            Modalidades
          </p>
          <div className="space-y-0.5">
            {MODALIDADES.map((mod) => {
              const active = visaoAtiva === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => selecionarVisao(mod.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    active
                      ? "bg-[#A91D48]/15 font-medium text-white"
                      : "text-[#9CA3AF] hover:bg-white/[0.04] hover:text-[#F3F4F6]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        active ? "bg-[#A91D48]" : "bg-transparent"
                      }`}
                    />
                    <span className="truncate">{mod.nome}</span>
                  </span>
                  <span className="ml-2 shrink-0 tabular-nums text-xs text-[#6B7280]">
                    {contagemPorModalidade[mod.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rodape discreto da sidebar */}
      <div className="border-t border-white/[0.07] px-2.5 pt-3 text-xs text-[#6B7280]">
        Diretoria • <span className="text-[#9CA3AF]">{usuarioDiretoria}</span>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      <div className="flex items-start gap-6">
        {/* Sidebar fixa no desktop */}
        <aside className="sticky top-20 hidden w-64 shrink-0 rounded-xl border border-white/[0.07] bg-[#12151E] p-3.5 lg:block">
          {sidebarNav}
        </aside>

        {/* Drawer colapsavel no mobile */}
        {sidebarAbertaMobile && (
          <div
            className="fixed inset-0 z-40 flex bg-black/70 backdrop-blur-xs lg:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSidebarAbertaMobile(false);
            }}
          >
            <div className="h-full w-72 overflow-y-auto border-r border-white/[0.08] bg-[#12151E] p-4 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
                <span className="font-heading text-sm font-bold text-[#F3F4F6]">
                  Navegação
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarAbertaMobile(false)}
                  className="rounded-lg border border-white/[0.08] px-2.5 py-1 text-xs text-[#9CA3AF]"
                >
                  Fechar
                </button>
              </div>
              {sidebarNav}
            </div>
          </div>
        )}

        {/* Area Principal */}
        <main className="min-w-0 flex-1 space-y-4">
          {/* Topo compacto com titulo da visao + acao principal */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSidebarAbertaMobile(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#12151E] px-3 py-2 text-xs font-medium text-[#E5E7EB] lg:hidden"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M3 6h14M3 10h14M3 14h14" />
                </svg>
                <span>Menu</span>
              </button>
              <h1 className="font-heading text-xl font-bold tracking-tight text-[#F3F4F6] sm:text-2xl">
                {tituloVisao}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => exportarPlanilhaUniformes(registros)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#A91D48] px-4 py-2 font-heading text-xs font-semibold text-white transition-colors hover:bg-[#BE2252]"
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

          {/* Conteudo conforme visao */}
          {visaoAtiva === "conflitos" ? (
            <ConflictsPanel
              resumo={resumoConflitos}
              onAtualizarRegistro={onAtualizarRegistro}
              onAtualizarVarios={onAtualizarVarios}
            />
          ) : visaoAtiva === "confeccao" ? (
            <ProductionGrid registros={registros} />
          ) : (
            <>
              {/* Barra de busca + filtros + faixa unica de resumo */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <input
                      type="search"
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      placeholder="Buscar por nome, camisa ou número..."
                      className="w-full rounded-lg border border-white/[0.09] bg-[#0D1017] px-3.5 py-2 text-xs text-[#F3F4F6] placeholder-[#6B7280] transition-colors focus:border-[#A91D48] focus:outline-none focus:ring-1 focus:ring-[#A91D48]/40"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.07] bg-[#12151E] p-1">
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
                          className={`rounded-md px-3 py-1.5 font-heading text-xs font-semibold transition-colors ${
                            active
                              ? "bg-[#A91D48] text-white"
                              : "text-[#9CA3AF] hover:text-white"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Faixa unica e discreta de resumo numerico */}
                {isTabelaView && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#12151E] px-4 py-2.5 text-xs tabular-nums">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#9CA3AF]">
                      <span>
                        <strong className="font-semibold text-[#F3F4F6]">
                          {metricasEscopo.total}
                        </strong>{" "}
                        registro(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => setVisaoAtiva("confeccao")}
                        className="hover:underline"
                      >
                        <strong className="font-semibold text-[#34D399]">
                          {metricasEscopo.pagos}
                        </strong>{" "}
                        pago(s)
                      </button>
                      <span>
                        <strong className="font-semibold text-[#FBBF24]">
                          {metricasEscopo.pendentes}
                        </strong>{" "}
                        pendente(s)
                      </span>
                      <span>
                        <strong className="font-semibold text-[#D1D5DB]">
                          {metricasEscopo.jaPossui}
                        </strong>{" "}
                        já possui
                      </span>
                      {resumoConflitos.totalAtivos > 0 && (
                        <button
                          type="button"
                          onClick={() => setVisaoAtiva("conflitos")}
                          className="font-medium text-[#F472B6] hover:underline"
                        >
                          {resumoConflitos.totalAtivos} conflito(s) ativo(s)
                        </button>
                      )}
                    </div>
                    <span className="text-[#6B7280]">
                      Exibindo {registrosFiltrados.length} de {metricasEscopo.total}
                    </span>
                  </div>
                )}
              </div>

              {/* Tabela principal limpa e espacosa */}
              <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#12151E]">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.07] bg-[#0D1017]/60 text-xs font-medium text-[#9CA3AF]">
                        <th className="px-4 py-3">Nº</th>
                        <th className="px-4 py-3">Atleta</th>
                        <th className="px-4 py-3">Nome na camisa</th>
                        {visaoAtiva === "visao-geral" && (
                          <th className="px-4 py-3">Modalidades</th>
                        )}
                        <th className="px-3 py-3">Tam.</th>
                        <th className="px-3 py-3">Situação</th>
                        <th className="px-3 py-3">Pagamento</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] tabular-nums">
                      {registrosFiltrados.length === 0 ? (
                        <tr>
                          <td
                            colSpan={visaoAtiva === "visao-geral" ? 9 : 8}
                            className="px-4 py-10 text-center text-xs text-[#6B7280]"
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
                              className={`transition-colors hover:bg-white/[0.025] ${
                                emConflito ? "bg-[#A91D48]/[0.04]" : ""
                              }`}
                            >
                              {/* Numero com edicao inline */}
                              <td className="px-4 py-3">
                                {editandoEste ? (
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1">
                                      <input
                                        type="text"
                                        maxLength={2}
                                        value={editNumeroValor}
                                        onChange={(e) => {
                                          setEditNumeroValor(
                                            e.target.value.replace(/\D/g, ""),
                                          );
                                          setErroNumeroInline(null);
                                        }}
                                        className="w-12 rounded-md border border-[#A91D48] bg-[#0D1017] px-1.5 py-1 text-center font-heading text-xs font-bold text-white focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => salvarEdicaoNumero(reg)}
                                        className="rounded-md bg-[#A91D48] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#BE2252]"
                                      >
                                        Ok
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditNumeroId(null);
                                          setErroNumeroInline(null);
                                        }}
                                        className="rounded-md border border-white/[0.09] px-1.5 py-1 text-[11px] text-[#9CA3AF]"
                                      >
                                        x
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
                                    className="inline-flex min-w-[38px] items-center justify-center rounded-lg border border-white/[0.09] bg-[#0D1017] px-2 py-1 font-heading text-sm font-bold text-[#F3F4F6] transition-colors hover:border-[#A91D48]"
                                  >
                                    {reg.numero}
                                  </button>
                                )}
                              </td>

                              {/* Atleta */}
                              <td className="px-4 py-3">
                                <span className="block font-medium text-[#F3F4F6]">
                                  {reg.nomeCompleto}
                                </span>
                                {reg.telefone && (
                                  <span className="block text-[11px] text-[#6B7280]">
                                    {reg.telefone}
                                  </span>
                                )}
                              </td>

                              {/* Nome na camisa */}
                              <td className="px-4 py-3 font-heading text-xs font-bold tracking-wide text-[#E5E7EB]">
                                {reg.nomeCamisa}
                              </td>

                              {/* Modalidades (na Visao Geral) */}
                              {visaoAtiva === "visao-geral" && (
                                <td className="px-4 py-3">
                                  <div className="flex flex-wrap gap-1">
                                    {reg.modalidades.map((m) => (
                                      <span
                                        key={m}
                                        className="rounded-md border border-white/[0.07] bg-[#0D1017] px-2 py-0.5 text-[11px] text-[#D1D5DB]"
                                      >
                                        {getModalidadeNome(m)}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                              )}

                              {/* Tamanho */}
                              <td className="px-3 py-3 font-heading text-xs font-bold text-[#F3F4F6]">
                                {reg.tamanho}
                              </td>

                              {/* Situacao */}
                              <td className="px-3 py-3 text-[#9CA3AF]">
                                {reg.situacao === "JA_POSSUI"
                                  ? "Já possui"
                                  : "Vai comprar"}
                              </td>

                              {/* Pagamento */}
                              <td className="px-3 py-3">
                                {reg.pagamento === "PAGO" ? (
                                  <span className="inline-flex rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#34D399]">
                                    Pago
                                  </span>
                                ) : reg.pagamento === "PENDENTE" ? (
                                  <span className="inline-flex rounded-full border border-[#D97706]/40 bg-[#D97706]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#FBBF24]">
                                    Pendente
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded-full border border-white/[0.08] bg-[#0D1017] px-2.5 py-0.5 text-[11px] text-[#6B7280]">
                                    N/A
                                  </span>
                                )}
                              </td>

                              {/* Status Conflito */}
                              <td className="px-3 py-3">
                                {emConflito ? (
                                  <button
                                    type="button"
                                    onClick={() => setVisaoAtiva("conflitos")}
                                    className="inline-flex rounded-full border border-[#A91D48]/50 bg-[#A91D48]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F472B6] transition-colors hover:bg-[#A91D48]/25"
                                  >
                                    Em conflito
                                  </button>
                                ) : reg.resolucaoConflito === "DUAS_CAMISAS" ? (
                                  <span className="inline-flex rounded-full border border-[#D97706]/40 bg-[#D97706]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#FBBF24]">
                                    2 camisas
                                  </span>
                                ) : (
                                  <span className="text-xs text-[#6B7280]">Regular</span>
                                )}
                              </td>

                              {/* Acoes na linha */}
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {reg.pagamento === "PENDENTE" && (
                                    <button
                                      type="button"
                                      onClick={() => confirmarPagamento(reg)}
                                      className="rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 px-2.5 py-1 font-heading text-[11px] font-semibold text-[#34D399] transition-colors hover:bg-[#10B981] hover:text-[#0B0D13]"
                                    >
                                      Confirmar pago
                                    </button>
                                  )}
                                  {reg.pagamento === "PAGO" && (
                                    <button
                                      type="button"
                                      onClick={() => estornarPagamento(reg)}
                                      className="rounded-lg border border-white/[0.08] bg-[#0D1017] px-2.5 py-1 text-[11px] text-[#9CA3AF] transition-colors hover:border-[#D97706]/60 hover:text-[#FBBF24]"
                                    >
                                      Marcar pendente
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
                                        className="rounded-lg bg-[#A91D48] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#BE2252]"
                                      >
                                        Confirmar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="rounded-lg border border-white/[0.08] px-2 py-1 text-[11px] text-[#9CA3AF]"
                                      >
                                        Não
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(reg.id)}
                                      className="rounded-lg border border-white/[0.07] bg-[#0D1017] px-2.5 py-1 text-[11px] text-[#6B7280] transition-colors hover:border-[#A91D48]/60 hover:text-[#FDA4AF]"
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
            </>
          )}
        </main>
      </div>
    </div>
  );
}
