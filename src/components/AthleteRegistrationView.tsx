"use client";

import { useMemo, useState } from "react";
import { getModalidadeNome, MODALIDADES } from "@/config/modalidades";
import { JerseyPreview } from "@/components/JerseyPreview";
import { TacticalNumberGrid } from "@/components/TacticalNumberGrid";
import { avaliarNumeroNaGrade } from "@/lib/conflicts";
import {
  TAMANHOS_UNIFORME,
  type NovoRegistroInput,
  type RegistroUniforme,
  type ResolucaoConflito,
  type SituacaoUniforme,
  type TamanhoUniforme,
} from "@/types/uniforme";

interface AthleteRegistrationViewProps {
  registros: RegistroUniforme[];
  onRegistrar: (input: NovoRegistroInput) => Promise<RegistroUniforme>;
}

export function AthleteRegistrationView({
  registros,
  onRegistrar,
}: AthleteRegistrationViewProps) {
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [nomeCamisa, setNomeCamisa] = useState("");
  const [telefone, setTelefone] = useState("");
  const [modalidades, setModalidades] = useState<string[]>([MODALIDADES[0].id]);
  const [tamanho, setTamanho] = useState<TamanhoUniforme>("M");
  const [situacao, setSituacao] = useState<SituacaoUniforme>("VAI_COMPRAR");
  const [numero, setNumero] = useState("");
  const [confirmarDuasCamisas, setConfirmarDuasCamisas] = useState(false);
  const [confirmarConflitoExistente, setConfirmarConflitoExistente] = useState(false);

  const [erroForm, setErroForm] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [ultimoRecibo, setUltimoRecibo] = useState<RegistroUniforme | null>(null);

  const avaliacaoAtual = useMemo(() => {
    if (!numero || modalidades.length === 0) return null;
    return avaliarNumeroNaGrade(numero, modalidades, registros);
  }, [numero, modalidades, registros]);

  function toggleModalidade(modId: string) {
    setErroForm(null);
    setConfirmarDuasCamisas(false);
    setConfirmarConflitoExistente(false);
    const next = modalidades.includes(modId)
      ? modalidades.filter((id) => id !== modId)
      : [...modalidades, modId];
    setModalidades(next);

    if (next.length === 0) {
      setNumero("");
    } else if (numero && situacao === "VAI_COMPRAR") {
      const av = avaliarNumeroNaGrade(numero, next, registros);
      if (av.estado === "OCUPADO") {
        setNumero("");
      }
    }
  }

  function handleChangeSituacao(novaSituacao: SituacaoUniforme) {
    setSituacao(novaSituacao);
    setConfirmarConflitoExistente(false);
    setErroForm(null);
    if (novaSituacao === "VAI_COMPRAR" && numero && modalidades.length > 0) {
      const av = avaliarNumeroNaGrade(numero, modalidades, registros);
      if (av.estado === "OCUPADO") {
        setNumero("");
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErroForm(null);

    if (nomeCompleto.trim().length < 3) {
      setErroForm("Informe seu nome completo (mínimo 3 caracteres).");
      return;
    }
    if (nomeCamisa.trim().length < 1) {
      setErroForm("Informe o nome que será estampado nas costas da camisa.");
      return;
    }
    if (modalidades.length === 0) {
      setErroForm("Selecione pelo menos uma modalidade.");
      return;
    }
    if (!numero) {
      setErroForm("Escolha um número disponível no quadro abaixo (00 a 99).");
      return;
    }

    const av = avaliarNumeroNaGrade(numero, modalidades, registros);

    if (av.estado === "OCUPADO" && situacao === "VAI_COMPRAR") {
      setErroForm(
        `O número #${numero} já está ocupado nas modalidades selecionadas. Escolha outro número.`,
      );
      return;
    }

    if (av.estado === "OCUPADO" && situacao === "JA_POSSUI" && !confirmarConflitoExistente) {
      setErroForm(
        "Confirme no aviso abaixo que você já possui a camisa física com este número para envio à análise da Diretoria.",
      );
      return;
    }

    if (av.estado === "CONFLITO_MULTI" && !confirmarDuasCamisas) {
      setErroForm(
        "Conflito multi-modalidade detectado: escolha outro número livre em todas as modalidades ou confirme a compra de 2 camisas separadas.",
      );
      return;
    }

    let resolucaoConflito: ResolucaoConflito = "NENHUM";
    if (av.estado === "CONFLITO_MULTI" && confirmarDuasCamisas) {
      resolucaoConflito = "DUAS_CAMISAS";
    } else if (av.estado === "OCUPADO" && situacao === "JA_POSSUI") {
      resolucaoConflito = "TROCA_PENDENTE";
    }

    const input: NovoRegistroInput = {
      nomeCompleto: nomeCompleto.trim(),
      nomeCamisa: nomeCamisa.trim().toUpperCase().slice(0, 18),
      telefone: telefone.trim() || undefined,
      modalidades,
      numero,
      tamanho,
      situacao,
      pagamento: situacao === "JA_POSSUI" ? "NAO_SE_APLICA" : "PENDENTE",
      resolucaoConflito,
    };

    setSalvando(true);
    try {
      const criado = await onRegistrar(input);
      setUltimoRecibo(criado);
      setNomeCompleto("");
      setNomeCamisa("");
      setTelefone("");
      setNumero("");
      setConfirmarDuasCamisas(false);
      setConfirmarConflitoExistente(false);
    } catch (err) {
      setErroForm(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar o registro. Tente novamente.",
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-7 sm:px-6">
      {/* Cabecalho de pagina limpo e natural */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#F3F4F6] sm:text-3xl">
            Registro de Uniforme
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Escolha suas modalidades e reserve seu número oficial. Conflitos entre equipes são avisados na hora.
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-white/[0.07] bg-[#12151E] px-4 py-2.5 text-xs tabular-nums">
          <span className="text-[#9CA3AF]">
            <strong className="font-heading text-sm font-bold text-[#F3F4F6]">
              {registros.length}
            </strong>{" "}
            atletas registrados
          </span>
          <span className="h-3.5 w-px bg-white/[0.08]" />
          <span className="text-[#9CA3AF]">
            <strong className="font-heading text-sm font-bold text-[#F3F4F6]">
              {MODALIDADES.length}
            </strong>{" "}
            modalidades
          </span>
        </div>
      </div>

      {/* Comprovante de registro recem-enviado */}
      {ultimoRecibo && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3.5 text-sm">
          <div>
            <p className="font-heading text-sm font-bold text-[#34D399]">
              Reserva registrada com sucesso ({ultimoRecibo.id})
            </p>
            <p className="mt-0.5 text-xs text-[#D1D5DB]">
              {ultimoRecibo.nomeCompleto} • Camisa{" "}
              <strong className="font-heading text-white">#{ultimoRecibo.numero}</strong> (
              {ultimoRecibo.nomeCamisa}) • Tamanho {ultimoRecibo.tamanho} •{" "}
              {ultimoRecibo.modalidades.map(getModalidadeNome).join(", ")}.
              {ultimoRecibo.pagamento === "PENDENTE" &&
                " Pagamento marcado como pendente até confirmação da Diretoria."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUltimoRecibo(null)}
            className="rounded-lg border border-[#10B981]/40 px-3 py-1.5 text-xs font-medium text-[#34D399] transition-colors hover:bg-[#10B981]/20"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Duas colunas no desktop */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Card 1: Dados do atleta e modalidades */}
          <section className="rounded-xl border border-white/[0.07] bg-[#12151E]">
            <div className="border-b border-white/[0.07] px-5 py-4">
              <h2 className="font-heading text-base font-bold text-[#F3F4F6]">
                Dados do atleta
              </h2>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">
                Preencha sua identificação, as modalidades em que joga e os detalhes do uniforme.
              </p>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="nome-completo"
                    className="block text-xs font-medium text-[#D1D5DB]"
                  >
                    Nome completo *
                  </label>
                  <input
                    id="nome-completo"
                    type="text"
                    required
                    value={nomeCompleto}
                    onChange={(e) => setNomeCompleto(e.target.value)}
                    placeholder="Ex: João Pedro Silva"
                    className="mt-1.5 w-full rounded-lg border border-white/[0.09] bg-[#0D1017] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder-[#6B7280] transition-colors focus:border-[#A91D48] focus:outline-none focus:ring-1 focus:ring-[#A91D48]/40"
                  />
                </div>

                <div className="sm:col-span-4">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="nome-camisa"
                      className="block text-xs font-medium text-[#D1D5DB]"
                    >
                      Nome na camisa *
                    </label>
                    <span className="tabular-nums text-[11px] text-[#6B7280]">
                      {nomeCamisa.length}/18
                    </span>
                  </div>
                  <input
                    id="nome-camisa"
                    type="text"
                    required
                    maxLength={18}
                    value={nomeCamisa}
                    onChange={(e) => setNomeCamisa(e.target.value.toUpperCase())}
                    placeholder="Ex: SILVA"
                    className="mt-1.5 w-full rounded-lg border border-white/[0.09] bg-[#0D1017] px-3.5 py-2.5 font-heading text-sm font-bold tracking-wide text-[#F3F4F6] placeholder-[#6B7280] transition-colors focus:border-[#A91D48] focus:outline-none focus:ring-1 focus:ring-[#A91D48]/40"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="telefone"
                    className="block text-xs font-medium text-[#D1D5DB]"
                  >
                    WhatsApp (opcional)
                  </label>
                  <input
                    id="telefone"
                    type="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(61) 99999-9999"
                    className="mt-1.5 w-full rounded-lg border border-white/[0.09] bg-[#0D1017] px-3.5 py-2.5 text-sm tabular-nums text-[#F3F4F6] placeholder-[#6B7280] transition-colors focus:border-[#A91D48] focus:outline-none focus:ring-1 focus:ring-[#A91D48]/40"
                  />
                </div>
              </div>

              {/* Selecao de modalidades */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#D1D5DB]">
                    Modalidades * (selecione 1 ou mais)
                  </span>
                  <span className="tabular-nums text-xs text-[#9CA3AF]">
                    {modalidades.length} selecionada(s)
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {MODALIDADES.map((mod) => {
                    const active = modalidades.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => toggleModalidade(mod.id)}
                        aria-pressed={active}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-all ${
                          active
                            ? "border-[#A91D48] bg-[#A91D48]/15 text-white"
                            : "border-white/[0.08] bg-[#0D1017] text-[#9CA3AF] hover:border-white/[0.16] hover:text-[#E5E7EB]"
                        }`}
                      >
                        <span className="leading-snug">{mod.nome}</span>
                        <span
                          className={`ml-2 h-2 w-2 shrink-0 rounded-full ${
                            active ? "bg-[#A91D48]" : "bg-white/[0.1]"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tamanho + Situacao */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-medium text-[#D1D5DB]">
                    Tamanho da camisa *
                  </span>
                  <div className="mt-2 grid grid-cols-6 gap-1.5">
                    {TAMANHOS_UNIFORME.map((tam) => {
                      const active = tamanho === tam;
                      return (
                        <button
                          key={tam}
                          type="button"
                          onClick={() => setTamanho(tam)}
                          aria-pressed={active}
                          className={`rounded-lg border py-2 font-heading text-xs font-bold transition-all ${
                            active
                              ? "border-[#BE2252] bg-[#A91D48] text-white"
                              : "border-white/[0.08] bg-[#0D1017] text-[#9CA3AF] hover:border-white/[0.16] hover:text-white"
                          }`}
                        >
                          {tam}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#D1D5DB]">
                    Situação do uniforme *
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleChangeSituacao("VAI_COMPRAR")}
                      aria-pressed={situacao === "VAI_COMPRAR"}
                      className={`rounded-lg border px-3 py-2 text-left transition-all ${
                        situacao === "VAI_COMPRAR"
                          ? "border-[#A91D48] bg-[#A91D48]/15 text-white"
                          : "border-white/[0.08] bg-[#0D1017] text-[#9CA3AF] hover:border-white/[0.16]"
                      }`}
                    >
                      <span className="block font-heading text-xs font-semibold">
                        Vou comprar
                      </span>
                      <span className="block text-[11px] text-[#9CA3AF]">
                        Entra na lista de pagamento
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleChangeSituacao("JA_POSSUI")}
                      aria-pressed={situacao === "JA_POSSUI"}
                      className={`rounded-lg border px-3 py-2 text-left transition-all ${
                        situacao === "JA_POSSUI"
                          ? "border-[#A91D48] bg-[#A91D48]/15 text-white"
                          : "border-white/[0.08] bg-[#0D1017] text-[#9CA3AF] hover:border-white/[0.16]"
                      }`}
                    >
                      <span className="block font-heading text-xs font-semibold">
                        Já tenho camisa
                      </span>
                      <span className="block text-[11px] text-[#9CA3AF]">
                        Apenas reserva de número
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Quadro de Numeros 00 a 99 */}
          <TacticalNumberGrid
            modalidadesSelecionadas={modalidades}
            registros={registros}
            numeroSelecionado={numero}
            situacao={situacao}
            onSelectNumero={(num) => {
              setNumero(num);
              setConfirmarDuasCamisas(false);
              setConfirmarConflitoExistente(false);
              setErroForm(null);
            }}
          />

          {/* Alerta Multi-Modalidade (Ambar) */}
          {avaliacaoAtual?.estado === "CONFLITO_MULTI" && (
            <div className="rounded-xl border border-[#D97706]/60 bg-[#D97706]/10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-sm font-bold text-[#FBBF24]">
                  Conflito multi-modalidade no número #{avaliacaoAtual.numero}
                </p>
                <span className="rounded-full bg-[#D97706]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#FBBF24]">
                  Atenção
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#E5E7EB]">
                O número <strong className="tabular-nums">#{avaliacaoAtual.numero}</strong> está{" "}
                <span className="font-semibold text-[#34D399]">
                  livre em {avaliacaoAtual.modalidadesLivres.map(getModalidadeNome).join(", ")}
                </span>
                , mas já está{" "}
                <span className="font-semibold text-[#FBBF24]">
                  ocupado em{" "}
                  {avaliacaoAtual.modalidadesOcupadas
                    .map(
                      (m) =>
                        `${getModalidadeNome(m.modalidadeId)} (${m.donos
                          .map((d) => d.nomeCompleto)
                          .join(", ")})`,
                    )
                    .join("; ")}
                </span>
                . Para usar a mesma camisa em todas as modalidades, escolha outro número livre. Se quiser manter este número, confirme abaixo a compra de 2 camisas separadas.
              </p>

              <label className="mt-3.5 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#D97706]/35 bg-[#0D1017]/80 p-3 text-xs text-[#F3F4F6]">
                <input
                  type="checkbox"
                  checked={confirmarDuasCamisas}
                  onChange={(e) => {
                    setConfirmarDuasCamisas(e.target.checked);
                    setErroForm(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded accent-[#D97706]"
                />
                <span>
                  Confirmo que comprarei <strong>2 camisas separadas</strong> (usando #{avaliacaoAtual.numero} onde está livre e outro número na modalidade em conflito).
                </span>
              </label>
            </div>
          )}

          {/* Alerta para quem JA_POSSUI camisa com numero ocupado */}
          {avaliacaoAtual?.estado === "OCUPADO" && situacao === "JA_POSSUI" && (
            <div className="rounded-xl border border-[#A91D48]/60 bg-[#A91D48]/10 p-5">
              <p className="font-heading text-sm font-bold text-[#F472B6]">
                Número #{avaliacaoAtual.numero} já registrado nesta modalidade
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E5E7EB]">
                Titular atual:{" "}
                <strong>
                  {avaliacaoAtual.modalidadesOcupadas
                    .map(
                      (m) =>
                        `${m.donos.map((d) => d.nomeCompleto).join(", ")} (${getModalidadeNome(
                          m.modalidadeId,
                        )})`,
                    )
                    .join("; ")}
                </strong>
                . Como você já possui a camisa física, o registro será enviado para análise na aba Conflitos da Diretoria.
              </p>
              <label className="mt-3.5 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#A91D48]/35 bg-[#0D1017]/80 p-3 text-xs text-[#F3F4F6]">
                <input
                  type="checkbox"
                  checked={confirmarConflitoExistente}
                  onChange={(e) => {
                    setConfirmarConflitoExistente(e.target.checked);
                    setErroForm(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded accent-[#A91D48]"
                />
                <span>
                  Confirmo que já possuo fisicamente a camisa #{avaliacaoAtual.numero} e estou ciente da verificação pela Diretoria.
                </span>
              </label>
            </div>
          )}

          {erroForm && (
            <div
              role="alert"
              className="rounded-xl border border-[#A91D48]/60 bg-[#A91D48]/15 px-4 py-3 text-xs font-medium text-[#FDA4AF]"
            >
              {erroForm}
            </div>
          )}

          {/* Barra de envio */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#12151E] px-5 py-4">
            <div className="text-xs text-[#9CA3AF]">
              {numero ? (
                <span>
                  Resumo:{" "}
                  <strong className="font-medium text-[#F3F4F6]">
                    #{numero} ({nomeCamisa.trim() || "Sem nome"})
                  </strong>{" "}
                  • Tamanho {tamanho} • {modalidades.length} modalidade(s)
                </span>
              ) : (
                <span>Escolha um número no quadro acima para finalizar a reserva.</span>
              )}
            </div>
            <button
              type="submit"
              disabled={salvando}
              className="rounded-lg bg-[#A91D48] px-5 py-2.5 font-heading text-sm font-semibold text-white transition-colors hover:bg-[#BE2252] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {salvando ? "Registrando..." : "Confirmar reserva"}
            </button>
          </div>
        </form>

        {/* Coluna Direita (Sticky): Previa da camisa */}
        <div className="lg:sticky lg:top-20">
          <JerseyPreview
            nomeCompleto={nomeCompleto}
            nomeCamisa={nomeCamisa}
            numero={numero}
            tamanho={tamanho}
            situacao={situacao}
            modalidades={modalidades}
            avaliacaoNumero={avaliacaoAtual}
            confirmarDuasCamisas={confirmarDuasCamisas}
          />
        </div>
      </div>
    </main>
  );
}
