"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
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
  NovoRegistroInput,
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
  onDividirRegistro: (params: {
    registroOriginalId: string;
    patchOriginal: AtualizacaoRegistroInput;
    novoRegistro: NovoRegistroInput;
    patchesIrmaos?: { id: string; patch: AtualizacaoRegistroInput }[];
  }) => Promise<void>;
  onRemoverRegistro: (id: string) => Promise<void>;
}

type AdminViewId = "visao-geral" | "conflitos" | "confeccao" | string;

export function AdminDashboard({
  registros,
  onAtualizarRegistro,
  onAtualizarVarios,
  onDividirRegistro,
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
          <p className="mb-1.5 px-2.5 text-xs font-medium text-[#71717A]">Geral</p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => selecionarVisao("visao-geral")}
              className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left text-sm font-medium transition-all ${
                visaoAtiva === "visao-geral"
                  ? "obsidian-selected text-white"
                  : "border-transparent text-[#D4D4D8] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    visaoAtiva === "visao-geral"
                      ? "bg-[#BE1E56] shadow-[0_0_8px_rgba(190,30,86,0.9)]"
                      : "bg-transparent"
                  }`}
                />
                Visão Geral
              </span>
              <span className="tabular-nums text-xs text-[#A1A1AA]">
                {registros.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => selecionarVisao("conflitos")}
              className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left text-sm font-medium transition-all ${
                visaoAtiva === "conflitos"
                  ? "obsidian-selected text-white"
                  : "border-transparent text-[#D4D4D8] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    visaoAtiva === "conflitos"
                      ? "bg-[#BE1E56] shadow-[0_0_8px_rgba(190,30,86,0.9)]"
                      : "bg-transparent"
                  }`}
                />
                Conflitos
              </span>
              {resumoConflitos.totalAtivos > 0 ? (
                <span className="rounded-full bg-gradient-to-r from-[#A91D48] to-[#BE1E56] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white shadow-[0_0_12px_-2px_rgba(190,30,86,0.7)]">
                  {resumoConflitos.totalAtivos}
                </span>
              ) : (
                <span className="tabular-nums text-xs text-[#71717A]">0</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => selecionarVisao("confeccao")}
              className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left text-sm font-medium transition-all ${
                visaoAtiva === "confeccao"
                  ? "obsidian-selected text-white"
                  : "border-transparent text-[#D4D4D8] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    visaoAtiva === "confeccao"
                      ? "bg-[#BE1E56] shadow-[0_0_8px_rgba(190,30,86,0.9)]"
                      : "bg-transparent"
                  }`}
                />
                Grade de Confecção
              </span>
              <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/12 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#34D399]">
                {gradeGlobal.totalPecas}
              </span>
            </button>
          </div>
        </div>

        {/* Secao Modalidades */}
        <div className="border-t border-white/[0.06] pt-4">
          <p className="mb-1.5 px-2.5 text-xs font-medium text-[#71717A]">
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
                  className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left text-sm transition-all ${
                    active
                      ? "obsidian-selected font-medium text-white"
                      : "border-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#F4F4F6]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        active
                          ? "bg-[#BE1E56] shadow-[0_0_8px_rgba(190,30,86,0.9)]"
                          : "bg-transparent"
                      }`}
                    />
                    <span className="truncate">{mod.nome}</span>
                  </span>
                  <span className="ml-2 shrink-0 tabular-nums text-xs text-[#71717A]">
                    {contagemPorModalidade[mod.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rodape discreto da sidebar */}
      <div className="flex items-center gap-2 border-t border-white/[0.06] px-2.5 pt-3 text-xs text-[#A1A1AA]">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
        <span>Diretoria • Sessão ativa</span>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      <div className="flex items-start gap-6">
        {/* Sidebar fixa no desktop */}
        <aside className="obsidian-card sticky top-20 hidden w-64 shrink-0 rounded-xl p-3.5 lg:block">
          {sidebarNav}
        </aside>

        {/* Drawer colapsavel no mobile via Portal acima do Header */}
        {typeof document !== "undefined" &&
          sidebarAbertaMobile &&
          createPortal(
            <div
              className="fixed inset-0 z-[90] flex bg-black/75 backdrop-blur-sm lg:hidden"
              onClick={(e) => {
                if (e.target === e.currentTarget) setSidebarAbertaMobile(false);
              }}
            >
              <div className="h-full w-72 overflow-y-auto border-r border-white/[0.09] bg-[#0B0B10]/95 p-4 shadow-2xl backdrop-blur-xl">
                <div className="mb-4 flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <span className="font-heading text-sm font-bold text-white">
                    Navegação
                  </span>
                  <button
                    type="button"
                    onClick={() => setSidebarAbertaMobile(false)}
                    className="rounded-lg border border-white/[0.09] bg-[#060609]/90 px-2.5 py-1 text-xs text-[#A1A1AA] hover:text-white"
                  >
                    Fechar
                  </button>
                </div>
                {sidebarNav}
              </div>
            </div>,
            document.body,
          )}

        {/* Area Principal */}
        <main className="min-w-0 flex-1 space-y-4">
          {/* Topo compacto com eyebrow institucional + titulo gradiente + acao principal */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSidebarAbertaMobile(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#0B0B10]/85 px-3 py-2 text-xs font-medium text-[#E4E4E7] backdrop-blur-md lg:hidden"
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
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-px w-4 shrink-0 bg-gradient-to-r from-[#A91D48]/80 to-white/25"
                  />
                  <span className="font-heading text-[10px] font-semibold uppercase leading-none tracking-[0.2em] text-[#A1A1AA]">
                    AAAEFGA • Painel da Diretoria
                  </span>
                </div>
                <h1 className="obsidian-heading font-heading text-xl font-bold leading-tight tracking-tight sm:text-2xl">
                  {tituloVisao}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => exportarPlanilhaUniformes(registros)}
              className="obsidian-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 font-heading text-xs font-semibold text-white"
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
              registros={registros}
              resumo={resumoConflitos}
              onAtualizarRegistro={onAtualizarRegistro}
              onAtualizarVarios={onAtualizarVarios}
              onDividirRegistro={onDividirRegistro}
            />
          ) : visaoAtiva === "confeccao" ? (
            <ProductionGrid
              registros={registros}
              onAtualizarRegistro={onAtualizarRegistro}
            />
          ) : (
            <>
              {/* Barra de busca + filtros + faixa unica de resumo */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative min-w-[220px] max-w-md flex-1">
                    <input
                      type="search"
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      placeholder="Buscar por nome, camisa ou número..."
                      className="obsidian-input w-full rounded-lg px-3.5 py-2 text-xs text-[#F4F4F6] placeholder-[#52525B]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.09] bg-[#0B0B10]/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md">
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
                          className={`rounded-md px-3 py-1.5 font-heading text-xs font-semibold transition-all ${
                            active
                              ? "obsidian-btn-primary text-white"
                              : "text-[#A1A1AA] hover:text-white"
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
                  <div className="obsidian-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs tabular-nums">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#A1A1AA]">
                      <span>
                        <strong className="font-semibold text-white">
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
                        <strong className="font-semibold text-[#D4D4D8]">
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
                    <span className="text-[#71717A]">
                      Exibindo {registrosFiltrados.length} de {metricasEscopo.total}
                    </span>
                  </div>
                )}
              </div>

              {/* Tabela principal Obsidian (superficie densa para legibilidade maxima) */}
              <div className="obsidian-card-dense overflow-hidden rounded-xl">
                <div className="w-full overflow-x-auto">
                  <table className="w-full table-auto border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.06] bg-white/[0.02] text-xs font-medium text-[#A1A1AA]">
                        <th className="whitespace-nowrap py-3 pl-4 pr-3 text-left align-middle">
                          Nº
                        </th>
                        <th className="whitespace-nowrap px-3 py-3 text-left align-middle">
                          Atleta
                        </th>
                        <th className="whitespace-nowrap px-3 py-3 text-left align-middle">
                          Camisa
                        </th>
                        {visaoAtiva === "visao-geral" && (
                          <th className="whitespace-nowrap px-3 py-3 text-left align-middle">
                            Modalidades
                          </th>
                        )}
                        <th className="whitespace-nowrap px-3 py-3 text-left align-middle">
                          Tam.
                        </th>
                        <th className="whitespace-nowrap px-3 py-3 text-center align-middle">
                          Pagamento
                        </th>
                        <th className="whitespace-nowrap px-3 py-3 text-center align-middle">
                          Status
                        </th>
                        <th className="whitespace-nowrap py-3 pl-3 pr-4 text-right align-middle">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] tabular-nums">
                      {registrosFiltrados.length === 0 ? (
                        <tr>
                          <td
                            colSpan={visaoAtiva === "visao-geral" ? 8 : 7}
                            className="px-4 py-10 text-center align-middle text-xs text-[#71717A]"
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
                              <td className="py-3 pl-4 pr-3 text-left align-middle">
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
                                        className="w-11 rounded-md border border-[#C22354]/70 bg-[#07070A] px-1.5 py-1 text-center font-heading text-xs font-bold text-white focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => salvarEdicaoNumero(reg)}
                                        className="obsidian-btn-primary whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold text-white"
                                      >
                                        Ok
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditNumeroId(null);
                                          setErroNumeroInline(null);
                                        }}
                                        className="whitespace-nowrap rounded-md border border-white/[0.09] px-1.5 py-1 text-[11px] text-[#A1A1AA]"
                                      >
                                        x
                                      </button>
                                    </div>
                                    {erroNumeroInline && (
                                      <span className="block whitespace-nowrap text-[10px] text-[#FDA4AF]">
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
                                      className="inline-flex min-w-[36px] items-center justify-center whitespace-nowrap rounded-lg border border-white/[0.09] bg-[#060609]/90 px-2 py-1 font-heading text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors hover:border-[#C22354]/70"
                                    >
                                      {reg.numero}
                                    </button>
                                )}
                              </td>

                              {/* Atleta */}
                              <td className="max-w-[190px] px-3 py-3 text-left align-middle">
                                <span
                                  title={reg.nomeCompleto}
                                  className="block truncate font-medium text-[#F4F4F6]"
                                >
                                  {reg.nomeCompleto}
                                </span>
                                {reg.telefone && (
                                  <span className="block truncate text-[11px] text-[#71717A]">
                                    {reg.telefone}
                                  </span>
                                )}
                              </td>

                              {/* Nome na camisa */}
                              <td className="max-w-[115px] px-3 py-3 text-left align-middle">
                                <span
                                  title={reg.nomeCamisa}
                                  className="block truncate font-heading text-xs font-bold tracking-wide text-[#E4E4E7]"
                                >
                                  {reg.nomeCamisa}
                                </span>
                              </td>

                              {/* Modalidades (na Visao Geral) */}
                              {visaoAtiva === "visao-geral" && (
                                <td className="max-w-[180px] px-3 py-3 text-left align-middle">
                                  <div className="flex flex-wrap gap-1">
                                    {reg.modalidades.map((m) => (
                                      <span
                                        key={m}
                                        className="max-w-full truncate whitespace-nowrap rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[11px] text-[#D4D4D8]"
                                      >
                                        {getModalidadeNome(m)}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                              )}

                              {/* Tamanho */}
                              <td className="whitespace-nowrap px-3 py-3 text-left align-middle font-heading text-xs font-bold text-white">
                                {reg.tamanho}
                              </td>

                              {/* Pagamento (unificado com Situacao) */}
                              <td className="whitespace-nowrap px-3 py-3 text-center align-middle">
                                {reg.situacao === "JA_POSSUI" ? (
                                  <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-[#A1A1AA]">
                                    Já possui
                                  </span>
                                ) : reg.pagamento === "PAGO" ? (
                                  <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                                    Pago
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[#D97706]/35 bg-[#D97706]/12 px-2.5 py-0.5 text-xs font-medium text-[#FBBF24]">
                                    Pendente
                                  </span>
                                )}
                              </td>

                              {/* Status Conflito */}
                              <td className="whitespace-nowrap px-3 py-3 text-center align-middle">
                                {emConflito ? (
                                  <button
                                    type="button"
                                    onClick={() => setVisaoAtiva("conflitos")}
                                    className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[#C22354]/45 bg-[#A91D48]/15 px-2.5 py-0.5 text-xs font-medium text-[#F472B6] transition-colors hover:bg-[#A91D48]/25"
                                  >
                                    Em conflito
                                  </button>
                                ) : reg.resolucaoConflito === "DUAS_CAMISAS" ? (
                                  <button
                                    type="button"
                                    onClick={() => setVisaoAtiva("conflitos")}
                                    className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[#D97706]/35 bg-[#D97706]/12 px-2.5 py-0.5 text-xs font-medium text-[#FBBF24] transition-colors hover:bg-[#D97706]/25"
                                  >
                                    2 camisas
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                                    Regular
                                  </span>
                                )}
                              </td>

                              {/* Acoes na linha */}
                              <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right align-middle">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {reg.situacao === "VAI_COMPRAR" &&
                                    reg.pagamento === "PENDENTE" && (
                                      <button
                                        type="button"
                                        onClick={() => confirmarPagamento(reg)}
                                        className="w-[82px] whitespace-nowrap rounded-lg border border-[#10B981]/45 bg-[#10B981]/12 px-2 py-1 text-center font-heading text-xs font-semibold text-[#34D399] transition-colors hover:bg-[#10B981] hover:text-[#050507]"
                                      >
                                        Confirmar
                                      </button>
                                    )}
                                  {reg.situacao === "VAI_COMPRAR" &&
                                    reg.pagamento === "PAGO" && (
                                        <button
                                          type="button"
                                          onClick={() => estornarPagamento(reg)}
                                          className="w-[82px] whitespace-nowrap rounded-lg border border-white/[0.09] bg-[#060609]/90 px-2 py-1 text-center text-xs text-[#A1A1AA] transition-colors hover:border-[#D97706]/60 hover:text-[#FBBF24]"
                                        >
                                          Desfazer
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
                                        className="obsidian-btn-primary whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold text-white"
                                      >
                                        Sim
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="whitespace-nowrap rounded-lg border border-white/[0.09] bg-[#060609]/90 px-2 py-1 text-xs text-[#A1A1AA]"
                                      >
                                        Não
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      title="Excluir registro"
                                      aria-label={`Excluir registro de ${reg.nomeCompleto}`}
                                      onClick={() => setConfirmDeleteId(reg.id)}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-[#060609]/90 text-[#71717A] transition-colors hover:border-[#C22354]/60 hover:bg-[#A91D48]/10 hover:text-[#FDA4AF]"
                                    >
                                      <svg
                                        className="h-3.5 w-3.5"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                      >
                                        <path d="M3 6h18" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                                        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                        <line x1="10" y1="11" x2="10" y2="17" />
                                        <line x1="14" y1="11" x2="14" y2="17" />
                                      </svg>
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
