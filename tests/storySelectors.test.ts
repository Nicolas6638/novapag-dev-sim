import { describe, expect, it } from 'vitest';
import { pythonTrack } from '../src/data/tracks/python';
import { MISSION_STORIES, CHAPTER_CONFIGS } from '../src/data/rpg/storyData';
import { getActiveStoryStep, getProductionHealth } from '../src/core/storySelectors';
import { createGameReducer, createInitialState } from '../src/core/stateReducer';
import type { AdaptedEvaluation } from '../src/types/domain';

const approvedPr: AdaptedEvaluation = {
  mode: 'pr',
  status: 'ok',
  stdout: '',
  stderr: '',
  localTests: [],
  qaTests: [],
  blockingComments: [],
  suggestionComments: [],
  cleanCodeEligible: true,
  approved: true,
  pipeline: { lint: 'passed', unit: 'passed', qa: 'passed', review: 'passed' },
  totalDurationMs: 10,
};

describe('storyData & storySelectors', () => {
  it('provides a complete story config for all 18 Python tickets and 4 chapters', () => {
    expect(Object.keys(CHAPTER_CONFIGS)).toHaveLength(4);
    for (const ticket of pythonTrack.tickets) {
      const story = MISSION_STORIES[ticket.id];
      expect(story, `Missing story for ${ticket.id}`).toBeDefined();
      expect(story.introLines.length).toBeGreaterThan(0);
      expect(story.outroLines.length).toBeGreaterThan(0);
      if (ticket.type === 'incident') {
        expect(story.station).toBe('server_terminal');
      }
    }
    const choicesCount = Object.values(MISSION_STORIES).reduce(
      (sum, s) => sum + s.introLines.filter((l) => l.choices && l.choices.length >= 2).length,
      0,
    );
    expect(choicesCount).toBe(8);
  });

  it('follows priority: title -> logic_intro -> logic_training -> chapter_intro -> talk_to_npc -> use_station -> mission_outro -> P0 -> promotion -> complete', () => {
    const reducer = createGameReducer(pythonTrack);
    let state = createInitialState(pythonTrack);

    expect(
      getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic).kind,
    ).toBe('title');

    state = reducer(state, { type: 'START_NEW_CAMPAIGN', playerName: 'Dev', avatarId: 'dev_cyan' });
    const logicIntro = getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic);
    expect(logicIntro.kind).toBe('logic_intro');
    if (logicIntro.kind === 'logic_intro') {
      expect(logicIntro.chapter.number).toBe(0);
    }

    state = reducer(state, { type: 'MARK_LOGIC_INTRO_SEEN' });
    const training = getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic);
    expect(training.kind).toBe('logic_training');
    if (training.kind === 'logic_training') {
      expect(training.nextPhaseId).toBe('L0-1');
      expect(training.completedCount).toBe(0);
      expect(training.totalCount).toBe(6);
    }

    state = reducer(state, { type: 'SKIP_LOGIC_ACADEMY' });
    const intro = getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic);
    expect(intro.kind).toBe('chapter_intro');

    state = reducer(state, { type: 'MARK_CHAPTER_INTRO_SEEN', chapter: 1 });
    const talk = getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic);
    expect(talk.kind).toBe('talk_to_npc');
    if (talk.kind === 'talk_to_npc') expect(talk.ticket.id).toBe('NP-101');

    state = reducer(state, { type: 'ACCEPT_STORY_MISSION', ticketId: 'NP-101' });
    const usePc = getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic);
    expect(usePc.kind).toBe('use_station');
    if (usePc.kind === 'use_station') expect(usePc.stationId).toBe('player_pc');

    // Ship NP-101 -> outro plays first
    state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: 'NP-101', evaluation: approvedPr });
    state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: 'NP-101' });
    const outro = getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic);
    expect(outro.kind).toBe('mission_outro');
    state = reducer(state, { type: 'MARK_MISSION_OUTRO_SEEN', ticketId: 'NP-101' });

    // Ship NP-102 and NP-103 -> triggers P0 NP-105 & drops production health to 42%
    for (const id of ['NP-102', 'NP-103']) {
      state = reducer(state, { type: 'ACCEPT_STORY_MISSION', ticketId: id });
      state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: id, evaluation: approvedPr });
      state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: id });
      state = reducer(state, { type: 'MARK_MISSION_OUTRO_SEEN', ticketId: id });
    }

    expect(getProductionHealth(pythonTrack, state.tracks.python)).toBe(42);
    const p0Talk = getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic);
    expect(p0Talk.kind).toBe('talk_to_npc');
    if (p0Talk.kind === 'talk_to_npc') {
      expect(p0Talk.ticket.id).toBe('NP-105');
      expect(p0Talk.urgent).toBe(true);
    }

    // Ship NP-104 and NP-105 -> outro must play before promotion modal!
    for (const id of ['NP-104', 'NP-105']) {
      state = reducer(state, { type: 'ACCEPT_STORY_MISSION', ticketId: id });
      state = reducer(state, { type: 'RECORD_EVALUATION', ticketId: id, evaluation: approvedPr });
      state = reducer(state, { type: 'MERGE_AND_DEPLOY', ticketId: id });
    }
    expect(getProductionHealth(pythonTrack, state.tracks.python)).toBe(100);
    expect(
      getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic).kind,
    ).toBe('mission_outro');

    state = reducer(state, { type: 'MARK_MISSION_OUTRO_SEEN', ticketId: 'NP-104' });
    state = reducer(state, { type: 'MARK_MISSION_OUTRO_SEEN', ticketId: 'NP-105' });
    expect(
      getActiveStoryStep(pythonTrack, state.tracks.python, state.rpg, state.pendingSprintReview, state.logic).kind,
    ).toBe('chapter_promotion');
  });
});
