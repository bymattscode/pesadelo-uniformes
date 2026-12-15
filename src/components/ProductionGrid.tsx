"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MODALIDADES } from "@/config/modalidades";
import { calcularGradeConfeccao, normalizeName } from "@/lib/conflicts";
import {
  TAMANHOS_UNIFORME,
  type AtualizacaoRegistroInput,
  type RegistroUniforme,
} from "@/types/uniforme";

interface ProductionGridProps {
  registros: RegistroUniforme[];
  onAtualizarRegistro: (
    id: string,
    patch: AtualizacaoRegistroInput,
  ) => Promise<void>;
}

type FiltroEntrega = "TODOS" | "PENDENTES" | "ENTREGUES";
type FiltroPagamentoPedido = "TODOS" | "PENDENTES" | "PAGOS";

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

function formatDateTimePtBr(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function extractGoogleDriveFileId(url: string): string | null {
  const fileMatch = url.match(
    /^https?:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i,
  );
  if (fileMatch?.[1]) return fileMatch[1];

  try {
    const parsed = new URL(url);
    if (parsed.hostname.toLowerCase() === "drive.google.com") {
      const idParam = parsed.searchParams.get("id");
      if (idParam && /^[A-Za-z0-9_-]+$/.test(idParam)) {
        return idParam;
      }
    }
  } catch {
    // Nao e URL valida
  }
  return null;
}

function isPdfDataUrl(url: string, nome?: string): boolean {
  return (
    url.startsWith("data:application/pdf") ||
    (nome ? nome.toLowerCase().endsWith(".pdf") : false)
  );
}

function isImageDataUrl(url: string): boolean {
  return (
    url.startsWith("data:image/") ||
    /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url)
  );
}

export function ProductionGrid({
  registros,
  onAtualizarRegistro,
}: ProductionGridProps) {
  const gradeGeral = useMemo(() => calcularGradeConfeccao(registros), [registros]);

  const [filtroEntrega, setFiltroEntrega] = useState<FiltroEntrega>("TODOS");
  const [filtroPagamento, setFiltroPagamento] =
    useState<FiltroPagamentoPedido>("TODOS");
  const [busca, setBusca] = useState("");
  const [erroUpload, setErroUpload] = useState<string | null>(null);
  const [uploadAlvoId, setUploadAlvoId] = useState<string | null>(null);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [modalComprovanteId, setModalComprovanteId] = useState<string | null>(
    null,
  );
  const [sugestaoConfirmarPago, setSugestaoConfirmarPago] = useState<{
    id: string;
    nomeCompleto: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pedidosCompra = useMemo(
    () =>
      registros
        .filter((r) => r.situacao === "VAI_COMPRAR")
        .sort((a, b) => a.numero.localeCompare(b.numero)),
    [registros],
  );

  const contadoresEntrega = useMemo(() => {
    let entregues = 0;
    let pendentes = 0;
    for (const r of pedidosCompra) {
      if (r.entregue) entregues += 1;
      else pendentes += 1;
    }
    return {
      todos: pedidosCompra.length,
      pendentes,
      entregues,
    };
  }, [pedidosCompra]);

  const pedidosFiltrados = useMemo(() => {
    const termo = normalizeName(busca.replace(/^#/, ""));
    return pedidosCompra.filter((r) => {
      if (filtroEntrega === "PENDENTES" && r.entregue) return false;
      if (filtroEntrega === "ENTREGUES" && !r.entregue) return false;
      if (filtroPagamento === "PENDENTES" && r.pagamento !== "PENDENTE") {
        return false;
      }
      if (filtroPagamento === "PAGOS" && r.pagamento !== "PAGO") return false;
      if (!termo) return true;
      return (
        normalizeName(r.nomeCompleto).includes(termo) ||
        normalizeName(r.nomeCamisa).includes(termo) ||
        r.numero.includes(termo) ||
        (r.telefone ?? "").includes(termo)
      );
    });
  }, [pedidosCompra, filtroEntrega, filtroPagamento, busca]);

  const registroModal = useMemo(
    () =>
      modalComprovanteId
        ? registros.find((r) => r.id === modalComprovanteId) ?? null
        : null,
    [modalComprovanteId, registros],
  );

  useEffect(() => {
    if (!modalComprovanteId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setModalComprovanteId(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalComprovanteId]);

  function abrirSeletorComprovante(id: string) {
    setErroUpload(null);
    setUploadAlvoId(id);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  function handleArquivoSelecionado(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const alvoId = uploadAlvoId;
    if (!file || !alvoId) return;

    setErroUpload(null);

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setErroUpload(
        "Formato não suportado. Envie uma imagem (PNG, JPG, WebP, GIF) ou PDF.",
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErroUpload(
        "O arquivo excede o limite de 2 MB. Reduza o tamanho ou envie um print mais leve.",
      );
      return;
    }

    const alvoReg = registros.find((r) => r.id === alvoId);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        setErroUpload("Não foi possível ler o arquivo selecionado.");
        return;
      }

      setSalvandoId(alvoId);
      try {
        await onAtualizarRegistro(alvoId, {
          comprovanteUrl: dataUrl,
          comprovanteNome: file.name,
          comprovanteEnviadoEm: new Date().toISOString(),
        });
        if (alvoReg && alvoReg.pagamento === "PENDENTE") {
          setSugestaoConfirmarPago({
            id: alvoReg.id,
            nomeCompleto: alvoReg.nomeCompleto,
          });
        }
      } catch (err) {
        setErroUpload(
          err instanceof Error && err.message
            ? err.message
            : "Não foi possível salvar o comprovante.",
        );
      } finally {
        setSalvandoId(null);
        setUploadAlvoId(null);
      }
    };
    reader.onerror = () => {
      setErroUpload("Erro ao ler o arquivo. Tente novamente.");
      setUploadAlvoId(null);
    };
    reader.readAsDataURL(file);
  }

  async function removerComprovante(id: string) {
    setSalvandoId(id);
    try {
      await onAtualizarRegistro(id, {
        comprovanteUrl: null,
        comprovanteNome: null,
        comprovanteEnviadoEm: null,
      });
      setModalComprovanteId(null);
    } finally {
      setSalvandoId(null);
    }
  }

  async function alternarEntrega(reg: RegistroUniforme) {
    setSalvandoId(reg.id);
    try {
      await onAtualizarRegistro(reg.id, { entregue: !reg.entregue });
    } finally {
      setSalvandoId(null);
    }
  }

  async function confirmarPagoRapido(id: string) {
    setSalvandoId(id);
    try {
      await onAtualizarRegistro(id, { pagamento: "PAGO" });
      setSugestaoConfirmarPago((prev) => (prev?.id === id ? null : prev));
    } finally {
      setSalvandoId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Input de arquivo oculto compartilhado para anexar/substituir comprovante */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf"
        onChange={handleArquivoSelecionado}
        className="hidden"
      />

      {/* 1. Resumo geral por tamanho (somente pedidos pagos) */}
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
                className="rounded-lg border border-white/[0.08] bg-[#060609]/85 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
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

      {/* 2. Detalhamento por modalidade */}
      <section className="obsidian-card-dense overflow-hidden rounded-xl">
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

      {/* 3. Controle de Comprovantes e Entregas (somente situacao === "VAI_COMPRAR") */}
      <section className="obsidian-card-dense overflow-hidden rounded-xl">
        <div className="border-b border-white/[0.06] px-5 py-4">
          <h2 className="font-heading text-base font-bold text-white">
            Controle de Comprovantes e Entregas
          </h2>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Anexe comprovantes de pagamento (imagem ou PDF até 2 MB) e acompanhe a entrega dos uniformes comprados.
          </p>
        </div>

        {/* Barra de filtros */}
        <div className="space-y-3 border-b border-white/[0.06] bg-white/[0.015] px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Filtro de Entrega */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#71717A]">Entrega:</span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.09] bg-[#060609]/85 p-1">
                {(
                  [
                    { id: "TODOS", label: `Todos (${contadoresEntrega.todos})` },
                    {
                      id: "PENDENTES",
                      label: `Pendentes (${contadoresEntrega.pendentes})`,
                    },
                    {
                      id: "ENTREGUES",
                      label: `Entregues (${contadoresEntrega.entregues})`,
                    },
                  ] as const
                ).map((item) => {
                  const active = filtroEntrega === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFiltroEntrega(item.id)}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 font-heading text-xs font-semibold tabular-nums transition-all ${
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

            {/* Filtro de Pagamento */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#71717A]">Pagamento:</span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.09] bg-[#060609]/85 p-1">
                {(
                  [
                    { id: "TODOS", label: "Todos" },
                    { id: "PENDENTES", label: "Pendentes" },
                    { id: "PAGOS", label: "Pagos" },
                  ] as const
                ).map((item) => {
                  const active = filtroPagamento === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFiltroPagamento(item.id)}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 font-heading text-xs font-semibold transition-all ${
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
          </div>

          {/* Busca */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, nome na camisa ou número..."
              className="obsidian-input w-full max-w-md rounded-lg px-3.5 py-2 text-xs text-[#F4F4F6] placeholder-[#52525B]"
            />
            <span className="tabular-nums text-xs text-[#71717A]">
              Exibindo {pedidosFiltrados.length} de {pedidosCompra.length} pedido(s)
            </span>
          </div>

          {/* Sugestao rapida para confirmar pagamento logo apos anexar comprovante */}
          {sugestaoConfirmarPago && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
              <span className="text-[#D4D4D8]">
                Comprovante anexado para{" "}
                <strong className="text-white">
                  {sugestaoConfirmarPago.nomeCompleto}
                </strong>
                . Deseja já marcar o pagamento como Pago?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={salvandoId === sugestaoConfirmarPago.id}
                  onClick={() => confirmarPagoRapido(sugestaoConfirmarPago.id)}
                  className="whitespace-nowrap rounded-lg border border-emerald-500/45 bg-emerald-500/20 px-3 py-1 font-heading text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-[#050507]"
                >
                  Confirmar como Pago
                </button>
                <button
                  type="button"
                  onClick={() => setSugestaoConfirmarPago(null)}
                  className="whitespace-nowrap rounded-lg border border-white/[0.08] bg-[#07070A] px-2.5 py-1 text-xs text-[#A1A1AA] hover:text-white"
                >
                  Manter pendente
                </button>
              </div>
            </div>
          )}

          {erroUpload && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-lg border border-[#C22354]/50 bg-[#A91D48]/15 px-3.5 py-2 text-xs font-medium text-[#FDA4AF]"
            >
              <span>{erroUpload}</span>
              <button
                type="button"
                onClick={() => setErroUpload(null)}
                className="text-[#FDA4AF] hover:text-white"
              >
                Fechar
              </button>
            </div>
          )}
        </div>

        {/* Tabela alinhada de Comprovantes e Entregas */}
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
                  Camisa / Tam.
                </th>
                <th className="whitespace-nowrap px-3 py-3 text-center align-middle">
                  Pagamento
                </th>
                <th className="whitespace-nowrap px-3 py-3 text-center align-middle">
                  Comprovante
                </th>
                <th className="whitespace-nowrap py-3 pl-3 pr-4 text-right align-middle">
                  Entrega
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] tabular-nums">
              {pedidosFiltrados.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center align-middle text-xs text-[#71717A]"
                  >
                    Nenhum pedido encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                pedidosFiltrados.map((reg) => {
                  const temComprovante = Boolean(reg.comprovanteUrl);
                  const ocupado = salvandoId === reg.id;

                  return (
                    <tr
                      key={reg.id}
                      className="transition-colors hover:bg-white/[0.025]"
                    >
                      {/* Numero */}
                      <td className="py-3 pl-4 pr-3 text-left align-middle">
                        <span className="inline-flex min-w-[36px] items-center justify-center rounded-lg border border-white/[0.09] bg-[#060609]/90 px-2 py-1 font-heading text-sm font-bold text-white">
                          {reg.numero}
                        </span>
                      </td>

                      {/* Atleta + WhatsApp */}
                      <td className="max-w-[210px] px-3 py-3 text-left align-middle">
                        <span
                          title={reg.nomeCompleto}
                          className="block truncate font-medium text-[#F4F4F6]"
                        >
                          {reg.nomeCompleto}
                        </span>
                        <span className="block truncate text-[11px] text-[#71717A]">
                          {reg.telefone || "Sem WhatsApp"}
                        </span>
                      </td>

                      {/* Camisa / Tam. */}
                      <td className="px-3 py-3 text-left align-middle">
                        <div className="flex items-center gap-2">
                          <span className="max-w-[120px] truncate font-heading text-xs font-bold tracking-wide text-[#E4E4E7]">
                            {reg.nomeCamisa}
                          </span>
                          <span className="whitespace-nowrap rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-heading text-[11px] font-bold text-white">
                            {reg.tamanho}
                          </span>
                        </div>
                      </td>

                      {/* Pagamento */}
                      <td className="whitespace-nowrap px-3 py-3 text-center align-middle">
                        {reg.pagamento === "PAGO" ? (
                          <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                            Pago
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[#D97706]/35 bg-[#D97706]/12 px-2.5 py-0.5 text-xs font-medium text-[#FBBF24]">
                            Pendente
                          </span>
                        )}
                      </td>

                      {/* Comprovante */}
                      <td className="whitespace-nowrap px-3 py-3 text-center align-middle">
                        {temComprovante ? (
                          <button
                            type="button"
                            onClick={() => setModalComprovanteId(reg.id)}
                            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.12] bg-white/[0.05] px-2.5 py-1 font-heading text-xs font-semibold text-white transition-colors hover:border-[#C22354]/60 hover:bg-white/[0.09]"
                          >
                            <svg
                              className="h-3.5 w-3.5 text-emerald-400"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                            <span>Ver comprovante</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => abrirSeletorComprovante(reg.id)}
                            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.09] bg-[#060609]/90 px-2.5 py-1 font-heading text-xs font-semibold text-[#D4D4D8] transition-colors hover:border-[#C22354]/60 hover:text-white disabled:opacity-50"
                          >
                            <svg
                              className="h-3.5 w-3.5 text-[#A1A1AA]"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                            </svg>
                            <span>{ocupado ? "Salvando..." : "Anexar"}</span>
                          </button>
                        )}
                      </td>

                      {/* Entrega (1 clique) */}
                      <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right align-middle">
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => alternarEntrega(reg)}
                          title={
                            reg.entregue
                              ? "Clique para voltar para Pendente"
                              : "Clique para marcar como Entregue"
                          }
                          className={`inline-flex min-w-[94px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                            reg.entregue
                              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-400 hover:bg-emerald-500/20"
                              : "border-[#D97706]/35 bg-[#D97706]/12 text-[#FBBF24] hover:bg-[#D97706]/20"
                          }`}
                        >
                          {reg.entregue && (
                            <svg
                              className="h-3 w-3"
                              viewBox="0 0 20 20"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M4 10.5l4 4 8-8.5" />
                            </svg>
                          )}
                          <span>{reg.entregue ? "Entregue" : "Pendente"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal de visualizacao / gerenciamento de comprovante via Portal */}
      {typeof document !== "undefined" &&
        registroModal &&
        registroModal.comprovanteUrl &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030305]/85 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalComprovanteId(null);
            }}
          >
            <div className="obsidian-card-dense relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_24px_60px_-12px_rgba(0,0,0,0.88)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A91D48]/60 to-transparent"
              />
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
                <div className="min-w-0">
                  <h3
                    id="receipt-modal-title"
                    className="font-heading text-base font-bold text-white"
                  >
                    Comprovante de pagamento
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-[#A1A1AA]">
                    {registroModal.nomeCompleto} • Camisa #{registroModal.numero} (
                    {registroModal.nomeCamisa})
                    {registroModal.comprovanteNome
                      ? ` • ${registroModal.comprovanteNome}`
                      : ""}
                    {registroModal.comprovanteEnviadoEm
                      ? ` • ${formatDateTimePtBr(registroModal.comprovanteEnviadoEm)}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalComprovanteId(null)}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-white/[0.08] bg-[#07070A] px-2.5 py-1 text-xs text-[#A1A1AA] hover:text-white"
                >
                  Fechar
                </button>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center overflow-auto bg-[#060609] p-5">
                {(() => {
                  const driveFileId = extractGoogleDriveFileId(
                    registroModal.comprovanteUrl,
                  );
                  if (driveFileId) {
                    return (
                      <div className="flex w-full flex-col items-center gap-3">
                        <iframe
                          src={`https://drive.google.com/file/d/${driveFileId}/preview`}
                          title={`Comprovante no Google Drive de ${registroModal.nomeCompleto}`}
                          allow="autoplay"
                          className="h-[60vh] w-full rounded-lg border border-white/[0.08] bg-[#0B0D13]"
                        />
                        <div className="flex w-full justify-end">
                          <a
                            href={registroModal.comprovanteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#09090D] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-[#C22354]/60 hover:text-white"
                          >
                            <span>Abrir no Google Drive</span>
                            <svg
                              className="h-3.5 w-3.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                              <polyline points="15 3 21 3 21 9" />
                              <line x1="10" y1="14" x2="21" y2="3" />
                            </svg>
                          </a>
                        </div>
                      </div>
                    );
                  }

                  if (
                    isPdfDataUrl(
                      registroModal.comprovanteUrl,
                      registroModal.comprovanteNome,
                    )
                  ) {
                    return (
                      <div className="flex w-full flex-col items-center gap-3">
                        <iframe
                          src={registroModal.comprovanteUrl}
                          title={`Comprovante PDF de ${registroModal.nomeCompleto}`}
                          className="h-[60vh] w-full rounded-lg border border-white/[0.08] bg-white"
                        />
                        <div className="flex w-full justify-end">
                          <a
                            href={registroModal.comprovanteUrl}
                            download={
                              registroModal.comprovanteNome || "comprovante.pdf"
                            }
                            className="rounded-lg border border-white/[0.1] bg-[#09090D] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:border-[#C22354]/60 hover:text-white"
                          >
                            Baixar PDF
                          </a>
                        </div>
                      </div>
                    );
                  }

                  if (isImageDataUrl(registroModal.comprovanteUrl)) {
                    return (
                      <div className="flex flex-col items-center justify-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={registroModal.comprovanteUrl}
                          alt={`Comprovante de pagamento de ${registroModal.nomeCompleto}`}
                          className="max-h-[60vh] w-auto rounded-lg border border-white/[0.08] object-contain"
                        />
                        <a
                          href={registroModal.comprovanteUrl}
                          download={registroModal.comprovanteNome || "comprovante"}
                          className="text-xs text-[#A1A1AA] hover:text-white hover:underline"
                        >
                          Baixar imagem original
                        </a>
                      </div>
                    );
                  }

                  return (
                    <div className="w-full rounded-lg border border-white/[0.08] bg-[#09090D] p-5 text-center text-xs">
                      <p className="text-[#D4D4D8]">
                        Comprovante vinculado como link externo:
                      </p>
                      <a
                        href={registroModal.comprovanteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block break-all text-[#F472B6] hover:underline"
                      >
                        {registroModal.comprovanteUrl}
                      </a>
                    </div>
                  );
                })()}
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => abrirSeletorComprovante(registroModal.id)}
                    className="whitespace-nowrap rounded-lg border border-white/[0.09] bg-[#07070A] px-3 py-1.5 font-heading text-xs font-semibold text-[#E4E4E7] transition-colors hover:border-[#C22354]/60 hover:text-white"
                  >
                    Substituir
                  </button>
                  <button
                    type="button"
                    disabled={salvandoId === registroModal.id}
                    onClick={() => removerComprovante(registroModal.id)}
                    className="whitespace-nowrap rounded-lg border border-[#C22354]/40 bg-[#A91D48]/12 px-3 py-1.5 font-heading text-xs font-semibold text-[#FDA4AF] transition-colors hover:bg-[#A91D48]/25 disabled:opacity-50"
                  >
                    Remover
                  </button>
                </div>

                {registroModal.pagamento === "PENDENTE" && (
                  <button
                    type="button"
                    disabled={salvandoId === registroModal.id}
                    onClick={() => confirmarPagoRapido(registroModal.id)}
                    className="whitespace-nowrap rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-1.5 font-heading text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-[#050507] disabled:opacity-50"
                  >
                    Confirmar como Pago
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
