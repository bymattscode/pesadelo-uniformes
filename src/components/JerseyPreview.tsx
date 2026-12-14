"use client";

import { getModalidadeNome } from "@/config/modalidades";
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

  const nameFontSize =
    displayName.length > 14 ? 14 : displayName.length > 10 ? 17 : 20;

  const isMultiConflict = avaliacaoNumero?.estado === "CONFLITO_MULTI";
  const isOccupied = avaliacaoNumero?.estado === "OCUPADO";

  return (
    <aside className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#12151E]">
      {/* Topo da previa */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
        <div>
          <h2 className="font-heading text-sm font-bold text-[#F3F4F6]">
            Prévia da camisa
          </h2>
          <p className="text-xs text-[#9CA3AF]">Costas do uniforme oficial</p>
        </div>
        <span className="rounded-lg border border-white/[0.09] bg-[#0D1017] px-2.5 py-1 font-heading text-xs font-bold text-[#F3F4F6]">
          Tamanho {tamanho}
        </span>
      </div>

      {/* Palco SVG com textura sutil */}
      <div className="jersey-stage-pattern relative flex flex-col items-center justify-center border-b border-white/[0.07] px-5 py-7">
        <svg
          viewBox="0 0 360 390"
          className="h-auto w-full max-w-[290px] drop-shadow-[0_16px_28px_rgba(0,0,0,0.55)]"
          role="img"
          aria-label={`Prévia das costas da camisa Pesadelo: nome ${displayName}, número ${displayNumber}, tamanho ${tamanho}`}
        >
          <defs>
            <pattern
              id="jersey-mesh-dots"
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
                strokeOpacity="0.03"
                strokeWidth="1"
              />
              <circle cx="6" cy="6" r="0.6" fill="#FFFFFF" fillOpacity="0.035" />
            </pattern>
            <clipPath id="jersey-body-clip">
              <path d="M126 32 C142 48 218 48 234 32 L274 44 L334 102 L302 152 L268 128 L268 358 L92 358 L92 128 L58 152 L26 102 L86 44 Z" />
            </clipPath>
          </defs>

          {/* Silhueta da camisa */}
          <path
            d="M126 32 C142 48 218 48 234 32 L274 44 L334 102 L302 152 L268 128 L268 358 L92 358 L92 128 L58 152 L26 102 L86 44 Z"
            fill="#11141C"
            stroke="#2A2F3D"
            strokeWidth="2"
          />

          <g clipPath="url(#jersey-body-clip)">
            <rect x="20" y="20" width="320" height="350" fill="url(#jersey-mesh-dots)" />

            {/* Recortes laterais carmim */}
            <path d="M92 128 L104 142 L104 358 L92 358 Z" fill="#A91D48" fillOpacity="0.88" />
            <path d="M268 128 L256 142 L256 358 L268 358 Z" fill="#A91D48" fillOpacity="0.88" />

            {/* Costuras nos ombros */}
            <path
              d="M92 128 L128 36"
              stroke="#272C3A"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <path
              d="M268 128 L232 36"
              stroke="#272C3A"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />

            {/* Punhos com detalhe carmim */}
            <path d="M29 98 L61 149 L53 155 L21 104 Z" fill="#A91D48" />
            <path d="M331 98 L299 149 L307 155 L339 104 Z" fill="#A91D48" />

            {/* Barra inferior */}
            <rect x="92" y="348" width="176" height="4" fill="#A91D48" />
          </g>

          {/* Gola traseira */}
          <path
            d="M126 32 C144 52 216 52 234 32 L226 26 C210 41 150 41 134 26 Z"
            fill="#A91D48"
          />
          <path
            d="M134 26 C150 41 210 41 226 26"
            stroke="#1C202B"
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

          {/* Nome nas costas em Plus Jakarta Sans */}
          <text
            x="180"
            y="124"
            textAnchor="middle"
            fill={nomeCamisa.trim() ? "#F3F4F6" : "#4B5563"}
            fontSize={nameFontSize}
            fontWeight="800"
            letterSpacing="1.6"
            style={{ fontFamily: "var(--font-jakarta), sans-serif" }}
          >
            {displayName.slice(0, 18)}
          </text>

          {/* Contorno deslocado carmim do numero */}
          <text
            x="183"
            y="258"
            textAnchor="middle"
            fill="#A91D48"
            fillOpacity={numero ? "0.9" : "0.22"}
            fontSize="126"
            fontWeight="800"
            letterSpacing="-4"
            style={{ fontFamily: "var(--font-jakarta), sans-serif" }}
          >
            {displayNumber}
          </text>

          {/* Numero principal em Plus Jakarta Sans */}
          <text
            x="180"
            y="255"
            textAnchor="middle"
            fill={numero ? "#F3F4F6" : "#2D3342"}
            stroke="#0B0D13"
            strokeWidth="2"
            fontSize="126"
            fontWeight="800"
            letterSpacing="-4"
            style={{ fontFamily: "var(--font-jakarta), sans-serif" }}
          >
            {displayNumber}
          </text>

          {/* Assinatura discreta na barra */}
          <text
            x="180"
            y="334"
            textAnchor="middle"
            fill="#6B7280"
            fontSize="9"
            fontWeight="600"
            letterSpacing="2"
            style={{ fontFamily: "var(--font-inter), sans-serif" }}
          >
            AAAEFGA • UnB Gama
          </text>
        </svg>

        {/* Status do numero */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {!numero ? (
            <span className="rounded-full border border-white/[0.08] bg-[#12151E] px-3 py-1 text-xs text-[#9CA3AF]">
              Escolha um número na grade ao lado
            </span>
          ) : isMultiConflict ? (
            <span className="rounded-full border border-[#D97706]/50 bg-[#D97706]/15 px-3 py-1 text-xs font-medium text-[#FBBF24]">
              {confirmarDuasCamisas
                ? "Multi-modalidade: 2 camisas confirmadas"
                : "Conflito multi-modalidade detectado"}
            </span>
          ) : isOccupied ? (
            <span className="rounded-full border border-[#A91D48]/50 bg-[#A91D48]/15 px-3 py-1 text-xs font-medium text-[#F472B6]">
              Número já ocupado (análise da Diretoria)
            </span>
          ) : (
            <span className="rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-3 py-1 text-xs font-medium text-[#34D399]">
              Número #{numero} disponível
            </span>
          )}
        </div>
      </div>

      {/* Resumo limpo do pedido */}
      <div className="space-y-4 p-5 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-white/[0.07] bg-[#0D1017] px-3 py-2.5">
            <span className="block text-[11px] text-[#9CA3AF]">Atleta</span>
            <span className="mt-0.5 block truncate font-medium text-[#F3F4F6]">
              {nomeCompleto.trim() || "A preencher"}
            </span>
          </div>
          <div className="rounded-lg border border-white/[0.07] bg-[#0D1017] px-3 py-2.5">
            <span className="block text-[11px] text-[#9CA3AF]">Situação</span>
            <span className="mt-0.5 block font-medium text-[#F3F4F6]">
              {situacao === "JA_POSSUI" ? "Já possui camisa" : "Vai comprar"}
            </span>
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-medium text-[#9CA3AF]">
            Modalidades selecionadas ({modalidades.length})
          </span>
          {modalidades.length === 0 ? (
            <p className="mt-1.5 text-[#6B7280]">Nenhuma modalidade selecionada.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {modalidades.map((modId) => (
                <span
                  key={modId}
                  className="rounded-lg border border-white/[0.08] bg-[#0D1017] px-2.5 py-1 text-xs font-medium text-[#E5E7EB]"
                >
                  {getModalidadeNome(modId)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
