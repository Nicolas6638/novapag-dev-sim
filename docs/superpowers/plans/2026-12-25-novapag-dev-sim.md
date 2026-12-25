# NovaPag Dev Sim Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **NovaPag Dev Sim**, a static browser-based Python programming game simulating a real tech company (Kanban sprints, squad chat, Tech Lead ticket specs, PR/CI/QA/Code Review, P0 production incidents, strict sprint gating, and career progression across 18 Python tickets) with an extensible multi-track architecture.

**Architecture:** React + TypeScript + Vite static SPA with pure reducer-driven game state (`schemaVersion: 1`, keyed by `trackId`) persisted in `localStorage` with JSON backup export/import. User Python code executes exclusively inside a **module Web Worker** loading **Pyodide `v314.0.7`** (`https://cdn.jsdelivr.net/pyodide/v314.0.7/full/`) and a shared single-source-of-truth Python evaluator (`public/runner/py_evaluator.py`) that performs isolated test execution, `stdout`/`stderr` capture, mutation detection, timing checks, and AST-based code review — verified at build time against all 18 external reference solutions (`verification/solutions/python/`) that are never imported into the client bundle.

**Tech Stack:** Vite, React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), CodeMirror 6 (`@uiw/react-codemirror`, `@codemirror/lang-python`, `@codemirror/theme-one-dark`), `lucide-react`, Vitest, `@testing-library/react`, `jsdom`, `tsx`, Python 3.12 (local ticket verifier), Pyodide `v314.0.7` (browser module Web Worker).

**Spec:** `docs/superpowers/specs/2026-12-25-python-company-game-design.md`

## Global Constraints

- Single-player static browser app; no backend server, no login/accounts, no cloud DB, no multiplayer, no paid/external AI APIs.
- All UI, copy, ticket context, hints, docstrings, error messages, and code review comments in **Brazilian Portuguese (`pt-BR`)**.
- Primary target desktop viewport `>= 1024px`, responsive gracefully on narrower viewports.
- **Strict sprint gating (trava rígida):** next sprint unlocks ONLY when 100% of mandatory tickets in the current sprint (including its P0 incident) reach `production`; **NO** "reveal solution" button, **NO** "skip ticket" button.
- Reference solutions live strictly in `verification/solutions/python/` and must **never** be imported by `src/` or emitted in `dist/`.
- User Python code runs exclusively in an isolated **module Web Worker** (`type: 'module'`) loading Pyodide `v314.0.7` from CDN with a **4000 ms** execution timeout (`worker.terminate()` + automatic respawn), loading/offline error state, and retry button.
- Zero dead buttons/simulators for future tracks (Cibersegurança, System Design, SQL, Redes, DevOps appear only as `Em breve` roadmap cards; only `"code-python"` runner/view is implemented in Phase 1).
- Calm P0 production incidents with visual alert and narrative urgency, **no** punitive countdown timer.
- Persistence uses `localStorage` with `schemaVersion: 1` and `tracks: Record<TrackId, TrackProgressState>`, plus JSON backup export/import and career reset.
- Every one of the 18 tickets must pass automated verification in local Python 3.12 against `public/runner/py_evaluator.py` (all 18 `referenceSolution` pass public tests, hidden QA tests, blocking rules, and earn `Código Limpo`; `starterCode` for `Bugfix`, `Refatoração`, `Performance`, and `Incidente P0` fails its target check before solving).

## Review Focus

1. **Infinite loop / runaway recursion (`while True:`, infinite recursion) in user Python code:** worker terminates at `4000ms`, respawns a clean worker automatically, surfaces a blocking `timeout` CI error in `pt-BR`, and runs the next submission cleanly — pinned in Task 4 (`tests/evaluationAdapter.test.ts` and `pythonRunner` timeout test).
2. **Corrupted or incompatible `localStorage` / imported backup JSON (invalid JSON, missing `schemaVersion`, wrong field types, unknown `trackId`):** fails gracefully with a `pt-BR` error message without throwing or overwriting existing progress — pinned in Task 3 (`tests/persistence.test.ts`).
3. **Input mutation, mutable default arguments, and leftover globals across runs:** `py_evaluator.py` runs each submission in a fresh namespace, deep-copies inputs before calling user code, and detects unexpected mutation when `checkMutation: true` — pinned in Task 2 (`verification/test_evaluator.py`).
4. **Premature sprint unlock or leaked reference solutions:** `stateReducer` ignores `OPEN_TICKET` for locked sprints and `PROMOTE_SPRINT` until every mandatory ticket + P0 incident is in `production`; production `dist/` audit confirms zero `referenceSolution` strings and zero reveal/skip buttons — pinned in Task 3 (`tests/stateReducer.test.ts`) and Task 9 (bundle audit + `tests/App.test.tsx`).
5. **User code calling `input()`, bare `except:`, `SyntaxError`, `ZeroDivisionError`, or returning wrong types (e.g., `list` instead of generator, `float` instead of `int`):** `py_evaluator.py` overrides `input()` to raise a clear `RuntimeError` in `pt-BR`, trims tracebacks to user code lines only, flags bare `except:` as a `Código Limpo` suggestion, and reports wrong types clearly without crashing the evaluator — pinned in Task 2 (`verification/test_evaluator.py`).

---

## File Structure

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css` — build/test config and dark workstation theme tokens.
- `public/runner/py_evaluator.py` — single-source-of-truth Python evaluator (isolated exec, `input()` guard, `stdout`/`stderr` capture, traceback trimming, test runner, AST review rules, performance timing).
- `src/types/domain.ts` — canonical TypeScript types for tracks, sprints, tickets, `ChallengeKind`, `ProgressState` (`schemaVersion: 1`), evaluation results, and chat messages.
- `src/core/challengeRegistry.ts` — registry mapping `ChallengeKind` to active runner/view capabilities.
- `src/core/progressSelectors.ts` — pure selectors for sprint locks (`trava rígida`), incident unlock state, XP/rank calculation, topic mastery, and metrics.
- `src/core/stateReducer.ts` — pure reducer handling all game actions.
- `src/core/persistence.ts` — `localStorage` load/save, `schemaVersion` validation, JSON backup export/import.
- `src/core/squadMessages.ts` — deterministic `#geral`, `#dev-python`, `#incidentes` message derivation (onboarding, planning, lightweight daily, ticket brief, hints, incident alert, sprint review/promotion).
- `src/runtime/pyodide.worker.ts` — module Web Worker loading Pyodide `v314.0.7` and `py_evaluator.py`.
- `src/runtime/pythonRunner.ts` — main-thread client managing worker lifecycle, `requestId` matching, `4000ms` timeout + respawn, and retry on load failure.
- `src/runtime/evaluationAdapter.ts` — translates raw evaluator payload into 4 CI pipeline stages, tier-aware QA bug report redaction (`Estagiário`/`Júnior` vs `Pleno`/`Sênior`), and Helena blocking vs suggestion comments.
- `src/data/tracks/catalog.ts` — active Python track metadata + `coming-soon` roadmap tracks (`security`, `system-design`, `sql-data`, `networking-apis`, `devops-cloud`).
- `src/data/tracks/python/sprint1.ts` .. `sprint4.ts`, `index.ts` — 18 curated tickets (`NP-101`..`NP-404`).
- `verification/solutions/python/NP-101.py` .. `NP-404.py` — reference solutions (never bundled).
- `verification/dump_tickets.ts`, `verification/verify_tickets.py`, `verification/test_evaluator.py` — automated Python verification harness.
- `src/components/*.tsx` — `TopBar`, `SidebarNav`, `KanbanBoard`, `SquadChat`, `CodeEditor`, `ConsolePanel`, `TicketWorkspace`, `CareerAndTracks`, `SprintReviewModal`, `BackupModal`.
- `src/App.tsx`, `src/main.tsx` — root app composition.
- `tests/*.test.ts(x)` — Vitest unit and integration tests.

---

### Task 1: Project Scaffold, Domain Types, and Extensible Track Registry

**Files:**
- Create: `novapag-dev-sim/package.json`
- Create: `novapag-dev-sim/tsconfig.json`
- Create: `novapag-dev-sim/vite.config.ts`
- Create: `novapag-dev-sim/index.html`
- Create: `novapag-dev-sim/src/index.css`
- Create: `novapag-dev-sim/src/types/domain.ts`
- Create: `novapag-dev-sim/src/core/challengeRegistry.ts`
- Create: `novapag-dev-sim/src/data/tracks/catalog.ts`
- Create: `novapag-dev-sim/src/main.tsx`
- Create: `novapag-dev-sim/src/App.tsx` (minimal placeholder for green initial build)
- Test: `novapag-dev-sim/tests/challengeRegistry.test.ts`

**Interfaces:**
- Produces in `src/types/domain.ts`:
  - `TrackId = 'python' | 'security' | 'system-design' | 'sql-data' | 'networking-apis' | 'devops-cloud'`
  - `ChallengeKind = 'code-python' | 'security-audit' | 'architecture-design' | 'sql-query'`
  - `TicketType = 'feature' | 'bugfix' | 'refactor' | 'performance' | 'incident'`
  - `RankTier = 'Estagiário' | 'Júnior' | 'Pleno' | 'Sênior'`
  - `ColumnStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'production'`
  - `PersonaId = 'helena' | 'rafael' | 'camila' | 'diego'`
  - `PersonaDefinition { id: PersonaId; name: string; role: string; initials: string; accent: string }`
  - `TestCaseSpec { id: string; label: string; scenario: string; hidden: boolean; code: string; checkMutation?: boolean; maxDurationMs?: number }`
    *(Note: `code` is a self-contained Python assertion snippet executed with user namespace + helpers `assert_eq(actual, expected, msg='')`, `assert_raises(exc_type, fn, *args, **kwargs)`, `deep_copy(obj)`.)*
  - `ReviewRuleSpec { id: string; severity: 'blocking' | 'suggestion'; message: string; kind: 'require_symbol' | 'require_ast_node' | 'max_nesting' | 'max_function_lines' | 'min_functions' | 'require_type_hints' | 'require_docstring' | 'no_bare_except' | 'no_builtin_shadow' | 'no_mutable_default' | 'prefer_pythonic_hint' | 'custom_check'; target?: string; value?: number | string }`
  - `TicketDefinition { id: string; trackId: TrackId; sprintNumber: 1 | 2 | 3 | 4; tier: RankTier; challengeKind: ChallengeKind; type: TicketType; title: string; topic: string; xp: number; cleanCodeBonusXp: number; businessContext: string; techBrief: string; acceptanceCriteria: string[]; signature: string; starterCode: string; publicTests: TestCaseSpec[]; hiddenTests: TestCaseSpec[]; reviewRules: ReviewRuleSpec[]; hints: [string, string, string]; unlockAfterCompletedCount?: number; stackTrace?: string; incidentAlert?: string }`
  - `SprintDefinition { number: 1 | 2 | 3 | 4; tier: RankTier; title: string; planningMessage: string; reviewMessage: string; promotionMessage: string }`
  - `TrackRoadmapItem { id: TrackId; title: string; squadName: string; description: string; status: 'active' | 'coming-soon'; phaseLabel: string; plannedTopics: string[] }`
  - `TrackDefinition { id: TrackId; title: string; squadName: string; status: 'active'; channels: { id: string; label: string; topic: string }[]; personas: PersonaDefinition[]; sprints: SprintDefinition[]; tickets: TicketDefinition[] }`
  - `RawTestOutcome { id: string; label: string; scenario: string; hidden: boolean; passed: boolean; expected?: string; actual?: string; message?: string; durationMs: number }`
  - `RawReviewFinding { id: string; severity: 'blocking' | 'suggestion'; message: string; line?: number }`
  - `RawEvaluationResponse { requestId: string; status: 'ok' | 'syntax_error' | 'runtime_error' | 'timeout'; stdout: string; stderr: string; traceback?: string; tests: RawTestOutcome[]; findings: RawReviewFinding[]; totalDurationMs: number; timedOut?: boolean }`
  - `PipelineStageStatus = 'idle' | 'running' | 'passed' | 'warning' | 'failed'`
  - `AdaptedEvaluation { mode: 'local' | 'pr'; status: RawEvaluationResponse['status']; stdout: string; stderr: string; traceback?: string; localTests: RawTestOutcome[]; qaTests: RawTestOutcome[]; blockingComments: RawReviewFinding[]; suggestionComments: RawReviewFinding[]; cleanCodeEligible: boolean; approved: boolean; pipeline: { lint: PipelineStageStatus; unit: PipelineStageStatus; qa: PipelineStageStatus; review: PipelineStageStatus }; totalDurationMs: number }`
  - `TicketProgress { status: ColumnStatus; draftCode: string; hintsUsed: number; prAttempts: number; completedAt?: string; cleanCodeEarned: boolean; firstTryApproved: boolean; lastEvaluation?: AdaptedEvaluation }`
  - `TrackProgressState { currentSprint: 1 | 2 | 3 | 4; sprintReviewsSeen: number[]; ticketProgress: Record<string, TicketProgress>; incidentAlertedSprints: number[]; dailyDismissedKey?: string }`
  - `GameState { schemaVersion: 1; activeTrackId: TrackId; activeView: 'board' | 'chat' | 'workspace' | 'career'; activeChannelId: string; selectedTicketId: string | null; tracks: Record<TrackId, TrackProgressState>; pendingSprintReview: (1 | 2 | 3 | 4) | null; lastSavedAt: string }`
- Produces in `src/core/challengeRegistry.ts`:
  - `getChallengeHandler(kind: ChallengeKind): { kind: ChallengeKind; label: string; available: boolean }`
  - `isChallengeKindAvailable(kind: ChallengeKind): boolean`
- Produces in `src/data/tracks/catalog.ts`:
  - `TRACK_ROADMAP: TrackRoadmapItem[]` (containing `'python'` active + 5 `'coming-soon'` tracks: `security`, `system-design`, `sql-data`, `networking-apis`, `devops-cloud`).

- [ ] **Step 1: Initialize npm project and install dependencies inside `novapag-dev-sim/`**

Initialize `git init`, create `package.json` with scripts (`dev`, `build`, `preview`, `test: "vitest run"`, `verify:tickets: "tsx verification/dump_tickets.ts | python3 verification/verify_tickets.py"`, `verify:evaluator: "python3 -m unittest verification/test_evaluator.py -v"`), and install `react`, `react-dom`, `lucide-react`, `@uiw/react-codemirror`, `@codemirror/lang-python`, `@codemirror/theme-one-dark`, plus devDependencies `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `tsx`.
Configure `vite.config.ts` with `worker: { format: 'es' }` and Vitest `environment: 'jsdom'`. Configure `index.html` with `lang="pt-BR"`, title `NovaPag Dev Sim`, and dark background class.

- [ ] **Step 2: Write the failing test `novapag-dev-sim/tests/challengeRegistry.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { getChallengeHandler, isChallengeKindAvailable } from '../src/core/challengeRegistry';
import { TRACK_ROADMAP } from '../src/data/tracks/catalog';

describe('challengeRegistry & catalog', () => {
  it('enables only code-python in Phase 1', () => {
    expect(isChallengeKindAvailable('code-python')).toBe(true);
    expect(getChallengeHandler('code-python').label).toBe('Python');
    expect(isChallengeKindAvailable('security-audit')).toBe(false);
    expect(isChallengeKindAvailable('architecture-design')).toBe(false);
    expect(isChallengeKindAvailable('sql-query')).toBe(false);
  });

  it('lists Python active and security/system-design roadmap tracks as coming-soon', () => {
    expect(TRACK_ROADMAP.find((t) => t.id === 'python')?.status).toBe('active');
    expect(TRACK_ROADMAP.find((t) => t.id === 'security')?.status).toBe('coming-soon');
    expect(TRACK_ROADMAP.find((t) => t.id === 'system-design')?.status).toBe('coming-soon');
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- tests/challengeRegistry.test.ts` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: FAIL — missing module `../src/core/challengeRegistry`

- [ ] **Step 4: Implement `src/types/domain.ts`, `src/core/challengeRegistry.ts`, `src/data/tracks/catalog.ts`, `src/index.css`, `src/main.tsx`, and placeholder `src/App.tsx`**

Use the exact types listed under Interfaces. In `src/index.css`, import Tailwind v4 and define calm dark developer workstation CSS custom properties (slate/zinc backgrounds `#0d1117`, `#161b22`, `#1f2630`, crisp borders `#30363d`, indigo/emerald/amber/rose accents, `JetBrains Mono`/`ui-monospace` font stack for code).

- [ ] **Step 5: Run test and build check**

Run: `npm test -- tests/challengeRegistry.test.ts && npx tsc --noEmit` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: PASS (2 tests passed, 0 TS errors)

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold novapag-dev-sim and define multi-track domain contracts"
```

---

### Task 2: Shared Python Evaluator & AST Code Reviewer

**Files:**
- Create: `novapag-dev-sim/public/runner/py_evaluator.py`
- Test: `novapag-dev-sim/verification/test_evaluator.py`

**Interfaces:**
- Produces in `public/runner/py_evaluator.py`:
  - `evaluate_submission(payload: dict) -> dict`
  - Payload input keys: `requestId: str`, `code: str`, `tests: list[dict]`, `mode: "local" | "pr"`, `reviewRules: list[dict]`
  - Return keys matching `RawEvaluationResponse`: `requestId`, `status` (`"ok" | "syntax_error" | "runtime_error" | "timeout"`), `stdout`, `stderr`, `traceback`, `tests` (list of `RawTestOutcome`), `findings` (list of `RawReviewFinding`), `totalDurationMs`.
  - Helper functions injected into each test's isolated execution scope: `assert_eq(actual, expected, msg="")`, `assert_raises(exc_type, fn, *args, **kwargs)`, `deep_copy(value)`.
  - Safe `input()` override raising `RuntimeError("input() não está disponível neste ambiente. Use os parâmetros da função.")`.
  - `run_json(payload_json: str) -> str` convenience entry point for Pyodide worker serialization.

- [ ] **Step 1: Write failing tests in `novapag-dev-sim/verification/test_evaluator.py`**

Include tests covering:
- `test_runs_public_test_and_captures_stdout` (valid function returns expected value and `print("oi")` appears in `stdout`).
- `test_handles_syntax_error_cleanly` (returns `status == "syntax_error"` with `traceback` referencing `<solucao.py>`).
- `test_trims_traceback_to_user_lines_on_zero_division` (`1 / 0` inside user code produces `runtime_error` or failing test without internal evaluator frames).
- `test_input_builtin_raises_friendly_ptbr_error` (calling `input()` fails with message containing `"input() não está disponível"`).
- `test_isolates_namespace_between_runs` (global variable defined in run 1 does not exist in run 2).
- `test_detects_input_mutation_via_deep_copy` (function mutating caller list fails test with `checkMutation` helper assertion and message explaining mutation).
- `test_ast_blocking_and_suggestion_rules`:
  - `require_symbol` fails when missing;
  - `require_ast_node` detects `"Yield"` for generators;
  - `max_nesting` flags deeply nested `if`/`for` blocks;
  - `min_functions` enforces helper decomposition;
  - `max_function_lines` enforces smaller functions;
  - `require_type_hints` and `require_docstring` emit `suggestion` (or `blocking` if configured);
  - `no_bare_except`, `no_builtin_shadow`, and `no_mutable_default` catch `except:`, `list = []`, and `def f(x, acc=[]):`;
  - valid Python code with hints, docstrings, and clean helpers produces `findings == []`.
- `test_type_mismatch_reports_int_vs_float_clearly` (`assert_eq(10.0, 10)` or `assert_eq([1], (1,))` fails with explicit type mismatch when `strict_type` or exact type differs for `int`/`float`/`bool`/`list`/`tuple` — wait: keep `assert_eq` checking `type(actual) is type(expected)` for `bool` vs `int` and `list` vs `tuple`, while `assert_eq(10.0, 10)` flags float vs int only when caller passes `strict_type=True` or compare exact types!).
- `test_max_duration_ms_flags_slow_test` (sleeping/looping past `maxDurationMs` fails that test with timeout/performance message).

- [ ] **Step 2: Run Python tests to verify they fail**

Run: `python3 -m unittest verification/test_evaluator.py -v` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: FAIL — `ModuleNotFoundError` / missing `public/runner/py_evaluator.py`

- [ ] **Step 3: Implement `novapag-dev-sim/public/runner/py_evaluator.py`**

Standard-library-only Python (`ast`, `copy`, `io`, `json`, `sys`, `time`, `traceback`, `contextlib`). Compile user code with virtual filename `<solucao.py>`. Execute each test in `tests` with its own isolated copy of the user namespace bindings (freshly exec'd per test only if mutable module state exists, OR exec module once per run and rely on `deep_copy` + `no_mutable_default` — re-executing cleanly or isolating mutable calls ensures zero cross-test leakage!). Run `ast` rules in `mode == "pr"` (and syntax/symbol checks in both modes). Remember `bool` is a subclass of `int` in Python, so `assert_eq` must reject `True == 1` mismatch explicitly.

- [ ] **Step 4: Run Python tests to verify they pass**

Run: `python3 -m unittest verification/test_evaluator.py -v` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: PASS (all tests OK)

- [ ] **Step 5: Commit**

```bash
git add public/runner/py_evaluator.py verification/test_evaluator.py
git commit -m "feat: add isolated Python evaluator and AST code review engine"
```

---

### Task 3: Game State Reducer, Selectors, Persistence, and Squad Messages

**Files:**
- Create: `novapag-dev-sim/src/core/progressSelectors.ts`
- Create: `novapag-dev-sim/src/core/stateReducer.ts`
- Create: `novapag-dev-sim/src/core/persistence.ts`
- Create: `novapag-dev-sim/src/core/squadMessages.ts`
- Test: `novapag-dev-sim/tests/stateReducer.test.ts`
- Test: `novapag-dev-sim/tests/persistence.test.ts`

**Interfaces:**
- Consumes: `src/types/domain.ts`, `src/data/tracks/catalog.ts`
- Produces in `src/core/progressSelectors.ts`:
  - `isTicketUnlocked(ticket: TicketDefinition, progress: TrackProgressState, sprintTickets: TicketDefinition[]): boolean`
  - `isSprintUnlocked(sprintNumber: 1 | 2 | 3 | 4, progress: TrackProgressState): boolean`
  - `isSprintComplete(sprintNumber: 1 | 2 | 3 | 4, track: TrackDefinition, progress: TrackProgressState): boolean`
  - `computeTrackStats(track: TrackDefinition, progress: TrackProgressState): { totalXp: number; rank: RankTier; completedCount: number; totalCount: number; cleanCodeCount: number; firstTryCount: number; incidentsResolved: number; topicsMastered: string[] }`
  - `getActiveIncident(track: TrackDefinition, progress: TrackProgressState): TicketDefinition | null`
- Produces in `src/core/stateReducer.ts`:
  - `GameAction` discriminated union:
    - `{ type: 'SET_VIEW'; view: GameState['activeView'] }`
    - `{ type: 'SET_CHANNEL'; channelId: string }`
    - `{ type: 'OPEN_TICKET'; ticketId: string }`
    - `{ type: 'UPDATE_DRAFT'; ticketId: string; code: string }`
    - `{ type: 'RESET_DRAFT'; ticketId: string }`
    - `{ type: 'REQUEST_HINT'; ticketId: string }`
    - `{ type: 'RECORD_EVALUATION'; ticketId: string; evaluation: AdaptedEvaluation }`
    - `{ type: 'MERGE_AND_DEPLOY'; ticketId: string }`
    - `{ type: 'DISMISS_DAILY' }`
    - `{ type: 'CLOSE_SPRINT_REVIEW' }`
    - `{ type: 'IMPORT_STATE'; state: GameState }`
    - `{ type: 'RESET_CAREER' }`
  - `createInitialState(track: TrackDefinition): GameState`
  - `createGameReducer(track: TrackDefinition): (state: GameState, action: GameAction) => GameState`
- Produces in `src/core/persistence.ts`:
  - `STORAGE_KEY = 'novapag-dev-sim:state'`
  - `loadGameState(track: TrackDefinition, storage?: Storage): { state: GameState; warning?: string }`
  - `saveGameState(state: GameState, storage?: Storage): void`
  - `exportStateJson(state: GameState): string`
  - `importStateJson(raw: string, track: TrackDefinition): { ok: true; state: GameState } | { ok: false; error: string }`
- Produces in `src/core/squadMessages.ts`:
  - `interface ChatMessage { id: string; channelId: string; personaId: PersonaId; timestampLabel: string; kind: 'onboarding' | 'planning' | 'daily' | 'brief' | 'hint' | 'incident' | 'review' | 'deploy' | 'promotion'; text: string; ticketId?: string; codeBlock?: string }`
  - `buildChannelMessages(track: TrackDefinition, progress: TrackProgressState): ChatMessage[]`

- [ ] **Step 1: Write failing tests in `tests/stateReducer.test.ts` and `tests/persistence.test.ts`**

`tests/stateReducer.test.ts` asserts:
- Opening a ticket from a locked sprint (e.g., Sprint 2 when Sprint 1 is incomplete) is a no-op (state unchanged).
- Opening a normal Sprint 1 ticket transitions its status from `todo` to `in_progress`, selects it, and switches view to `'workspace'`.
- P0 incident (`unlockAfterCompletedCount: 3`) stays locked (`backlog`) until 3 normal Sprint 1 tickets are in `production`, then unlocks to `todo` and triggers `incidentAlertedSprints`.
- `REQUEST_HINT` caps strictly at `3` (`hintsUsed` never exceeds 3; no action exists to reveal solution or skip ticket).
- `RECORD_EVALUATION` in `'pr'` mode moves ticket to `in_review` and increments `prAttempts`.
- `MERGE_AND_DEPLOY` is rejected if `lastEvaluation` is not approved PR (`mode !== 'pr' || !approved`).
- When approved PR is merged, ticket moves to `production`; `firstTryApproved` is true only if `prAttempts === 1`; `cleanCodeEarned` tracks `cleanCodeEligible` and can be upgraded on a later clean PR re-submission without losing previously earned `firstTryApproved` or double-counting XP.
- Completing all mandatory tickets of Sprint 1 (including the P0 incident) promotes `currentSprint` to `2` and sets `pendingSprintReview: 1`; closing Sprint 1 with even 1 ticket unfinished keeps `currentSprint: 1`.
- No action unlocks Sprint 2 without completing the incident.

`tests/persistence.test.ts` asserts:
- `exportStateJson` → `importStateJson` round-trips cleanly preserving `schemaVersion: 1`, `tracks.python.ticketProgress`, drafts, and XP.
- Invalid JSON string returns `{ ok: false, error }` in `pt-BR`.
- Missing or unsupported `schemaVersion` returns `{ ok: false, error }`.
- Unknown `trackId` returns `{ ok: false, error }`.
- Corrupted `localStorage` entry causes `loadGameState` to return fresh initial state + non-empty `pt-BR` `warning` without throwing.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/stateReducer.test.ts tests/persistence.test.ts` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: FAIL — missing modules

- [ ] **Step 3: Implement `progressSelectors.ts`, `stateReducer.ts`, `persistence.ts`, and `squadMessages.ts`**

Use a small fixture-friendly design so `createGameReducer(track)` works identically with any mock `TrackDefinition` in unit tests and with `pythonTrack` in production. Ensure `xp` and `cleanCodeBonusXp` are computed deterministically from ticket definitions in `computeTrackStats` (never stored redundantly where re-merging could double-count).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/stateReducer.test.ts tests/persistence.test.ts` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/core/progressSelectors.ts src/core/stateReducer.ts src/core/persistence.ts src/core/squadMessages.ts tests/stateReducer.test.ts tests/persistence.test.ts
git commit -m "feat: add strict-gated game reducer, selectors, persistence, and squad messages"
```

---

### Task 4: Pyodide Module Worker, Timeout Client, and Evaluation Adapter

**Files:**
- Create: `novapag-dev-sim/src/runtime/pyodide.worker.ts`
- Create: `novapag-dev-sim/src/runtime/pythonRunner.ts`
- Create: `novapag-dev-sim/src/runtime/evaluationAdapter.ts`
- Test: `novapag-dev-sim/tests/evaluationAdapter.test.ts`

**Interfaces:**
- Produces in `src/runtime/evaluationAdapter.ts`:
  - `adaptEvaluation(raw: RawEvaluationResponse, mode: 'local' | 'pr', tier: RankTier): AdaptedEvaluation`
  - `buildTimeoutResponse(requestId: string, timeoutMs: number): RawEvaluationResponse`
  - Tier redaction rule: for `Estagiário` and `Júnior`, failed hidden QA tests keep `expected` and `actual` verbatim; for `Pleno` and `Sênior`, failed hidden QA tests keep `scenario` and a brief sanitized `message` while omitting full raw `expected` dumps (unless no scenario exists).
- Produces in `src/runtime/pythonRunner.ts`:
  - `type EngineStatus = 'idle' | 'loading' | 'ready' | 'error'`
  - `interface PythonRunnerClient { init(): Promise<void>; run(req: { code: string; tests: TestCaseSpec[]; mode: 'local' | 'pr'; reviewRules: ReviewRuleSpec[]; timeoutMs?: number }): Promise<RawEvaluationResponse>; dispose(): void }`
  - `createPythonRunner(options?: { timeoutMs?: number; onStatusChange?: (status: EngineStatus, message?: string) => void; workerFactory?: () => Worker }): PythonRunnerClient`
  - Default `timeoutMs = 4000`. On timeout, calls `worker.terminate()`, emits status `'loading'` -> `'ready'` after spawning a fresh worker, and resolves with `buildTimeoutResponse(...)`.
- Produces in `src/runtime/pyodide.worker.ts`:
  - Module Web Worker importing `loadPyodide` from `https://cdn.jsdelivr.net/pyodide/v314.0.7/full/pyodide.mjs` with `/* @vite-ignore */`, fetching `./runner/py_evaluator.py` (resolved relative to base URL passed in `init` message so subpaths work!), caching it in Pyodide globals, and invoking `run_json(...)` per request.

- [ ] **Step 1: Write failing tests in `tests/evaluationAdapter.test.ts`**

Cover:
- Local mode populates `localTests`, keeps `approved: false`, and leaves pipeline `'idle'`.
- PR mode with all passing tests and zero blocking findings marks `approved: true`, `cleanCodeEligible: true` (when `suggestionComments.length === 0`), and all 4 pipeline stages `'passed'`.
- PR mode with passing tests and 1 suggestion marks `approved: true`, `cleanCodeEligible: false`, and `pipeline.review: 'warning'`.
- PR mode with hidden QA failure on `Estagiário` preserves `expected`/`actual` details; on `Sênior` redacts full raw `expected`/`actual` while keeping `scenario`.
- PR mode with `status: 'timeout'` (`buildTimeoutResponse`) produces blocking comment mentioning loop infinito/timeout and sets `approved: false`.
- `createPythonRunner` with a fake `workerFactory` verifies:
  - Hanging worker triggers `terminate()` after configured timeout (`50ms` in test), spawns a replacement worker, and resolves with `status: 'timeout'`.
  - Next request after timeout succeeds cleanly on the replacement worker.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/evaluationAdapter.test.ts` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: FAIL — missing modules

- [ ] **Step 3: Implement `evaluationAdapter.ts`, `pythonRunner.ts`, and `pyodide.worker.ts`**

Keep `pyodide.worker.ts` clean and defensive: never send raw `PyProxy` across `postMessage` — return JSON string from Python `run_json(...)` and `JSON.parse` in JS! Pass `evaluatorUrl` (`new URL(`${import.meta.env.BASE_URL}runner/py_evaluator.py`, window.location.origin).href`) inside the `{ type: 'init', evaluatorUrl }` message.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/evaluationAdapter.test.ts` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/runtime/pyodide.worker.ts src/runtime/pythonRunner.ts src/runtime/evaluationAdapter.ts tests/evaluationAdapter.test.ts
git commit -m "feat: add Pyodide module worker client with timeout respawn and evaluation adapter"
```

---

### Task 5: Curriculum Sprints 1 & 2 (`NP-101`..`NP-205`) + Ticket Verification Harness

**Files:**
- Create: `novapag-dev-sim/src/data/tracks/python/sprint1.ts`
- Create: `novapag-dev-sim/src/data/tracks/python/sprint2.ts`
- Create: `novapag-dev-sim/verification/solutions/python/NP-101.py` .. `NP-205.py` (10 files)
- Create: `novapag-dev-sim/verification/dump_tickets.ts`
- Create: `novapag-dev-sim/verification/verify_tickets.py`

**Interfaces:**
- Produces:
  - `SPRINT_1_DEFINITION: SprintDefinition`, `SPRINT_1_TICKETS: TicketDefinition[]` (`NP-101`..`NP-105`)
  - `SPRINT_2_DEFINITION: SprintDefinition`, `SPRINT_2_TICKETS: TicketDefinition[]` (`NP-201`..`NP-205`)
  - `verification/dump_tickets.ts` outputs JSON array of tickets loaded from `sprint1.ts`..`sprint4.ts` (supporting optional partial load before Task 6 finishes via dynamic check or updating the import list in Task 6).
  - `verification/verify_tickets.py` reads JSON from stdin, checks every ticket against `verification/solutions/python/<ID>.py` using `public/runner/py_evaluator.py`:
    - Reference solution must achieve `status == "ok"`, 100% public & hidden tests passing, zero blocking findings, and zero suggestion findings (`Código Limpo` achievable!).
    - For `type` in `('bugfix', 'refactor', 'performance', 'incident')`, `starterCode` must fail at least one test or blocking review rule!

**Exact tickets (all copy in `pt-BR`, NovaPag context):**
- **Sprint 1 — Estagiário** (`unlockAfterCompletedCount: 3` on `NP-105`):
  - `NP-101` (`feature`, `calcular_desconto(valor: float, cupom: str | None = None) -> float`): variables, `if/elif/else`, floor `0.0`, cap at 40%.
  - `NP-102` (`feature`, `formatar_documento(doc: str) -> str`): strip non-digits, format CPF (`000.000.000-00`) or CNPJ (`00.000.000/0000-00`), raise `ValueError` for invalid length or repeated-digit dummy docs.
  - `NP-103` (`feature`, `resumo_vendas(valores: list[float]) -> dict`): total, média (2 decimals), maior, menor, empty list returns zeros/`None` safely.
  - `NP-104` (`bugfix`, `agrupar_por_categoria(vendas: list[dict]) -> dict`): starter overwrites dict key / hits `KeyError` and crashes on missing amount.
  - `NP-105` (`incident`, `dividir_parcelas(total_reais: float, parcelas: int) -> list[float]`): P0 alert with stack trace (`ZeroDivisionError` + lost cents). Convert to integer cents safely and distribute remainder across first installments; reject `parcelas <= 0` or negative total with `ValueError`.
- **Sprint 2 — Júnior** (`unlockAfterCompletedCount: 3` on `NP-205`):
  - `NP-201` (`feature`, `validar_transacoes(transacoes: list[dict]) -> dict`): comprehensions + payload validation returning `validas` and `rejeitadas` (with motivo).
  - `NP-202` (`bugfix`, `aplicar_cupom(itens: list[dict], percentual: float, historico: list | None = None) -> tuple[list[dict], list[str]]`): starter uses mutable default `historico=[]` AND mutates caller item dicts in place (`checkMutation: true`).
  - `NP-203` (`feature`, `parsear_log_pagamento(linhas: list[str]) -> dict`): pipe-delimited logs with ISO `datetime`, specific `try/except`, ignoring malformed lines while counting `ignoradas`.
  - `NP-204` (`feature`, `conciliar_extratos(interno: list[dict], banco: list[dict]) -> dict`): `set` ops identifying `somente_interno`, `somente_banco`, `divergentes`, `duplicados_interno`.
  - `NP-205` (`incident`, `calcular_taxa_progressiva(valor: float) -> float`): P0 off-by-one bug at tier boundaries causing wrong fee charges in production.

- [ ] **Step 1: Write `verification/dump_tickets.ts` and `verification/verify_tickets.py` first**

Make `verify_tickets.py` exit non-zero and print exact failing ticket ID, test label, or review finding whenever a reference solution fails or a broken starter unexpectedly passes.

- [ ] **Step 2: Run verifier before authoring tickets to confirm failure**

Run: `npm run verify:tickets` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: FAIL — missing `sprint1.ts` / `sprint2.ts`

- [ ] **Step 3: Author `sprint1.ts`, `sprint2.ts`, and `verification/solutions/python/NP-101.py`..`NP-205.py`**

Each ticket includes rich `pt-BR` business context (Rafael), crisp technical brief (Helena), acceptance criteria, realistic starter code, public + hidden QA edge-case tests, fair AST rules (no brittle regexes; include `require_docstring`, `require_type_hints`, `no_bare_except`, `no_builtin_shadow`, `no_mutable_default` as `suggestion`s for `Código Limpo`), and **3 graduated hints** (1: concept/direction, 2: structure/edge case, 3: pseudocode — never full Python code).

- [ ] **Step 4: Run `npm run verify:tickets` on Sprints 1 & 2**

Run: `npm run verify:tickets` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: PASS — `10/10 tickets verified (reference passed + clean code; broken starters failed)`

- [ ] **Step 5: Commit**

```bash
git add src/data/tracks/python/sprint1.ts src/data/tracks/python/sprint2.ts verification/solutions/python/NP-1*.py verification/solutions/python/NP-2*.py verification/dump_tickets.ts verification/verify_tickets.py
git commit -m "feat: add Python sprints 1-2 (10 tickets) and automated ticket verifier"
```

---

### Task 6: Curriculum Sprints 3 & 4 (`NP-301`..`NP-404`) and Python Track Export

**Files:**
- Create: `novapag-dev-sim/src/data/tracks/python/sprint3.ts`
- Create: `novapag-dev-sim/src/data/tracks/python/sprint4.ts`
- Create: `novapag-dev-sim/src/data/tracks/python/index.ts`
- Create: `novapag-dev-sim/verification/solutions/python/NP-301.py` .. `NP-404.py` (8 files)
- Modify: `novapag-dev-sim/verification/dump_tickets.ts` (dump all 18 tickets via `pythonTrack.tickets`)

**Interfaces:**
- Produces in `src/data/tracks/python/index.ts`:
  - `PYTHON_PERSONAS: PersonaDefinition[]` (`helena`, `rafael`, `camila`, `diego`)
  - `pythonTrack: TrackDefinition` (4 sprints, 18 tickets, channels `#geral`, `#dev-python`, `#incidentes`)

**Exact tickets:**
- **Sprint 3 — Pleno** (`unlockAfterCompletedCount: 2` on `NP-304`):
  - `NP-301` (`feature`, `SaldoInsuficienteError` + `CarteiraDigital`): `@dataclass`/class, non-negative invariants, custom exception, immutable history view (returning copies/tuple so mutating returned list cannot corrupt wallet state).
  - `NP-302` (`refactor`, `motor_antifraude(transacao: dict) -> dict`): starter passes ALL functional tests, but fails `blocking` AST rules (`min_functions: 3`, `max_nesting: 2`, `max_function_lines: 25`).
  - `NP-303` (`feature`, `FilaPrioridadeEventos`): `heapq`-backed priority queue with FIFO tie-breaker (`(prioridade, seq, evento)`), clean handling of empty pop.
  - `NP-304` (`incident`, `resolver_dependencias_deploy(servicos: dict[str, list[str]]) -> list[str]`): P0 deploy outage; starter loops forever or breaks on diamond deps/cycles. Topological sort (Kahn or DFS) raising `ValueError` on cycles and handling unknown deps.
- **Sprint 4 — Sênior** (`unlockAfterCompletedCount: 2` on `NP-404`):
  - `NP-401` (`feature`, `retry_com_backoff(tentativas=3, atraso_base=1.0, excecoes=(Exception,), sleep_fn=time.sleep)`): parameterized decorator preserving `__name__`/`__doc__` via `functools.wraps`, testing backoff delays via injected `sleep_fn` (zero real sleeping!).
  - `NP-402` (`feature`, `leitor_lotes_stream(linhas, tamanho_lote, filtro=None)`): generator using `yield` (`require_ast_node: 'Yield'`), tested with an infinite/large iterator consumer (`next(...)` takes only first batch without consuming whole stream!).
  - `NP-403` (`performance`, `detectar_fraude_duplicada(eventos: list[dict], janela_segundos: int) -> list[str]`): starter uses $O(n^2)$ nested loop; scale test with calibrated payload (e.g. `15000`–`25000` events and generous `maxDurationMs` calibrated for Pyodide WASM so $O(n^2)$ reliably exceeds budget while $O(n)$ sliding window/hash map finishes well under `300ms`!).
  - `NP-404` (`incident`, `RateLimiterLRU(limite_req: int, janela_segundos: int, capacidade_clientes: int)`): P0 spike incident using `OrderedDict` + deque/counter window in $O(1)$ amortized per `permitir(cliente_id, timestamp)` with LRU eviction when exceeding `capacidade_clientes` and starter failing under eviction/burst regression tests.

- [ ] **Step 1: Author `sprint3.ts`, `sprint4.ts`, `index.ts`, and `verification/solutions/python/NP-301.py`..`NP-404.py`**

Calibrate `NP-403` input size so `starterCode` takes well over `maxDurationMs` in CPython 3.12 (e.g., `n = 12000`, `maxDurationMs = 500`, where $O(n^2)$ does ~72M pairs and takes multiple seconds while $O(n)$ finishes in ~15ms — safe even with Pyodide's ~3–5x WASM overhead!). Verify `NP-302` starter passes all public & hidden functional tests yet fails AST blocking rules.

- [ ] **Step 2: Update `verification/dump_tickets.ts` to import `pythonTrack` from `src/data/tracks/python/index.ts`**

- [ ] **Step 3: Run `npm run verify:tickets` and `npm run verify:evaluator`**

Run: `npm run verify:evaluator && npm run verify:tickets` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: PASS — all evaluator unit tests pass AND `18/18 tickets verified`!

- [ ] **Step 4: Commit**

```bash
git add src/data/tracks/python/sprint3.ts src/data/tracks/python/sprint4.ts src/data/tracks/python/index.ts verification/dump_tickets.ts verification/solutions/python/NP-3*.py verification/solutions/python/NP-4*.py
git commit -m "feat: complete Python sprints 3-4 (18/18 verified tickets)"
```

---

### Task 7: Workstation Shell (`TopBar`, `SidebarNav`, `KanbanBoard`, `SquadChat`, `BackupModal`)

**Files:**
- Create: `novapag-dev-sim/src/components/TopBar.tsx`
- Create: `novapag-dev-sim/src/components/SidebarNav.tsx`
- Create: `novapag-dev-sim/src/components/KanbanBoard.tsx`
- Create: `novapag-dev-sim/src/components/SquadChat.tsx`
- Create: `novapag-dev-sim/src/components/BackupModal.tsx`

**Interfaces:**
- Consumes: `src/types/domain.ts`, `src/core/progressSelectors.ts`, `src/core/squadMessages.ts`, `EngineStatus` from `src/runtime/pythonRunner.ts`
- Produces:
  - `TopBar`: props `{ trackTitle, sprintNumber, rank, totalXp, activeIncident, engineStatus, onRetryEngine, onOpenBackup, onOpenIncident }`
  - `SidebarNav`: props `{ activeView, activeIncident, onSelectView }`
  - `KanbanBoard`: props `{ track, progress, onOpenTicket }` — renders 5 columns (`Backlog`, `A Fazer`, `Em Progresso`, `Em Review / CI`, `Em Produção`), sprint selector/lock badges (`trava rígida` message explaining all mandatory tickets + P0 incident must reach `Em Produção`), pinned P0 incident card when active, XP + `Código Limpo` star indicator per card.
  - `SquadChat`: props `{ track, messages, activeChannelId, showDailyBanner, onSelectChannel, onDismissDaily, onOpenTicket }` — channels `#geral`, `#dev-python`, `#incidentes`; styled author badges with persona colors; clickable ticket chips; code/stack trace blocks in `#incidentes`.
  - `BackupModal`: props `{ open, onClose, onExport, onImport, onResetCareer }` — download JSON file, paste/upload JSON import with `pt-BR` error banner, and two-step confirmation for resetting career.

- [ ] **Step 1: Implement `TopBar.tsx`, `SidebarNav.tsx`, `KanbanBoard.tsx`, `SquadChat.tsx`, and `BackupModal.tsx`**

Match dark developer-workstation aesthetic (`#0d1117` canvas, `#161b22` panels, crisp `1px` borders `#30363d`, clear contrast, `lucide-react` icons, Brazilian Portuguese labels). Never render any reveal/skip button or dead buttons for future tracks. Handle Pyodide error state with a visible `Tentar novamente` button inside `TopBar`.

- [ ] **Step 2: Run TypeScript type check**

Run: `npx tsc --noEmit` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: exit 0 (no errors)

- [ ] **Step 3: Commit**

```bash
git add src/components/TopBar.tsx src/components/SidebarNav.tsx src/components/KanbanBoard.tsx src/components/SquadChat.tsx src/components/BackupModal.tsx
git commit -m "feat: build workstation shell, Kanban board, squad chat, and backup modal"
```

---

### Task 8: Ticket Workspace, CodeMirror Editor, CI/PR Console, Career/Roadmap, and `App.tsx`

**Files:**
- Create: `novapag-dev-sim/src/components/CodeEditor.tsx`
- Create: `novapag-dev-sim/src/components/ConsolePanel.tsx`
- Create: `novapag-dev-sim/src/components/TicketWorkspace.tsx`
- Create: `novapag-dev-sim/src/components/CareerAndTracks.tsx`
- Create: `novapag-dev-sim/src/components/SprintReviewModal.tsx`
- Modify: `novapag-dev-sim/src/App.tsx`
- Modify: `novapag-dev-sim/src/main.tsx`

**Interfaces:**
- Consumes: all core modules, `pythonRunner`, `evaluationAdapter`, `pythonTrack`, `TRACK_ROADMAP`, Task 7 components
- Produces:
  - `CodeEditor`: wraps `@uiw/react-codemirror` with `python()`, `oneDark`, 4-space tab indentation, `Ctrl+Enter` / `Cmd+Enter` callback (`onRunLocal`).
  - `ConsolePanel`: 3 tabs (`Testes Locais`, `Pull Request / Review`, `Dicas`); renders 4-stage animated CI pipeline (`Lint / AST`, `Testes Unitários`, `QA — Camila`, `Code Review — Helena`), `stdout`/`stderr`/trimmed traceback, blocking vs suggestion comments, **Merge & Deploy** button strictly enabled only when `mode === 'pr' && approved && ticketStatus !== 'production'` (or allow re-submit for `Código Limpo` star if already in `production` without `cleanCodeEarned`!).
  - `TicketWorkspace`: split view (`>=1024px` side-by-side, stacks on narrower screens); left pane with Rafael context, Helena contract/signature/acceptance criteria, incident stack trace (if P0), public examples, and `Pedir dica` (`1/3`, `2/3`, `3/3` — NO reveal/skip controls); right pane with `CodeEditor`, `Rodar Testes`, `Abrir PR`, `Restaurar código inicial`, autosave indicator, and `ConsolePanel`.
  - `CareerAndTracks`: career ladder (`Estagiário → Júnior → Pleno → Sênior`), metrics (`Tickets Entregues`, `Aprovações de 1ª`, `Incidentes Resolvidos`, `Estrelas Código Limpo`), mastered Python topics, sprint history, and `Outras Trilhas da NovaPag (Em breve)` roadmap section rendering `TRACK_ROADMAP` cleanly.
  - `SprintReviewModal`: opens automatically when `state.pendingSprintReview !== null`; displays Sprint summary, Rafael & Helena feedback, and promotion button (`Avançar para <próximo cargo>` or completion celebration after Sprint 4!).
  - `App.tsx`: wires `useReducer(createGameReducer(pythonTrack), ...)`, `localStorage` persistence on state changes (plus `storageWarning` toast), `createPythonRunner`, animated ~1.2s PR pipeline staging (respecting rapid re-runs / cancellation cleanly), and view routing.

- [ ] **Step 1: Implement `CodeEditor.tsx`, `ConsolePanel.tsx`, `TicketWorkspace.tsx`, `CareerAndTracks.tsx`, `SprintReviewModal.tsx`**

Ensure zero `console.error` or prop type warnings. In `TicketWorkspace`, clearly note when the player is revisiting a completed ticket to earn the `⭐ Código Limpo` badge.

- [ ] **Step 2: Wire `src/App.tsx` and `src/main.tsx`**

Initialize `createPythonRunner` inside `useEffect` (with `dispose()` cleanup) so Pyodide begins loading immediately while the user browses Sprint 1 Planning / Kanban / Tickets. Guard `Rodar Testes` and `Abrir PR` buttons when `engineStatus !== 'ready'` with clear `pt-BR` status feedback.

- [ ] **Step 3: Run TypeScript check and production build**

Run: `npx tsc --noEmit && npm run build` (Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: exit 0, `dist/` created cleanly

- [ ] **Step 4: Commit**

```bash
git add src/components/CodeEditor.tsx src/components/ConsolePanel.tsx src/components/TicketWorkspace.tsx src/components/CareerAndTracks.tsx src/components/SprintReviewModal.tsx src/App.tsx src/main.tsx
git commit -m "feat: implement TicketWorkspace, CodeMirror editor, CI/PR console, career view, and App wiring"
```

---

### Task 9: Integration Tests, Bundle Leak Audit, and End-to-End Verification

**Files:**
- Create: `novapag-dev-sim/tests/App.test.tsx`

**Interfaces:**
- Consumes: `src/App.tsx`, `src/runtime/pythonRunner.ts` (mocked via `vi.mock`), `src/data/tracks/python/index.ts`

- [ ] **Step 1: Write integration smoke test `tests/App.test.tsx`**

Mock `createPythonRunner` so tests execute fast without network access. Verify:
- App renders `NovaPag`, `Estagiário`, Sprint 1 tickets on Kanban, and `Sprint 2` locked badge.
- Clicking `NP-101` opens `TicketWorkspace` showing signature `calcular_desconto`, `Rodar Testes`, `Abrir PR`, and `Pedir dica` (`0/3`) — and explicitly asserts NO button/text exists for `"Revelar solução"` or `"Pular ticket"`.
- Clicking `Pedir dica` three times reveals hints 1–3 and stops at `3/3`.
- Clicking `Abrir PR` with an approved mocked response shows `Merge & Deploy` and moves `NP-101` to `Em Produção` after merging.
- Navigating to `Carreira & Trilhas` renders `Cibersegurança` and `System Design` as `Em breve`.

- [ ] **Step 2: Run full test suite, Python verifiers, TypeScript check, and production build**

Run:
```bash
npm test && npm run verify:evaluator && npm run verify:tickets && npx tsc --noEmit && npm run build
```
(Cwd: `/home/antigravity/novapag-dev-sim`)
Expected: ALL pass with exit code 0.

- [ ] **Step 3: Audit `dist/` for leaked reference solutions and forbidden UI strings**

Run a shell check verifying:
- No file under `verification/` exists in `dist/`.
- No unique marker snippet from `verification/solutions/python/NP-404.py` or `NP-301.py` appears anywhere in `dist/assets/`.
- `dist/runner/py_evaluator.py` IS present in `dist/`.
- Confirm `npm run build` outputs clean static files with relative/safe asset paths.

- [ ] **Step 4: Commit**

```bash
git add tests/App.test.tsx
git commit -m "test: add App integration smoke tests and verify build integrity"
```

---

## Self-Review Checklist (Completed)

- **Spec coverage:** Every requirement in Sections 1–7 maps to a task: multi-track contracts (`Task 1`, `Task 3`, `Task 8`), isolated Pyodide module Web Worker + timeout respawn (`Task 4`), shared AST + Python test evaluator (`Task 2`), 18 curated tickets across 4 sprints + P0 incidents (`Task 5`, `Task 6`), strict sprint gating + zero reveal/skip (`Task 3`, `Task 8`, `Task 9`), `localStorage` `schemaVersion: 1` + JSON backup (`Task 3`, `Task 7`), `pt-BR` workstation UI + `Código Limpo` stars (`Task 7`, `Task 8`), `referenceSolution` strictly excluded from `dist/` (`Task 5`, `Task 6`, `Task 9`).
- **Type consistency:** `RawEvaluationResponse`, `AdaptedEvaluation`, `GameState`, `TrackDefinition`, `TicketDefinition`, `TestCaseSpec`, `ReviewRuleSpec`, `EngineStatus` match identically across Tasks 1–9.
- **Review Focus:** All 5 failure modes are listed in the header and explicitly pinned by tests in Tasks 2, 3, 4, and 9.
- **Pyodide version note:** Uses module Web Worker (`type: 'module'`) with Pyodide `v314.0.7` (`pyodide.mjs`), avoiding the deprecated classic `importScripts()` pattern.
