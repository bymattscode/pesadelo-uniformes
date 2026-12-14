# Implementation Plan: Gestao de Numeros de Uniforme - Atletica Pesadelo

Spec: `docs/specs/2026-12-13-gestao-uniformes-pesadelo/spec.md`

## Phase A: Dependencies, Styling, Typography & Core Domain

1. Install `xlsx` via `npm install xlsx`.
2. Configure `src/app/layout.tsx` (Portuguese `lang="pt-BR"`, `Barlow_Condensed` + `Inter`, metadata for Atletica Pesadelo) and `src/app/globals.css` (Tailwind v4 `@theme inline` tokens, obsidian `#09090B` background, mesh/pinstripe utility classes, `tabular-nums` helper).
3. Create domain & config modules:
   - `src/config/modalidades.ts`: extensible modality list + helpers.
   - `src/types/uniforme.ts`: strict TypeScript types for records, filters, conflicts.
   - `src/lib/conflicts.ts`: `normalizeName`, `detectarConflitos`, `avaliarNumeroNaGrade`, `calcularGradeConfeccao`.
   - `src/lib/seed-data.ts`: realistic demo records with same-modality and multi-modality conflicts.
   - `src/lib/registros-repo.ts`: server-side repository abstraction prepared for Google Sheets plug-in.
   - `src/lib/storage.ts`: client persistence layer (`localStorage` + `/api/registros` sync).
   - `src/lib/excel-export.ts`: `.xlsx` generator (1 sheet per modality + `Resumo Confecção (Pagos)`).

## Phase B: API Routes (Next.js 16.5 Compatible)

1. `src/lib/auth.ts`: server-only HMAC-SHA256 cookie token sign/verify and timing-safe credential validation.
2. `src/app/api/auth/route.ts`: `GET`, `POST`, `DELETE` handlers using async `cookies()`.
3. `src/app/api/registros/route.ts`: `GET` and `POST` handlers with payload validation.
4. `src/app/api/registros/[id]/route.ts`: `PATCH` and `DELETE` handlers with `await ctx.params`.

## Phase C: UI Components & Shell

1. `src/components/PesadeloCrest.tsx`: crisp custom vector shield SVG for Atletica Pesadelo.
2. `src/components/Header.tsx`: compact kit-room header, 5-click hidden logo trigger, `AAAEFGA // UNB GAMA • ENGENHARIAS` technical stamp, board navigation pills when authenticated.
3. `src/components/JerseyPreview.tsx`: sticky vector SVG back-of-jersey mockup on pinstripe/mesh surface, live Barlow Condensed number, name, size, modality badges, conflict pill.
4. `src/components/TacticalNumberGrid.tsx`: 00..99 matrix with live free/occupied/multi-conflict states, hover/focus owner tooltip, and accessible keyboard navigation.
5. `src/components/AthleteRegistrationView.tsx`: 2-column public registration view combining form, tactical grid, amber multi-modality resolution banner, and sticky jersey preview.
6. `src/components/BoardLoginModal.tsx`: restricted access modal validating via `/api/auth`.
7. `src/components/ProductionGrid.tsx`: "Grade de Confecção" (PP..XG + Total, strictly `PAGO`).
8. `src/components/ConflictsPanel.tsx`: dedicated Conflicts tab with same-modality and multi-modality sections, 1-click "Comprar 2 camisas" and inline number editor.
9. `src/components/AdminDashboard.tsx`: spreadsheet multi-tab navigation (`Visão Geral`, `Conflitos`, 8 modality tabs with counters), quick filters (`Todos | Já possui | Pendente | Pago`), search, 1-click payment confirmation, inline number edit, and `.xlsx` export button.
10. `src/components/UniformesApp.tsx` + `src/app/page.tsx`: top-level client shell coordinating storage sync, auth session, public view, and admin view.

## Phase D: Verification & T2 Critic Gate

1. Run mechanical checks: `npx tsc --noEmit`, `npm run lint`, `npm run build`.
2. Dispatch read-only `critic` subagent (adversarial review prompted to refute claims and verify all spec requirements).
3. Fix any verified findings and re-run build/lint/typecheck.
4. Log T2 gate to `C:\Users\Matheus\.claude\autonomy-gates.jsonl`.
5. Emit mandatory `SPEC-DRIVEN DEVELOP` reconciliation block.
