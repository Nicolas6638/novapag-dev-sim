import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  exportStateJson,
  importStateJson,
  loadGameState,
  saveGameState,
} from '../src/core/persistence';
import { createGameReducer, createInitialState } from '../src/core/stateReducer';
import type { TrackDefinition } from '../src/types/domain';

const mockTrack: TrackDefinition = {
  id: 'python',
  title: 'Engenharia Python',
  squadName: 'Squad',
  status: 'active',
  channels: [{ id: 'geral', label: '#geral', topic: 'Geral' }],
  personas: [{ id: 'helena', name: 'Helena', role: 'Tech Lead', initials: 'HL', accent: '#6366f1' }],
  sprints: [{ number: 1, tier: 'Estagiário', title: 'S1', planningMessage: 'P', reviewMessage: 'R', promotionMessage: 'PR' }],
  tickets: [
    {
      id: 'NP-101',
      trackId: 'python',
      sprintNumber: 1,
      tier: 'Estagiário',
      challengeKind: 'code-python',
      type: 'feature',
      title: 'T1',
      topic: 'Lógica',
      xp: 100,
      cleanCodeBonusXp: 25,
      businessContext: 'B',
      techBrief: 'T',
      acceptanceCriteria: ['A'],
      signature: 'def f():',
      starterCode: 'def f(): pass\n',
      publicTests: [],
      hiddenTests: [],
      reviewRules: [],
      hints: ['1', '2', '3'],
    },
  ],
};

function makeMemoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k: string) => data.get(k) ?? null,
    key: (i: number) => Array.from(data.keys())[i] ?? null,
    removeItem: (k: string) => {
      data.delete(k);
    },
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
  };
}

describe('persistence', () => {
  it('round-trips exported JSON cleanly with schemaVersion 2', () => {
    const reducer = createGameReducer(mockTrack);
    let state = createInitialState(mockTrack);
    state = reducer(state, { type: 'START_NEW_CAMPAIGN', playerName: 'Ana', avatarId: 'dev_violet' });
    state = reducer(state, { type: 'OPEN_TICKET', ticketId: 'NP-101' });
    state = reducer(state, { type: 'UPDATE_DRAFT', ticketId: 'NP-101', code: 'def f(): return 42\n' });

    const json = exportStateJson(state);
    const parsed = importStateJson(json, mockTrack);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.schemaVersion).toBe(2);
      expect(parsed.state.rpg.playerName).toBe('Ana');
      expect(parsed.state.rpg.avatarId).toBe('dev_violet');
      expect(parsed.state.tracks.python.ticketProgress['NP-101'].draftCode).toBe('def f(): return 42\n');
    }
  });

  it('migrates schemaVersion 1 backups cleanly into schemaVersion 2 preserving drafts and shipped status', () => {
    const v1 = {
      schemaVersion: 1,
      activeTrackId: 'python',
      activeView: 'board',
      activeChannelId: 'geral',
      selectedTicketId: 'NP-101',
      pendingSprintReview: null,
      lastSavedAt: '2026-12-25T00:00:00.000Z',
      tracks: {
        python: {
          currentSprint: 1,
          sprintReviewsSeen: [],
          incidentAlertedSprints: [],
          ticketProgress: {
            'NP-101': {
              status: 'production',
              draftCode: 'def f(): return 7\n',
              hintsUsed: 1,
              prAttempts: 1,
              cleanCodeEarned: true,
              firstTryApproved: true,
            },
          },
        },
      },
    };
    const res = importStateJson(JSON.stringify(v1), mockTrack);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.schemaVersion).toBe(2);
      expect(res.state.rpg.started).toBe(true);
      expect(res.state.rpg.acceptedTicketIds).toContain('NP-101');
      expect(res.state.rpg.seenMissionOutros).toContain('NP-101');
      expect(res.state.rpg.seenChapterIntros).toContain(1);
      expect(res.state.tracks.python.ticketProgress['NP-101'].draftCode).toBe('def f(): return 7\n');
    }
  });

  it('rejects invalid JSON, unsupported schemaVersion, and unknown trackId', () => {
    expect(importStateJson('{nao-json', mockTrack).ok).toBe(false);
    expect(importStateJson(JSON.stringify({ schemaVersion: 99, activeTrackId: 'python', tracks: {} }), mockTrack).ok).toBe(false);
    expect(
      importStateJson(
        JSON.stringify({ schemaVersion: 1, activeTrackId: 'alien-track', tracks: { 'alien-track': {} } }),
        mockTrack,
      ).ok,
    ).toBe(false);
  });

  it('recovers gracefully from corrupted localStorage with a pt-BR warning', () => {
    const storage = makeMemoryStorage({ [STORAGE_KEY]: 'corrompido{{{' });
    const loaded = loadGameState(mockTrack, storage);
    expect(loaded.state.schemaVersion).toBe(2);
    expect(loaded.warning).toBeTruthy();
    expect(loaded.warning!.toLowerCase()).toContain('backup');
  });

  it('saves and reloads state from storage', () => {
    const storage = makeMemoryStorage();
    const state = createInitialState(mockTrack);
    saveGameState(state, storage);
    const loaded = loadGameState(mockTrack, storage);
    expect(loaded.warning).toBeUndefined();
    expect(loaded.state.tracks.python.currentSprint).toBe(1);
  });

  it('rejects malformed status, out-of-range hintsUsed, bad sprint arrays, invalid lastEvaluation, and corrupted rpg fields', () => {
    const base = createInitialState(mockTrack);

    const badStatus = structuredClone(base);
    (badStatus.tracks.python.ticketProgress['NP-101'] as unknown as { status: string }).status = 'hacked';
    expect(importStateJson(JSON.stringify(badStatus), mockTrack).ok).toBe(false);

    const badHints = structuredClone(base);
    badHints.tracks.python.ticketProgress['NP-101'].hintsUsed = 99;
    expect(importStateJson(JSON.stringify(badHints), mockTrack).ok).toBe(false);

    const badSprintArray = structuredClone(base);
    (badSprintArray.tracks.python.sprintReviewsSeen as unknown[]).push('not-a-sprint');
    expect(importStateJson(JSON.stringify(badSprintArray), mockTrack).ok).toBe(false);

    const badEval = structuredClone(base);
    (badEval.tracks.python.ticketProgress['NP-101'] as unknown as { lastEvaluation: unknown }).lastEvaluation = {
      mode: 'pr',
      approved: true,
    };
    expect(importStateJson(JSON.stringify(badEval), mockTrack).ok).toBe(false);

    const badTrust = structuredClone(base);
    badTrust.rpg.squadTrust = 150;
    expect(importStateJson(JSON.stringify(badTrust), mockTrack).ok).toBe(false);

    const badAvatar = structuredClone(base);
    (badAvatar.rpg as unknown as { avatarId: string }).avatarId = 'hacker';
    expect(importStateJson(JSON.stringify(badAvatar), mockTrack).ok).toBe(false);
  });
});
