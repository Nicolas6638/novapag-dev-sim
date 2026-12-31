import type {
  LogicProgressState,
  PersonaId,
  TicketDefinition,
  TrackDefinition,
  TrackProgressState,
} from '../types/domain';
import type {
  ChapterConfig,
  MissionStoryConfig,
  RpgProgressState,
} from '../types/rpg';
import { getActiveIncident, isTicketUnlocked } from './progressSelectors';
import {
  getLogicStats,
  getNextLogicPhase,
  isInternshipUnlocked,
} from './logicSelectors';
import { CHAPTER_CONFIGS, MISSION_STORIES } from '../data/rpg/storyData';
import { LOGIC_CHAPTER_CONFIG } from '../data/logic/logicPhases';

export type StoryStep =
  | { kind: 'title' }
  | { kind: 'logic_intro'; chapter: ChapterConfig }
  | {
      kind: 'logic_training';
      nextPhaseId: string;
      completedCount: number;
      totalCount: number;
    }
  | { kind: 'chapter_intro'; chapter: ChapterConfig }
  | { kind: 'mission_outro'; ticket: TicketDefinition; story: MissionStoryConfig }
  | { kind: 'chapter_promotion'; sprintNumber: 1 | 2 | 3 | 4 }
  | {
      kind: 'talk_to_npc';
      ticket: TicketDefinition;
      npcId: PersonaId;
      story: MissionStoryConfig;
      urgent: boolean;
    }
  | {
      kind: 'use_station';
      ticket: TicketDefinition;
      stationId: 'player_pc' | 'server_terminal';
      story: MissionStoryConfig;
      urgent: boolean;
    }
  | { kind: 'campaign_complete' };

export function getActiveStoryStep(
  track: TrackDefinition,
  progress: TrackProgressState,
  rpg: RpgProgressState,
  pendingSprintReview: (1 | 2 | 3 | 4) | null,
  logic: LogicProgressState,
): StoryStep {
  if (!rpg.started) {
    return { kind: 'title' };
  }

  if (!isInternshipUnlocked(logic)) {
    if (!logic.introSeen) {
      return {
        kind: 'logic_intro',
        chapter: LOGIC_CHAPTER_CONFIG,
      };
    }
    const nextPhase = getNextLogicPhase(logic);
    const stats = getLogicStats(logic);
    return {
      kind: 'logic_training',
      nextPhaseId: nextPhase.id,
      completedCount: stats.completedCount,
      totalCount: stats.totalCount,
    };
  }

  for (const ticket of track.tickets) {
    const tp = progress.ticketProgress[ticket.id];
    if (tp?.status === 'production' && !rpg.seenMissionOutros.includes(ticket.id)) {
      const story = MISSION_STORIES[ticket.id];
      if (story) {
        return { kind: 'mission_outro', ticket, story };
      }
    }
  }

  if (pendingSprintReview !== null) {
    return { kind: 'chapter_promotion', sprintNumber: pendingSprintReview };
  }

  if (!rpg.seenChapterIntros.includes(progress.currentSprint)) {
    return {
      kind: 'chapter_intro',
      chapter: CHAPTER_CONFIGS[progress.currentSprint],
    };
  }

  const activeIncident = getActiveIncident(track, progress);
  if (activeIncident) {
    const story = MISSION_STORIES[activeIncident.id];
    if (story) {
      if (!rpg.acceptedTicketIds.includes(activeIncident.id)) {
        return {
          kind: 'talk_to_npc',
          ticket: activeIncident,
          npcId: story.giver,
          story,
          urgent: true,
        };
      }
      return {
        kind: 'use_station',
        ticket: activeIncident,
        stationId: story.station,
        story,
        urgent: true,
      };
    }
  }

  const sprintTickets = track.tickets.filter(
    (t) => t.sprintNumber === progress.currentSprint,
  );
  for (const ticket of sprintTickets) {
    const tp = progress.ticketProgress[ticket.id];
    if (
      tp?.status !== 'production' &&
      isTicketUnlocked(ticket, progress, sprintTickets)
    ) {
      const story = MISSION_STORIES[ticket.id];
      if (!story) continue;
      if (!rpg.acceptedTicketIds.includes(ticket.id)) {
        return {
          kind: 'talk_to_npc',
          ticket,
          npcId: story.giver,
          story,
          urgent: ticket.type === 'incident',
        };
      }
      return {
        kind: 'use_station',
        ticket,
        stationId: story.station,
        story,
        urgent: ticket.type === 'incident',
      };
    }
  }

  return { kind: 'campaign_complete' };
}

export function getProductionHealth(
  track: TrackDefinition,
  progress: TrackProgressState,
): number {
  return getActiveIncident(track, progress) ? 42 : 100;
}
