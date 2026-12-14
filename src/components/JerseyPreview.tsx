"use client";

import { getModalidadeNome, getModalidadeSigla } from "@/config/modalidades";
import type {
  AvaliacaoNumeroGrade,
  SituacaoUniforme,
  TamanhoUniforme,
} from "@/types/uniforme";

interface JerseyPreviewProps {
  nomeCompleto: string;
  nomeCamisa: string;
  numero: string;
  tamanho: TamanhoUniforme;
  situacao: SituacaoUniforme;
  modalidades: string[];
  avaliacaoNumero: AvaliacaoNumeroGrade | null;
  confirmarDuasCamisas: boolean;
}

export function JerseyPreview({
  nomeCompleto,
  nomeCamisa,
  numero,
  tamanho,
  situacao,
  modalidades,
  avaliacaoNumero,
  confirmarDuasCamisas,
}: JerseyPreviewProps) {
  const displayName = (nomeCamisa.trim() || "SEU NOME").toUpperCase();
  const displayNumber = numero || "--";

  // Escala tipografica proporcional ao comprimento do nome nas costas
  const nameFontSize =
    displayName.length > 14 ? 17 : displayName.length > 10 ? 21 : 25;

  const isMultiConflict = avaliacaoNumero?.estado === "CONFLITO_MULTI";
  const isOccupied = avaliacaoNumero?.estado === "OCUPADO";

  return (
    <aside className="border border-[#232329] bg-[#121215]">
      {/* Barra superior tecnica */}
      <div className="flex items-center justify-between border-b border-[#232329] px-4 py-2.5">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8E8E98] uppercase">
            SIMULADOR DE COSTAS
          </p>
          <p className="font-display text-base font-bold tracking-[0.04em] text-[#F4F4F5] uppercase">
            UNIFORME OFICIAL PESADELO
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="border border-[#232329] bg-[#09090B] px-2 py-1 font-display text-sm font-bold tracking-wider text-[#F4F4F5]">
            TAM {tamanho}
          </span>
        </div>
      </div>

      {/* Palco SVG com textura sutil de malha/pinstripe */}
      <div className="kit-room-mesh relative flex flex-col items-center justify-center border-b border-[#232329] px-4 py-7">
        {/* Marcadores tecnicos de enquadramento */}
        <span className="pointer-events-none absolute top-3 left-3 text-[10px] font-medium tracking-[0.14em] text-[#52525B] uppercase">
          COSTAS // VIEW 1:1
        </span>
        <span className="pointer-events-none absolute top-3 right-3 tabular-nums text-[10px] font-medium tracking-[0.12em] text-[#52525B] uppercase">
          {modalidades.length} MOD
        </span>

        <svg
          viewBox="0 0 360 390"
          className="h-auto w-full max-w-[300px] drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label={`Prévia das costas da camisa Pesadelo: nome ${displayName}, número ${displayNumber}, tamanho ${tamanho}`}
        >
          <defs>
            {/* Malha tecnica interna do tecido */}
            <pattern
              id="jersey-pinstripe"
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="12"
                stroke="#FFFFFF"
                strokeOpacity="0.035"
                strokeWidth="1"
              />
              <circle cx="6" cy="6" r="0.6" fill="#FFFFFF" fillOpacity="0.04" />
            </pattern>
            <clipPath id="jersey-body-clip">
              <path d="M126 32 C142 48 218 48 234 32 L274 44 L334 102 L302 152 L268 128 L268 358 L92 358 L92 128 L58 152 L26 102 L86 44 Z" />
            </clipPath>
          </defs>

          {/* Silhueta principal das costas da camisa */}
          <path
            d="M126 32 C142 48 218 48 234 32 L274 44 L334 102 L302 152 L268 128 L268 358 L92 358 L92 128 L58 152 L26 102 L86 44 Z"
            fill="#101014"
            stroke="#2B2B34"
            strokeWidth="2"
          />

          {/* Aplicacao da textura de malha dentro da camisa */}
          <g clipPath="url(#jersey-body-clip)">
            <rect x="20" y="20" width="320" height="350" fill="url(#jersey-pinstripe)" />

            {/* Recortes laterais tecnicos carmim */}
            <path d="M92 128 L104 142 L104 358 L92 358 Z" fill="#A91D48" fillOpacity="0.85" />
            <path d="M268 128 L256 142 L256 358 L268 358 Z" fill="#A91D48" fillOpacity="0.85" />

            {/* Linhas de costura dos ombros (raglan/atletica) */}
            <path
              d="M92 128 L128 36"
              stroke="#27272F"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <path
              d="M268 128 L232 36"
              stroke="#27272F"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />

            {/* Punhos das mangas com friso carmim */}
            <path d="M29 98 L61 149 L53 155 L21 104 Z" fill="#A91D48" />
            <path d="M331 98 L299 149 L307 155 L339 104 Z" fill="#A91D48" />

            {/* Barra inferior com acabamento carmim discreto */}
            <rect x="92" y="348" width="176" height="4" fill="#A91D48" />
          </g>

          {/* Gola traseira com vivo carmim */}
          <path
            d="M126 32 C144 52 216 52 234 32 L226 26 C210 41 150 41 134 26 Z"
            fill="#A91D48"
          />
          <path
            d="M134 26 C150 41 210 41 226 26"
            stroke="#1C1C22"
            strokeWidth="2"
            fill="none"
          />

          {/* Logo oficial Pesadelo na nuca */}
          <image
            href="/logo-pesadelo.png"
            x="161"
            y="50"
            width="38"
            height="38"
            preserveAspectRatio="xMidYMid meet"
          />

          {/* Nome nas costas */}
          <text
            x="180"
            y="124"
            textAnchor="middle"
            fill={nomeCamisa.trim() ? "#F4F4F5" : "#52525B"}
            fontSize={nameFontSize}
            fontWeight="700"
            letterSpacing="2.4"
            style={{ fontFamily: "var(--font-barlow-condensed), sans-serif" }}
          >
            {displayName.slice(0, 18)}
          </text>

          {/* Sombra/contorno atletico do numero em carmim */}
          <text
            x="183"
            y="273"
            textAnchor="middle"
            fill="#A91D48"
            fillOpacity={numero ? "0.9" : "0.25"}
            fontSize="156"
            fontWeight="800"
            letterSpacing="-2"
            style={{ fontFamily: "var(--font-barlow-condensed), sans-serif" }}
          >
            {displayNumber}
          </text>

          {/* Numero principal em Barlow Condensed */}
          <text
            x="180"
            y="270"
            textAnchor="middle"
            fill={numero ? "#F4F4F5" : "#2E2E36"}
            stroke="#09090B"
            strokeWidth="1.5"
            fontSize="156"
            fontWeight="800"
            letterSpacing="-2"
            style={{ fontFamily: "var(--font-barlow-condensed), sans-serif" }}
          >
            {displayNumber}
          </text>

          {/* Selo tecnico na barra traseira */}
          <text
            x="180"
            y="334"
            textAnchor="middle"
            fill="#71717A"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="3"
            style={{ fontFamily: "var(--font-inter), sans-serif" }}
          >
            AAAEFGA • UNB GAMA
          </text>
        </svg>

        {/* Pill de status da numeracao */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {!numero ? (
            <span className="border border-[#232329] bg-[#121215] px-2.5 py-1 text-[11px] text-[#A1A1AA]">
              Selecione um número no Quadro Tático
            </span>
          ) : isMultiConflict ? (
            <span className="border border-[#D97706]/70 bg-[#D97706]/15 px-2.5 py-1 text-[11px] font-semibold text-[#FBBF24]">
              {confirmarDuasCamisas
                ? "Multi-Modalidade: 2 camisas confirmadas"
                : "Alerta: Conflito Multi-Modalidade"}
            </span>
          ) : isOccupied ? (
            <span className="border border-[#A91D48]/80 bg-[#A91D48]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F472B6]">
              Número já ocupado (sujeito a revisão)
            </span>
          ) : (
            <span className="border border-[#10B981]/50 bg-[#10B981]/10 px-2.5 py-1 text-[11px] font-semibold text-[#34D399]">
              Número #{numero} disponível nas selecionadas
            </span>
          )}
        </div>
      </div>

      {/* Ficha tecnica do pedido */}
      <div className="divide-y divide-[#232329] text-xs">
        <div className="grid grid-cols-2 divide-x divide-[#232329]">
          <div className="px-4 py-2.5">
            <span className="block text-[10px] tracking-[0.1em] text-[#71717A] uppercase">
              Atleta
            </span>
            <span className="mt-0.5 block truncate font-medium text-[#F4F4F5]">
              {nomeCompleto.trim() || "A preencher"}
            </span>
          </div>
          <div className="px-4 py-2.5">
            <span className="block text-[10px] tracking-[0.1em] text-[#71717A] uppercase">
              Situação / Pagamento
            </span>
            <span className="mt-0.5 block font-medium text-[#F4F4F5]">
              {situacao === "JA_POSSUI" ? "Já possui (N/A)" : "Compra (Pendente)"}
            </span>
          </div>
        </div>

        <div className="px-4 py-3">
          <span className="block text-[10px] tracking-[0.1em] text-[#71717A] uppercase">
            Modalidades Selecionadas ({modalidades.length})
          </span>
          {modalidades.length === 0 ? (
            <p className="mt-1.5 text-[#71717A]">Nenhuma modalidade selecionada.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {modalidades.map((modId) => (
                <span
                  key={modId}
                  title={getModalidadeNome(modId)}
                  className="inline-flex items-center gap-1.5 border border-[#232329] bg-[#09090B] px-2 py-1 text-[11px] font-medium text-[#E4E4E7]"
                >
                  <span className="font-display text-xs font-bold tracking-wider text-[#A91D48]">
                    {getModalidadeSigla(modId)}
                  </span>
                  <span>{getModalidadeNome(modId)}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
