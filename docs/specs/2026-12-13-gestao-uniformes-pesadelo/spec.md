# Spec: Sistema de Gestao de Numeros de Uniforme - Atletica Pesadelo (AAAEFGA)

Date: 2026-12-13
Status: Approved (derived directly from user specification)
Target stack: Next.js 16.5.1 (App Router, TypeScript strict), React 19, Tailwind CSS v4, SheetJS (`xlsx`).

## 1. Visual Identity ("Kit Room / Central de Vestiario")

- Aesthetic: high-density professional sports club kit room. 1px solid borders, left-aligned layout, zero giant centered hero headers, zero decorative emojis, zero generic gradients.
- Palette:
  - Canvas background: `#09090B`
  - Surface / cards: `#121215`
  - Subtle borders: `#232329`
  - Pesadelo accent (carmine/wine): `#A91D48` (hover `#C22354`) used surgically for primary CTA, active tab, selected jersey number, critical conflict badge.
  - Multi-modality conflict alert: `#D97706` (amber)
  - Paid confirmation: `#10B981` (emerald)
- Typography (`next/font/google` in `src/app/layout.tsx`):
  - `Barlow Condensed` (500, 600, 700, 800) via `--font-barlow-condensed` for jersey numbers, score counters, modality titles.
  - `Inter` (400, 500, 600, 700) via `--font-inter` for interface and tables (`tabular-nums`).
- Brand DNA:
  - Compact header with custom SVG shield/crest for Atletica Pesadelo + technical stamp `AAAEFGA // UNB GAMA • ENGENHARIAS`.
  - Subtle pinstripe/mesh texture behind the jersey SVG preview.

## 2. Modalities & Data Model

### 2.1 Configurable Modalities (`src/config/modalidades.ts`)

Initial extensible catalog (8 modalities):
1. `volei-m`: Volei Masculino (`Vôlei Masculino`)
2. `volei-f`: Volei Feminino (`Vôlei Feminino`)
3. `futsal-m`: Futsal Masculino (`Futsal Masculino`)
4. `futsal-f`: Futsal Feminino (`Futsal Feminino`)
5. `basquete-m`: Basquete Masculino (`Basquete Masculino`)
6. `basquete-f`: Basquete Feminino (`Basquete Feminino`)
7. `handebol-m`: Handebol Masculino (`Handebol Masculino`)
8. `handebol-f`: Handebol Feminino (`Handebol Feminino`)

Adding a new modality requires only appending an entry to `MODALIDADES` in `src/config/modalidades.ts`.

### 2.2 Record Schema (`src/types/uniforme.ts`)

```ts
export type TamanhoUniforme = "PP" | "P" | "M" | "G" | "GG" | "XG";
export type SituacaoUniforme = "JA_POSSUI" | "VAI_COMPRAR";
export type StatusPagamento = "NAO_SE_APLICA" | "PENDENTE" | "PAGO";
export type ResolucaoConflito = "NENHUM" | "DUAS_CAMISAS" | "TROCA_PENDENTE";

export interface RegistroUniforme {
  id: string;
  nomeCompleto: string;
  nomeCamisa: string;
  telefone?: string;
  modalidades: ModalidadeId[]; // min length 1
  numero: string; // "00" to "99"
  tamanho: TamanhoUniforme;
  situacao: SituacaoUniforme;
  pagamento: StatusPagamento;
  resolucaoConflito: ResolucaoConflito;
  criadoEm: string; // ISO 8601
}
```

### 2.3 Persistence & API (`src/lib/storage.ts`, `src/lib/registros-repo.ts`, `src/app/api/registros/**`)

- `src/lib/seed-data.ts`: realistic demo records for UnB Gama athletes covering all 8 modalities, all sizes (`PP`..`XG`), all payment states (`NAO_SE_APLICA`, `PENDENTE`, `PAGO`), at least 2 same-modality conflicts, and at least 2 multi-modality conflicts (both single multi-modality record and cross-record normalized-name collision).
- `src/lib/storage.ts`: browser repository persisting in `localStorage` under a versioned key (`pesadelo_uniformes_v1`), synchronized asynchronously with `/api/registros` (GET/POST) and `/api/registros/[id]` (PATCH/DELETE).
- `src/lib/registros-repo.ts`: server-side repository interface (`RegistrosRepository`) with default in-memory implementation initialized from seed data, structured so a Google Sheets adapter can replace it via env config without touching UI components.

## 3. Conflict Detection Engine (`src/lib/conflicts.ts`)

- Name normalization: `normalizeName(name)` trims, collapses whitespace, lowercases, and strips diacritics (NFD).
- Same-modality conflict (`MESMA_MODALIDADE`):
  - For each modality and jersey number `00`..`99`, if 2+ distinct records claim that number in that modality, emit a conflict containing the modality, number, and involved records.
- Multi-modality conflict (`MULTI_MODALIDADE`):
  - Group records by `normalizeName(nomeCompleto)` and gather all modalities + numbers used by that athlete.
  - When an athlete participates in 2+ modalities with the same chosen number `N`, and `N` is free (only held by this athlete) in at least one of their modalities while occupied by at least one *different* athlete in another of their modalities, emit a multi-modality conflict listing:
    - Athlete normalized identity and involved record IDs
    - Number `N`
    - Modalities where `N` is free for them (`modalidadesLivres`)
    - Modalities where `N` is occupied by others (`modalidadesOcupadas` with owner names)
    - Resolution status (`resolvido`: true when all athlete's involved records have `resolucaoConflito === "DUAS_CAMISAS"`).
- Tactical Grid helper (`avaliarNumeroNaGrade`):
  - Given current selected `modalidades` and existing `registros` (and optional `nomeCompleto` to exclude self when editing), classifies every number `00`..`99` as:
    - `LIVRE`: available across all selected modalities
    - `OCUPADO`: occupied in the sole selected modality or in all selected modalities (lists owners + modalities)
    - `CONFLITO_MULTI`: 2+ selected modalities where at least one modality is free and at least one is occupied (lists free modalities + occupied modalities with owners)

## 4. Public Area (Athlete Registration)

- Desktop 2-column layout (`lg:grid-cols-[minmax(0,1fr)_400px]`):
  - Left column:
    - Form inputs: Nome completo, Nome na camisa (uppercase, live preview), Telefone (optional), Modalidades (1+ multi-select buttons), Tamanho (`PP`..`XG`), Situação (`Já tenho camisa` / `Vou comprar`).
    - Tactical Number Board (`00`..`99`, 10x10 grid):
      - Legend showing Livre, Selecionado (`#A91D48`), Conflito Multi-Modalidade (`#D97706`), Ocupado.
      - Hover/focus tooltip showing exact owner(s) and modality for occupied / amber numbers.
      - Selecting an amber multi-modality number displays an explicit amber banner listing free vs occupied modalities (with owner names) and requires either picking another number or checking the confirmation box for buying 2 separate shirts (`resolucaoConflito = "DUAS_CAMISAS"`).
      - Occupied numbers in a single modality (or all selected modalities) cannot be chosen for `"VAI_COMPRAR"` orders; for `"JA_POSSUI"`, selecting an occupied number requires explicit confirmation that the jersey already exists and will enter board conflict review (`resolucaoConflito = "TROCA_PENDENTE"`).
    - Submit persists record, shows inline confirmation receipt with protocol ID, and updates the tactical grid immediately.
  - Right column (sticky):
    - Vector SVG mockup of the back of the Pesadelo jersey on a subtle pinstripe/mesh backdrop.
    - Updates live with `nomeCamisa`, `numero` (`Barlow Condensed`), `tamanho`, `situacao`, and selected modalities summary.

## 5. Restricted Board Area (5 Clicks on Logo)

- Hidden trigger: 5 consecutive clicks on the header logo area (within a 3-second rolling window) opens the login modal `"Área Restrita: Acesso exclusivo para Diretoria"`.
- Auth (`/api/auth`):
  - `POST`: validates `usuario` and `senha` against `process.env.DIRETORIA_USER ?? "pesadelo"` and `process.env.DIRETORIA_PASS ?? "AAAEFGA27"` using `crypto.timingSafeEqual`. Issues HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookie `pesadelo_dir_session`.
  - `GET`: verifies signed session cookie and returns `{ authenticated: boolean, user?: string }`.
  - `DELETE`: clears cookie.
  - Client mirrors session state in `sessionStorage` and validates against `/api/auth`.
- Admin Dashboard:
  - Multi-tab spreadsheet navigation: `Visão Geral`, `Conflitos` (with unresolved counter badge), and 1 tab per modality with athlete count badge.
  - `Conflitos` tab: lists same-modality and multi-modality conflicts separately with 1-click `"Comprar 2 camisas"` resolution and inline `"Editar número"` flow.
  - Filtering & Search: `Todos | Já possui | Pendente | Pago` + text search by name, jersey name, or number.
  - 1-click Payment Confirmation directly on table row (`Confirmar Pago` -> `PAGO`, plus revert option for mistakes).
  - Grade de Confecção: summary matrix of exact piece counts per size (`PP`, `P`, `M`, `G`, `GG`, `XG`, `Total`) strictly for `pagamento === "PAGO"`.
  - Excel Export (`src/lib/excel-export.ts` using `xlsx`): downloads `pesadelo-uniformes-YYYY-MM-DD.xlsx` with 1 sheet per modality + 1 sheet `"Resumo Confecção (Pagos)"`.

## 6. Verification & Acceptance Criteria

- `npx tsc --noEmit` exits 0.
- `npm run lint` exits 0 with zero errors.
- `npm run build` exits 0 (Next.js 16.5.1 Turbopack production build, Vercel-compatible, no deprecated route segment configs under `cacheComponents: true`).
- Adversarial critic review verifies requirements coverage, edge cases, auth safety, conflict detection accuracy, and Next.js 16 compliance.
