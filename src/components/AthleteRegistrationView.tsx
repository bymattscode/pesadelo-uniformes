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
      setErroForm("Escolha um número disponível no Quadro Tático (00 a 99).");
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
        "Conflito Multi-Modalidade detectado: escolha outro número livre em todas as modalidades ou confirme a compra de 2 camisas separadas.",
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
    <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6">
      {/* Cabecalho de secao alinhado a esquerda, alta densidade */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#232329] pb-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#A91D48] uppercase">
            CENTRAL DE VESTIÁRIO // RESERVA DE NUMERAÇÃO
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[0.03em] text-[#F4F4F5] uppercase sm:text-4xl">
            Registro Oficial de Uniforme
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#A1A1AA]">
            Preencha seus dados, marque suas modalidades e escolha um número no Quadro Tático. Conflitos entre naipes são identificados em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-4 border border-[#232329] bg-[#121215] px-4 py-2.5 tabular-nums">
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-[#71717A] uppercase">
              Atletas Registrados
            </span>
            <span className="font-display text-2xl font-bold text-[#F4F4F5]">
              {registros.length}
            </span>
          </div>
          <div className="h-7 w-px bg-[#232329]" />
          <div>
            <span className="block text-[10px] tracking-[0.12em] text-[#71717A] uppercase">
              Modalidades Ativas
            </span>
            <span className="font-display text-2xl font-bold text-[#F4F4F5]">
              {MODALIDADES.length}
            </span>
          </div>
        </div>
      </div>

      {/* Comprovante de registro recem-enviado */}
      {ultimoRecibo && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#10B981]/60 bg-[#10B981]/10 px-4 py-3 text-sm">
          <div>
            <p className="font-semibold text-[#34D399]">
              Registro salvo com sucesso (Protocolo {ultimoRecibo.id.toUpperCase()})
            </p>
            <p className="mt-0.5 text-xs text-[#D4D4D8]">
              {ultimoRecibo.nomeCompleto} • Camisa{" "}
              <strong className="font-display text-sm text-white">
                #{ultimoRecibo.numero}
              </strong>{" "}
              ({ultimoRecibo.nomeCamisa}) • Tam {ultimoRecibo.tamanho} •{" "}
              {ultimoRecibo.modalidades.map(getModalidadeNome).join(", ")}.
              {ultimoRecibo.pagamento === "PENDENTE" &&
                " Pagamento marcado como PENDENTE até confirmação da Diretoria."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUltimoRecibo(null)}
            className="border border-[#10B981]/50 px-2.5 py-1 text-xs font-medium text-[#34D399] hover:bg-[#10B981]/20"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Layout em duas colunas no desktop */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Coluna Esquerda: Formulario + Quadro Tatico */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Bloco 1: Identificacao e Modalidades */}
          <section className="border border-[#232329] bg-[#121215]">
            <div className="border-b border-[#232329] px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8E8E98] uppercase">
                PASSO 01 // DADOS DO ATLETA
              </p>
              <h2 className="font-display text-lg font-bold tracking-[0.04em] text-[#F4F4F5] uppercase">
                Identificação, Modalidades e Pedido
              </h2>
            </div>

            <div className="space-y-5 p-4">
              {/* Inputs de texto */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="nome-completo"
                    className="block text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase"
                  >
                    Nome Completo *
                  </label>
                  <input
                    id="nome-completo"
                    type="text"
                    required
                    value={nomeCompleto}
                    onChange={(e) => setNomeCompleto(e.target.value)}
                    placeholder="Ex: João Pedro Silva"
                    className="mt-1.5 w-full border border-[#232329] bg-[#09090B] px-3 py-2 text-sm text-[#F4F4F5] placeholder-[#52525B] focus:border-[#A91D48] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="nome-camisa"
                      className="block text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase"
                    >
                      Nome na Camisa *
                    </label>
                    <span className="tabular-nums text-[10px] text-[#71717A]">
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
                    placeholder="EX: SILVA"
                    className="mt-1.5 w-full border border-[#232329] bg-[#09090B] px-3 py-2 font-display text-base font-bold tracking-[0.08em] text-[#F4F4F5] uppercase placeholder-[#52525B] focus:border-[#A91D48] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="telefone"
                    className="block text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase"
                  >
                    WhatsApp (Opcional)
                  </label>
                  <input
                    id="telefone"
                    type="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(61) 99999-9999"
                    className="mt-1.5 w-full border border-[#232329] bg-[#09090B] px-3 py-2 text-sm tabular-nums text-[#F4F4F5] placeholder-[#52525B] focus:border-[#A91D48] focus:outline-none"
                  />
                </div>
              </div>

              {/* Selecao de 1 ou mais modalidades */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase">
                    Modalidades * (selecione 1 ou mais)
                  </span>
                  <span className="tabular-nums text-[11px] text-[#8E8E98]">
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
                        className={`flex flex-col items-start border px-3 py-2 text-left transition-colors ${
                          active
                            ? "border-[#A91D48] bg-[#A91D48]/15 text-[#F4F4F5]"
                            : "border-[#232329] bg-[#09090B] text-[#A1A1AA] hover:border-[#3A3A44] hover:text-[#E4E4E7]"
                        }`}
                      >
                        <span
                          className={`font-display text-xs font-bold tracking-[0.1em] ${
                            active ? "text-[#F472B6]" : "text-[#71717A]"
                          }`}
                        >
                          {mod.sigla}
                        </span>
                        <span className="mt-0.5 text-xs font-medium leading-tight">
                          {mod.nome}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tamanho + Situacao */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase">
                    Tamanho da Camisa *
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
                          className={`border py-2 font-display text-base font-bold tracking-wider transition-colors ${
                            active
                              ? "border-[#C22354] bg-[#A91D48] text-white"
                              : "border-[#232329] bg-[#09090B] text-[#A1A1AA] hover:border-[#3A3A44] hover:text-[#F4F4F5]"
                          }`}
                        >
                          {tam}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-semibold tracking-[0.08em] text-[#A1A1AA] uppercase">
                    Situação do Uniforme *
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleChangeSituacao("VAI_COMPRAR")}
                      aria-pressed={situacao === "VAI_COMPRAR"}
                      className={`border px-3 py-2 text-left transition-colors ${
                        situacao === "VAI_COMPRAR"
                          ? "border-[#A91D48] bg-[#A91D48]/15 text-[#F4F4F5]"
                          : "border-[#232329] bg-[#09090B] text-[#A1A1AA] hover:border-[#3A3A44]"
                      }`}
                    >
                      <span className="block text-xs font-semibold">Vou comprar</span>
                      <span className="block text-[10px] text-[#8E8E98]">
                        Entra na lista de pagamento
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleChangeSituacao("JA_POSSUI")}
                      aria-pressed={situacao === "JA_POSSUI"}
                      className={`border px-3 py-2 text-left transition-colors ${
                        situacao === "JA_POSSUI"
                          ? "border-[#A91D48] bg-[#A91D48]/15 text-[#F4F4F5]"
                          : "border-[#232329] bg-[#09090B] text-[#A1A1AA] hover:border-[#3A3A44]"
                      }`}
                    >
                      <span className="block text-xs font-semibold">Já tenho camisa</span>
                      <span className="block text-[10px] text-[#8E8E98]">
                        Apenas reserva de número
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Bloco 2: Quadro Tatico 00 a 99 */}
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

          {/* Alerta de Conflito Multi-Modalidade (Ambar) */}
          {avaliacaoAtual?.estado === "CONFLITO_MULTI" && (
            <div className="border border-[#D97706] bg-[#D97706]/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-base font-bold tracking-[0.04em] text-[#FBBF24] uppercase">
                  Conflito Multi-Modalidade Detectado no Número #{avaliacaoAtual.numero}
                </p>
                <span className="border border-[#D97706]/60 bg-[#D97706]/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#FBBF24] uppercase">
                  ATENÇÃO
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E4E4E7]">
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
                . Para usar a mesma camisa em todas as modalidades, selecione outro número livre. Caso queira manter este número, confirme abaixo a compra de 2 camisas separadas.
              </p>

              <label className="mt-3 flex cursor-pointer items-start gap-2.5 border border-[#D97706]/40 bg-[#09090B]/70 p-3 text-xs text-[#F4F4F5]">
                <input
                  type="checkbox"
                  checked={confirmarDuasCamisas}
                  onChange={(e) => {
                    setConfirmarDuasCamisas(e.target.checked);
                    setErroForm(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#D97706]"
                />
                <span>
                  Confirmo que comprarei <strong>2 camisas separadas</strong> (usando #{avaliacaoAtual.numero} onde está livre e outro número na modalidade em conflito).
                </span>
              </label>
            </div>
          )}

          {/* Alerta de numero ja ocupado para quem JA_POSSUI */}
          {avaliacaoAtual?.estado === "OCUPADO" && situacao === "JA_POSSUI" && (
            <div className="border border-[#A91D48] bg-[#A91D48]/10 p-4">
              <p className="font-display text-base font-bold tracking-[0.04em] text-[#F472B6] uppercase">
                Número #{avaliacaoAtual.numero} já registrado na modalidade
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#E4E4E7]">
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
                . Como você marcou que já possui a camisa física, o registro será encaminhado para a aba de Conflitos da Diretoria.
              </p>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 border border-[#A91D48]/40 bg-[#09090B]/70 p-3 text-xs text-[#F4F4F5]">
                <input
                  type="checkbox"
                  checked={confirmarConflitoExistente}
                  onChange={(e) => {
                    setConfirmarConflitoExistente(e.target.checked);
                    setErroForm(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#A91D48]"
                />
                <span>
                  Confirmo que já possuo fisicamente a camisa #{avaliacaoAtual.numero} e estou ciente da verificação pela Diretoria.
                </span>
              </label>
            </div>
          )}

          {/* Erro de validacao */}
          {erroForm && (
            <div
              role="alert"
              className="border border-[#A91D48] bg-[#A91D48]/15 px-4 py-3 text-xs font-medium text-[#FDA4AF]"
            >
              {erroForm}
            </div>
          )}

          {/* Barra de acao principal */}
          <div className="flex flex-wrap items-center justify-between gap-4 border border-[#232329] bg-[#121215] px-4 py-3.5">
            <div className="text-xs text-[#A1A1AA]">
              {numero ? (
                <span>
                  Resumo:{" "}
                  <strong className="text-[#F4F4F5]">
                    #{numero} ({nomeCamisa.trim() || "SEM NOME"})
                  </strong>{" "}
                  • Tam {tamanho} • {modalidades.length} modalidade(s)
                </span>
              ) : (
                <span>Selecione seu número no quadro acima para habilitar o envio.</span>
              )}
            </div>
            <button
              type="submit"
              disabled={salvando}
              className="bg-[#A91D48] px-6 py-2.5 text-xs font-bold tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#C22354] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {salvando ? "Registrando..." : "Confirmar Reserva de Número"}
            </button>
          </div>
        </form>

        {/* Coluna Direita (Sticky): Mockup SVG da camisa */}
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
