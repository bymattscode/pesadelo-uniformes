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
    displayName.length > 14 ? 15 : displayName.length > 10 ? 18 : 21;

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

      {/* Palco SVG */}
      <div className="jersey-stage-pattern relative flex flex-col items-center justify-center border-b border-white/[0.07] px-5 py-7">
        <svg
          viewBox="0 0 360 390"
          className="h-auto w-full max-w-[295px] drop-shadow-[0_18px_30px_rgba(0,0,0,0.6)]"
          role="img"
          aria-label={`Prévia das costas da camisa Pesadelo: nome ${displayName}, número ${displayNumber}, tamanho ${tamanho}`}
        >
          <defs>
            {/* Base do tecido preto/grafite escuro */}
            <linearGradient id="pesadelo-fabric" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#181A20" />
              <stop offset="50%" stopColor="#121318" />
              <stop offset="100%" stopColor="#16181F" />
            </linearGradient>

            {/* Textura sutil tom sobre tom de listras diagonais geometricas */}
            <pattern
              id="pesadelo-diagonal-weave"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(32)"
            >
              <rect x="0" y="0" width="28" height="28" fill="transparent" />
              <rect x="0" y="0" width="9" height="28" fill="#232631" fillOpacity="0.22" />
              <line
                x1="14"
                y1="0"
                x2="14"
                y2="28"
                stroke="#2A2E3B"
                strokeOpacity="0.18"
                strokeWidth="1"
              />
              <line
                x1="0"
                y1="14"
                x2="28"
                y2="14"
                stroke="#232631"
                strokeOpacity="0.12"
                strokeWidth="0.75"
              />
            </pattern>

            {/* Sombra discreta para estampa em carmim/rosa sobre tecido escuro */}
            <filter id="pesadelo-print-shadow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow
                dx="0"
                dy="2.5"
                stdDeviation="2"
                floodColor="#06070A"
                floodOpacity="0.85"
              />
            </filter>

            <clipPath id="jersey-body-clip">
              <path d="M126 32 C142 48 218 48 234 32 L274 44 L334 102 L302 152 L268 128 L268 358 L92 358 L92 128 L58 152 L26 102 L86 44 Z" />
            </clipPath>
          </defs>

          {/* Silhueta das costas da camisa */}
          <path
            d="M126 32 C142 48 218 48 234 32 L274 44 L334 102 L302 152 L268 128 L268 358 L92 358 L92 128 L58 152 L26 102 L86 44 Z"
            fill="url(#pesadelo-fabric)"
            stroke="#272A35"
            strokeWidth="1.8"
          />

          <g clipPath="url(#jersey-body-clip)">
            {/* Textura diagonal/geometrica tom sobre tom */}
            <rect
              x="20"
              y="20"
              width="320"
              height="350"
              fill="url(#pesadelo-diagonal-weave)"
            />

            {/* Recorte discreto em cinza chumbo na regiao dos ombros e nuca */}
            <path
              d="M78 40 L126 30 C144 48 216 48 234 30 L282 40 L310 72 L268 94 C228 84 132 84 92 94 L50 72 Z"
              fill="#22252F"
              fillOpacity="0.72"
            />
            <path
              d="M50 72 L92 94 C132 84 228 84 268 94 L310 72"
              fill="none"
              stroke="#313544"
              strokeWidth="1.2"
            />

            {/* Costuras discretas das mangas */}
            <path
              d="M92 128 L126 42"
              stroke="#2A2E3A"
              strokeWidth="1.3"
              strokeDasharray="3.5 3"
            />
            <path
              d="M268 128 L234 42"
              stroke="#2A2E3A"
              strokeWidth="1.3"
              strokeDasharray="3.5 3"
            />

            {/* Pequenos detalhes em rosa/carmim apenas na lateral/borda das mangas */}
            <path d="M28 100 L60 150 L54 154 L22 104 Z" fill="#C22354" />
            <path d="M34 95 L66 145 L63 147 L31 97 Z" fill="#D81B60" fillOpacity="0.45" />
            <path d="M332 100 L300 150 L306 154 L338 104 Z" fill="#C22354" />
            <path d="M326 95 L294 145 L297 147 L329 97 Z" fill="#D81B60" fillOpacity="0.45" />

            {/* Costura discreta na barra inferior (sem faixa rosa) */}
            <line
              x1="92"
              y1="350"
              x2="268"
              y2="350"
              stroke="#242731"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
          </g>

          {/* Gola traseira em cinza chumbo escuro */}
          <path
            d="M126 32 C144 50 216 50 234 32 L226 26 C210 40 150 40 134 26 Z"
            fill="#1D2029"
            stroke="#2E3240"
            strokeWidth="1.2"
          />

          {/* Escudo oficial Pesadelo centralizado na nuca */}
          <image
            href="/logo-pesadelo.png"
            x="162"
            y="49"
            width="36"
            height="36"
            preserveAspectRatio="xMidYMid meet"
          />

          {/* Nome estampado nas costas: rosa/carmim oficial com tipografia esportiva mais alta/pesada */}
          <g transform="translate(180, 126) scale(0.86, 1.16)" filter="url(#pesadelo-print-shadow)">
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill={nomeCamisa.trim() ? "#D81B60" : "#C22354"}
              fillOpacity={nomeCamisa.trim() ? "1" : "0.35"}
              stroke="#090B10"
              strokeWidth="1.1"
              paintOrder="stroke fill"
              fontSize={nameFontSize}
              fontWeight="800"
              letterSpacing="1.8"
              style={{
                fontFamily:
                  '"Arial Narrow", "Impact", var(--font-jakarta), sans-serif',
              }}
            >
              {displayName.slice(0, 18)}
            </text>
          </g>

          {/* Numero central grande: rosa/carmim oficial em tipografia esportiva alta e pesada */}
          <g transform="translate(180, 266) scale(0.78, 1.24)" filter="url(#pesadelo-print-shadow)">
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill={numero ? "#D81B60" : "#C22354"}
              fillOpacity={numero ? "1" : "0.22"}
              stroke="#090B10"
              strokeWidth="3.2"
              paintOrder="stroke fill"
              fontSize="126"
              fontWeight="900"
              letterSpacing="-2"
              style={{
                fontFamily:
                  '"Impact", "Arial Narrow", var(--font-jakarta), sans-serif',
              }}
            >
              {displayNumber}
            </text>
          </g>

          {/* Detalhe discreto na barra inferior */}
          <text
            x="180"
            y="338"
            textAnchor="middle"
            fill="#6B7280"
            fontSize="8.8"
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
