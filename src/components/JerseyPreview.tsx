"use client";

import "@fontsource/bebas-neue/400.css";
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
    displayName.length > 14 ? 23 : displayName.length > 10 ? 27 : 31;

  const isMultiConflict = avaliacaoNumero?.estado === "CONFLITO_MULTI";
  const isOccupied = avaliacaoNumero?.estado === "OCUPADO";

  return (
    <aside className="obsidian-card overflow-hidden rounded-xl">
      {/* Topo da previa */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
        <div>
          <h2 className="font-heading text-sm font-bold text-white">
            Prévia da camisa
          </h2>
          <p className="text-xs text-[#A1A1AA]">Costas do uniforme oficial</p>
        </div>
        <span className="rounded-lg border border-white/[0.09] bg-[#060609]/85 px-2.5 py-1 font-heading text-xs font-bold text-[#F4F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          Tamanho {tamanho}
        </span>
      </div>

      {/* Palco SVG com spotlight radial sutil */}
      <div className="jersey-stage-pattern relative flex flex-col items-center justify-center border-b border-white/[0.06] px-5 py-7">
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

            {/* Costuras sutis tracejadas nos ombros/mangas (sem preenchimento) */}
            <path
              d="M92 128 L126 42"
              fill="none"
              stroke="#2A2E3A"
              strokeOpacity="0.85"
              strokeWidth="1.2"
              strokeDasharray="3.5 3"
            />
            <path
              d="M268 128 L234 42"
              fill="none"
              stroke="#2A2E3A"
              strokeOpacity="0.85"
              strokeWidth="1.2"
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

          {/* Nome estampado nas costas: Bebas Neue com leve espacamento logo acima do numero */}
          <text
            x="180"
            y="141"
            textAnchor="middle"
            fill={nomeCamisa.trim() ? "#D81B60" : "#C22354"}
            fillOpacity={nomeCamisa.trim() ? "1" : "0.35"}
            fontSize={nameFontSize}
            fontWeight="400"
            letterSpacing="2.4"
            style={{ fontFamily: '"Bebas Neue", sans-serif' }}
          >
            {displayName.slice(0, 18)}
          </text>

          {/* Numero central: Bebas Neue com aspecto limpo de estampa direta no tecido */}
          <text
            x="180"
            y="274"
            textAnchor="middle"
            fill={numero ? "#D81B60" : "#C22354"}
            fillOpacity={numero ? "1" : "0.22"}
            fontSize="164"
            fontWeight="400"
            letterSpacing="1"
            style={{ fontFamily: '"Bebas Neue", sans-serif' }}
          >
            {displayNumber}
          </text>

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
            <span className="rounded-full border border-white/[0.09] bg-[#0B0B10]/85 px-3 py-1 text-xs text-[#A1A1AA] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-sm">
              Escolha um número na grade ao lado
            </span>
          ) : isMultiConflict ? (
            <span className="rounded-full border border-[#D97706]/50 bg-[#D97706]/15 px-3 py-1 text-xs font-medium text-[#FBBF24]">
              {confirmarDuasCamisas
                ? "Multi-modalidade: 2 camisas confirmadas"
                : "Conflito multi-modalidade detectado"}
            </span>
          ) : isOccupied ? (
            <span className="rounded-full border border-[#C22354]/50 bg-[#A91D48]/15 px-3 py-1 text-xs font-medium text-[#F472B6]">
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
          <div className="rounded-lg border border-white/[0.08] bg-[#060609]/85 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <span className="block text-[11px] text-[#A1A1AA]">Atleta</span>
            <span className="mt-0.5 block truncate font-medium text-[#F4F4F6]">
              {nomeCompleto.trim() || "A preencher"}
            </span>
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-[#060609]/85 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <span className="block text-[11px] text-[#A1A1AA]">Situação</span>
            <span className="mt-0.5 block font-medium text-[#F4F4F6]">
              {situacao === "JA_POSSUI" ? "Já possui camisa" : "Vai comprar"}
            </span>
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-medium text-[#A1A1AA]">
            Modalidades selecionadas ({modalidades.length})
          </span>
          {modalidades.length === 0 ? (
            <p className="mt-1.5 text-[#71717A]">Nenhuma modalidade selecionada.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {modalidades.map((modId) => (
                <span
                  key={modId}
                  className="rounded-lg border border-white/[0.09] bg-[#060609]/85 px-2.5 py-1 text-xs font-medium text-[#E4E4E7]"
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
