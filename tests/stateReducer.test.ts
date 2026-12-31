import { describe, expect, it } from 'vitest';
import { createGameReducer, createInitialState } from '../src/core/stateReducer';
import { computeTrackStats, getActiveIncident, isSprintComplete, isSprintUnlocked } from '../src/core/progressSelectors';
import { buildChannelMessages } from '../src/core/squadMessages';
import type { AdaptedEvaluation, TrackDefinition } from '../src/types/domain';

function makeMockTrack(): TrackDefinition {
  const baseTicket = {
    trackId: 'python' as const,
    challengeKind: 'code-python' as const,
    xp: 100,
    cleanCodeBonusXp: 25,
    businessContext: 'Contexto',
    techBrief: 'Brief',
    acceptanceCriteria: ['Criterio 1'],
    signature: 'def f():',
    starterCode: 'def f():\n    pass\n',
    publicTests: [],
    hiddenTests: [],
    reviewRules: [],
    hints: ['Dica 1', 'Dica 2', 'Dica 3'] as [string, string, string],
  };

  return {
    id: 'python',
    title: 'Engenharia Python',
    squadName: 'Squad Pagamentos',
    status: 'active',
    channels: [
      { id: 'geral', label: '#geral', topic: 'Geral' },
      { id: 'dev-python', label: '#dev-python', topic: 'Python' },
      { id: 'incidentes', label: '#incidentes', topic: 'Incidentes' },
    ],
    personas: [
      { id: 'helena', name: 'Helena', role: 'Tech Lead', initials: 'HL', accent: '#6366f1' },
      { id: 'rafael', name: 'Rafael', role: 'PM', initials: 'RF', accent: '#10b981' },
      { id: 'camila', name: 'Camila', role: 'QA', initials: 'CM', accent: '#f59e0b' },
      { id: 'diego', name: 'Diego', role: 'DevOps', initials: 'DG', accent: '#f43f5e' },
    ],
    sprints: [
      { number: 1, tier: 'Estagiário', title: 'Sprint 1', planningMessage: 'Planejamento 1', reviewMessage: 'Review 1', promotionMessage: 'Promovido Jr' },
      { number: 2, tier: 'Júnior', title: 'Sprint 2', planningMessage: 'Planejamento 2', reviewMessage: 'Review 2', promotionMessage: 'Promovido Pleno' },
      { number: 3, tier: 'Pleno', title: 'Sprint 3', planningMessage: 'Planejamento 3', reviewMessage: 'Review 3', promotionMessage: 'Promovido Sênior' },
      { number: 4, tier: 'Sênior', title: 'Sprint 4', planningMessage: 'Planejamento 4', reviewMessage: 'Review 4', promotionMessage: 'Finalizado' },
    ],
    tickets: [
      { ...baseTicket, id: 'NP-101', sprintNumber: 1, tier: 'Estagiário', type: 'feature', title: 'T1', topic: 'Variáveis' },
      { ...baseTicket, id: 'NP-102', sprintNumber: 1, tier: 'Estagiário', type: 'feature', title: 'T2', topic: 'Strings' },
      { ...baseTicket, id: 'NP-103', sprintNumber: 1, tier: 'Estagiário', type: 'feature', title: 'T3', topic: 'Listas' },
      {
        ...baseTicket,
        id: 'NP-105',
        sprintNumber: 1,
        tier: 'Estagiário',
        type: 'incident',
        title: 'Incidente P0',
        topic: 'Erros',
        unlockAfterCompletedCount: 3,
        incidentAlert: 'Alerta em produção',
        stackTrace: 'ZeroDivisionError',
      },
      { ...baseTicket, id: 'NP-201', sprintNumber: 2, tier: 'Júnior', type: 'feature', title: 'T4', topic: 'Sets' },
    ],
  };
}

function makeEval(mode: 'local' | 'pr', approved: boolean, cleanCodeEligible: boolean): AdaptedEvaluation {
  return {
    mode,
    status: 'ok',
    stdout: '',
    stderr: '',
    localTests: [],
    qaTests: [],
    blockingComments: approved ? [] : [{ id: 'b1', severity: 'blocking', message: 'Falhou QA' }],
    suggestionComments: cleanCodeEligible ? [] : [{ id: 's1', severity: 'suggestion', message: 'Adicione docstring' }],
    cleanCodeEligible,
    approved,
    pipeline: {
      lint: 'passed',
      unit: 'passed',
      qa: approved ? 'passed' : 'failed',
      review: approved ? (cleanCodeEligible ? 'passed' : 'warning') : 'failed',
    },
    totalDurationMs: 12,
  };
}

describe('stateReducer & progressSelectors', () => {
  it('blocks opening tickets from locked sprint', () => {
    const track = makeMockTrack();
    const reducer = createGameReducer(track);
    const initial = createInitialState(track);

    const next = reducer(initial, { type: 'OPEN_TICKET', ticketId: 'NP-201' });
    expect(next).toEqual(initial);
    expect(isSprintUnlocked(2, next.tracks.python)).toBe(false);
  });

  it('opens Sprint 1 ticket, transitions todo -> in_progress, and caps hints at 3', () => {
    const track = makeMockTrack();
    const reducer = createGameReducer(track);
    let state = reducer(createInitialState(track), { type: 'SKIP_LOGIC_ACADEMY' });

    state = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-101' });
    expect(state.selectedTicketId).toBe('NP-101');
    expect(state.activeView).toBe('workspace');
    expect(state.tracks.python.ticketProgress['NP-101'].status).toBe('in_progress');

    state = reducer(state, { type: 'REQUEST_HINT', ticketId: 'NP-101' });
    state = reducer(state, { type: 'REQUEST_HINT', ticketId: 'NP-101' });
    state = reducer(state, { type: 'REQUEST_HINT', ticketId: 'NP-101' });
    state = reducer(state, { type: 'REQUEST_HINT', ticketId: 'NP-101' });
    expect(state.tracks.python.ticketProgress['NP-101'].hintsUsed).toBe(3);
  });

  it('rejects MERGE_AND_DEPLOY when PR is not approved or evaluation is local', () => {
    const track = makeMockTrack();
    const reducer = createGameReducer(track);
    let state = reducer(createInitialState(track), { type: 'SKIP_LOGIC_ACADEMY' });

    state = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-101' });
    state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: 'NP-101', evaluation: makeEval('local', false, false) });
    state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: 'NP-101' });
    expect(state.tracks.python.ticketProgress['NP-101'].status).toBe('in_progress');

    state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: 'NP-101', evaluation: makeEval('pr', false, false) });
    expect(state.tracks.python.ticketProgress['NP-101'].status).toBe('in_review');
    expect(state.tracks.python.ticketProgress['NP-101'].prAttempts).toBe(1);

    state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: 'NP-101' });
    expect(state.tracks.python.ticketProgress['NP-101'].status).toBe('in_review');
  });

  it('unlocks P0 incident only after 3 tickets, strictly gates Sprint 2, and prevents double XP on clean-code re-merge', () => {
    const track = makeMockTrack();
    const reducer = createGameReducer(track);
    let state = reducer(createInitialState(track), { type: 'SKIP_LOGIC_ACADEMY' });

    // Initially incident locked in backlog
    expect(state.tracks.python.ticketProgress['NP-105'].status).toBe('backlog');
    expect(getActiveIncident(track, state.tracks.python)).toBeNull();
    const lockedAttempt = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-105' });
    expect(lockedAttempt.selectedTicketId).toBeNull();

    // Ship NP-101 approved on first try without Clean Code star
    state = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-101' });
    state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: 'NP-101', evaluation: makeEval('pr', true, false) });
    state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: 'NP-101' });
    expect(state.tracks.python.ticketProgress['NP-101'].status).toBe('production');
    expect(state.tracks.python.ticketProgress['NP-101'].firstTryApproved).toBe(true);
    expect(state.tracks.python.ticketProgress['NP-101'].cleanCodeEarned).toBe(false);

    // Re-submit NP-101 with Clean Code star — keeps firstTryApproved, grants bonus XP once
    state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: 'NP-101', evaluation: makeEval('pr', true, true) });
    state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: 'NP-101' });
    expect(state.tracks.python.ticketProgress['NP-101'].firstTryApproved).toBe(true);
    expect(state.tracks.python.ticketProgress['NP-101'].cleanCodeEarned).toBe(true);
    expect(computeTrackStats(track, state.tracks.python).totalXp).toBe(125);

    // Re-merge again must not double XP
    state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: 'NP-101' });
    expect(computeTrackStats(track, state.tracks.python).totalXp).toBe(125);

    // Ship NP-102 and NP-103
    for (const id of ['NP-102', 'NP-103']) {
      state = reducer(state, { type: 'OPEN_TICKET', ticketId: id });
      state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: id, evaluation: makeEval('pr', true, true) });
      state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: id });
    }

    // Incident unlocks, Sprint 1 STILL incomplete until NP-105 is shipped
    expect(state.tracks.python.ticketProgress['NP-105'].status).toBe('todo');
    expect(state.tracks.python.incidentAlertedSprints).toContain(1);
    expect(getActiveIncident(track, state.tracks.python)?.id).toBe('NP-105');
    expect(isSprintComplete(1, track, state.tracks.python)).toBe(false);
    expect(state.tracks.python.currentSprint).toBe(1);

    // Incident alert appears in #incidentes channel
    const msgs = buildChannelMessages(track, state.tracks.python);
    expect(msgs.some((m) => m.channelId === 'incidentes' && m.ticketId === 'NP-105')).toBe(true);

    // Ship P0 incident -> promotes to Sprint 2 and queues Sprint Review
    state = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-105' });
    state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: 'NP-105', evaluation: makeEval('pr', true, true) });
    state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: 'NP-105' });

    expect(isSprintComplete(1, track, state.tracks.python)).toBe(true);
    expect(state.tracks.python.currentSprint).toBe(2);
    expect(state.pendingSprintReview).toBe(1);
    expect(state.tracks.python.ticketProgress['NP-201'].status).toBe('todo');
    expect(computeTrackStats(track, state.tracks.python).rank).toBe('Júnior');
    expect(computeTrackStats(track, state.tracks.python).incidentsResolved).toBe(1);
  });

  it('handles RPG campaign start, strict mission acceptance, idempotent choices with trust clamp, and outro/mute toggles', () => {
    const track = makeMockTrack();
    const reducer = createGameReducer(track);
    let state = createInitialState(track);

    expect(state.schemaVersion).toBe(2);
    expect(state.rpg.started).toBe(false);

    state = reducer(state, {
      type: 'START_NEW_CAMPAIGN',
      playerName: '  Lucas  ',
      avatarId: 'dev_emerald',
    });
    expect(state.rpg.started).toBe(true);
    expect(state.rpg.playerName).toBe('Lucas');
    expect(state.rpg.avatarId).toBe('dev_emerald');
    expect(state.activeView).toBe('rpg');

    // Unlock internship after skipping Chapter 0 warm-up
    state = reducer(state, { type: 'SKIP_LOGIC_ACADEMY' });

    // Locked sprint/incident mission cannot be accepted
    const unchanged = reducer(state, { type: 'ACCEPT_STORY_MISSION', ticketId: 'NP-201' });
    expect(unchanged.rpg.acceptedTicketIds).toEqual([]);
    const lockedInc = reducer(state, { type: 'ACCEPT_STORY_MISSION', ticketId: 'NP-105' });
    expect(lockedInc.rpg.acceptedTicketIds).toEqual([]);

    // Unlocked mission moves todo -> in_progress without leaving rpg view
    state = reducer(state, { type: 'ACCEPT_STORY_MISSION', ticketId: 'NP-101' });
    expect(state.activeView).toBe('rpg');
    expect(state.rpg.acceptedTicketIds).toEqual(['NP-101']);
    expect(state.tracks.python.ticketProgress['NP-101'].status).toBe('in_progress');

    // Choice updates trust once (idempotent) and clamps to [0, 100]
    state = reducer(state, { type: 'RECORD_STORY_CHOICE', choiceKey: 'c1', choiceId: 'opt_a', trustDelta: 50 });
    expect(state.rpg.squadTrust).toBe(100);
    state = reducer(state, { type: 'RECORD_STORY_CHOICE', choiceKey: 'c1', choiceId: 'opt_b', trustDelta: -40 });
    expect(state.rpg.squadTrust).toBe(100);
    expect(state.rpg.choicesMade['c1']).toBe('opt_a');

    state = reducer(state, { type: 'MARK_CHAPTER_INTRO_SEEN', chapter: 1 });
    state = reducer(state, { type: 'MARK_CHAPTER_INTRO_SEEN', chapter: 1 });
    expect(state.rpg.seenChapterIntros).toEqual([1]);

    state = reducer(state, { type: 'MARK_MISSION_OUTRO_SEEN', ticketId: 'NP-101' });
    expect(state.rpg.seenMissionOutros).toEqual(['NP-101']);

    state = reducer(state, { type: 'TOGGLE_MUTE' });
    expect(state.rpg.muted).toBe(true);
  });
});
