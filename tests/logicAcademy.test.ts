import { describe, expect, it } from 'vitest';
import { LOGIC_PHASES } from '../src/data/logic/logicPhases';
import {
  createDefaultLogicState,
  getLogicStats,
  getNextLogicPhase,
  isInternshipUnlocked,
  isLogicAcademyComplete,
  isLogicPhaseUnlocked,
} from '../src/core/logicSelectors';
import { createGameReducer, createInitialState } from '../src/core/stateReducer';
import { pythonTrack } from '../src/data/tracks/python';

describe('logicSelectors & logic reducer flow', () => {
  it('starts with phase 1 unlocked, internship locked, and drafts/hints initialized', () => {
    const logic = createDefaultLogicState();
    expect(logic.introSeen).toBe(false);
    expect(logic.skippedToInternship).toBe(false);
    expect(isLogicAcademyComplete(logic)).toBe(false);
    expect(isInternshipUnlocked(logic)).toBe(false);
    expect(isLogicPhaseUnlocked('L0-1', logic)).toBe(true);
    expect(isLogicPhaseUnlocked('L0-2', logic)).toBe(false);
    expect(isLogicPhaseUnlocked('INVALIDO', logic)).toBe(false);
    expect(getNextLogicPhase(logic).id).toBe('L0-1');

    const stats = getLogicStats(logic);
    expect(stats).toEqual({
      completedCount: 0,
      totalCount: 6,
      percent: 0,
      logicXp: 0,
      maxLogicXp: 150,
    });
    for (const phase of LOGIC_PHASES) {
      expect(logic.drafts[phase.id]).toBe(phase.codeChallenge.starterCode);
      expect(logic.hintsUsed[phase.id]).toBe(0);
    }
  });

  it('gates Estagiário PR tickets until Chapter 0 is completed or skipped', () => {
    const reducer = createGameReducer(pythonTrack);
    let state = createInitialState(pythonTrack);
    state = reducer(state, {
      type: 'START_NEW_CAMPAIGN',
      playerName: 'Nicolas',
      avatarId: 'dev_cyan',
    });

    const blockedOpen = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-101' });
    expect(blockedOpen.selectedTicketId).toBeNull();
    expect(blockedOpen.activeView).toBe('rpg');

    const blockedAccept = reducer(state, {
      type: 'ACCEPT_STORY_MISSION',
      ticketId: 'NP-101',
    });
    expect(blockedAccept.rpg.acceptedTicketIds).toEqual([]);
  });

  it('enforces Etapa 1 reasoning gate before completing a phase, caps hints at 2, and unlocks Estagiário after 6/6', () => {
    const reducer = createGameReducer(pythonTrack);
    let state = createInitialState(pythonTrack);

    // Attempting to complete without solving reasoning must be rejected
    const premature = reducer(state, { type: 'COMPLETE_LOGIC_PHASE', phaseId: 'L0-1' });
    expect(premature.logic.completedPhaseIds).toEqual([]);

    // Hint cap at 2
    state = reducer(state, { type: 'REQUEST_LOGIC_HINT', phaseId: 'L0-1' });
    state = reducer(state, { type: 'REQUEST_LOGIC_HINT', phaseId: 'L0-1' });
    state = reducer(state, { type: 'REQUEST_LOGIC_HINT', phaseId: 'L0-1' });
    expect(state.logic.hintsUsed['L0-1']).toBe(2);

    // Draft update & reset
    state = reducer(state, {
      type: 'UPDATE_LOGIC_DRAFT',
      phaseId: 'L0-1',
      code: '# alterado\n',
    });
    expect(state.logic.drafts['L0-1']).toBe('# alterado\n');
    state = reducer(state, { type: 'RESET_LOGIC_DRAFT', phaseId: 'L0-1' });
    expect(state.logic.drafts['L0-1']).toBe(LOGIC_PHASES[0].codeChallenge.starterCode);

    // Complete all 6 phases sequentially
    for (let i = 0; i < LOGIC_PHASES.length; i += 1) {
      const phase = LOGIC_PHASES[i];
      expect(isLogicPhaseUnlocked(phase.id, state.logic)).toBe(true);
      state = reducer(state, { type: 'SOLVE_LOGIC_REASONING', phaseId: phase.id });
      // Duplicate solve is idempotent
      state = reducer(state, { type: 'SOLVE_LOGIC_REASONING', phaseId: phase.id });
      state = reducer(state, { type: 'COMPLETE_LOGIC_PHASE', phaseId: phase.id });
      state = reducer(state, { type: 'COMPLETE_LOGIC_PHASE', phaseId: phase.id });
    }

    expect(isLogicAcademyComplete(state.logic)).toBe(true);
    expect(isInternshipUnlocked(state.logic)).toBe(true);
    expect(state.logic.reasoningSolvedIds).toHaveLength(6);
    expect(state.logic.completedPhaseIds).toHaveLength(6);
    expect(getLogicStats(state.logic)).toEqual({
      completedCount: 6,
      totalCount: 6,
      percent: 100,
      logicXp: 150,
      maxLogicXp: 150,
    });

    // Now NP-101 opens normally
    const opened = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-101' });
    expect(opened.selectedTicketId).toBe('NP-101');
    expect(opened.activeView).toBe('workspace');
  });

  it('allows skipping directly to Estagiário while leaving all logic phases open for review', () => {
    const reducer = createGameReducer(pythonTrack);
    let state = createInitialState(pythonTrack);
    state = reducer(state, { type: 'SKIP_LOGIC_ACADEMY' });

    expect(state.logic.skippedToInternship).toBe(true);
    expect(state.logic.introSeen).toBe(true);
    expect(isInternshipUnlocked(state.logic)).toBe(true);
    for (const phase of LOGIC_PHASES) {
      expect(isLogicPhaseUnlocked(phase.id, state.logic)).toBe(true);
    }

    const opened = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-101' });
    expect(opened.selectedTicketId).toBe('NP-101');
  });
});
