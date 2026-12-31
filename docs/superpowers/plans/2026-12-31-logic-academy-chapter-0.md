# Capítulo 0 — Academia de Lógica de Programação Implementation Plan

**Goal:** Add Chapter 0 (`Trainee` — Academia de Lógica) with a persistent `Lógica X/6` bar and 6 two-step logic phases (reasoning puzzle + short Pyodide Python mini-exercise) gating Estagiário PRs on new games while staying backward-compatible with existing saves.

**Spec:** `docs/superpowers/specs/2026-12-31-logic-academy-chapter-0-design.md`

## Tasks
1. Save short design spec and implementation plan docs.
2. Add `src/types/logic.ts`, extend `RankTier` / `GameState` / `ChapterConfig` / `evaluationAdapter.ts`, author `src/data/logic/logicPhases.ts` (`L0-1`..`L0-6` + `LOGIC_CHAPTER_CONFIG`), and add `verification/solutions/logic/`, `dump_logic.ts`, `verify_logic.py`, and `npm run verify:logic`.
3. Add `src/core/logicSelectors.ts`, update `stateReducer.ts` (actions + gating), `storySelectors.ts` (`logic_intro`, `logic_training`), and `persistence.ts` (validation + backward-compatible migration). Cover with unit tests in `tests/logicAcademy.test.ts`, `tests/storySelectors.test.ts`, `tests/stateReducer.test.ts`, and `tests/persistence.test.ts`.
4. Build `src/components/rpg/LogicAcademyModal.tsx` in Cozy Pixel style with Barra de Lógica (`X/6`), Etapa 1 reasoning puzzle, Etapa 2 Python editor (`CodeEditor`), Helena reactive portrait, hints (0/2), and phase completion transition.
5. Wire Barra de Lógica into `GameHud.tsx`, `TitleScreen.tsx`, `KanbanBoard.tsx`, `CareerAndTracks.tsx`, `TabletOverlay.tsx`, and `App.tsx`, and update `tests/App.test.tsx`.
6. Run `npm test`, `verify:evaluator`, `verify:tickets`, `verify:logic`, `tsc --noEmit`, `npm run build`, leak audit on `dist/`, live browser inspection, then push `main` and deploy `dist/` to `gh-pages`.
