import type {
  AdaptedEvaluation,
  GameState,
  TicketProgress,
  TrackDefinition,
  TrackId,
  TrackProgressState,
} from '../types/domain';
import {
  getDailyKey,
  isSprintComplete,
  isTicketUnlocked,
} from './progressSelectors';

export type GameAction =
  | { type: 'SET_VIEW'; view: GameState['activeView'] }
  | { type: 'SET_CHANNEL'; channelId: string }
  | { type: 'OPEN_TICKET'; ticketId: string }
  | { type: 'UPDATE_DRAFT'; ticketId: string; code: string }
  | { type: 'RESET_DRAFT'; ticketId: string }
  | { type: 'REQUEST_HINT'; ticketId: string }
  | { type: 'RECORD_EVALUATION'; ticketId: string; evaluation: AdaptedEvaluation }
  | { type: 'MERGE_AND_DEPLOY'; ticketId: string }
  | { type: 'DISMISS_DAILY' }
  | { type: 'CLOSE_SPRINT_REVIEW' }
  | { type: 'IMPORT_STATE'; state: GameState }
  | { type: 'RESET_CAREER' };

function createEmptyTrackProgress(track: TrackDefinition): TrackProgressState {
  const ticketProgress: Record<string, TicketProgress> = {};
  const sprint1Tickets = track.tickets.filter((t) => t.sprintNumber === 1);

  for (const ticket of track.tickets) {
    const unlockedInitially =
      ticket.sprintNumber === 1 && !ticket.unlockAfterCompletedCount;
    // Keep locked tickets in backlog.
    const status = unlockedInitially && sprint1Tickets.includes(ticket) ? 'todo' : 'backlog';
    ticketProgress[ticket.id] = {
      status,
      draftCode: ticket.starterCode,
      hintsUsed: 0,
      prAttempts: 0,
      cleanCodeEarned: false,
      firstTryApproved: false,
    };
  }

  return {
    currentSprint: 1,
    sprintReviewsSeen: [],
    ticketProgress,
    incidentAlertedSprints: [],
  };
}

export function createInitialState(track: TrackDefinition): GameState {
  const tracks = {
    [track.id]: createEmptyTrackProgress(track),
  } as Record<TrackId, TrackProgressState>;

  return {
    schemaVersion: 1,
    activeTrackId: track.id,
    activeView: 'board',
    activeChannelId: track.channels[0]?.id ?? 'geral',
    selectedTicketId: null,
    tracks,
    pendingSprintReview: null,
    lastSavedAt: new Date().toISOString(),
  };
}

function syncUnlockedTickets(
  track: TrackDefinition,
  progress: TrackProgressState,
): TrackProgressState {
  const nextTickets: Record<string, TicketProgress> = { ...progress.ticketProgress };
  const nextAlerts = new Set(progress.incidentAlertedSprints);
  let changed = false;

  for (const sprint of track.sprints) {
    const sprintTickets = track.tickets.filter((t) => t.sprintNumber === sprint.number);
    for (const ticket of sprintTickets) {
      const current = nextTickets[ticket.id];
      if (!current) continue;
      if (
        current.status === 'backlog' &&
        isTicketUnlocked(ticket, { ...progress, ticketProgress: nextTickets }, sprintTickets)
      ) {
        nextTickets[ticket.id] = { ...current, status: 'todo' };
        changed = true;
        if (ticket.type === 'incident') {
          nextAlerts.add(ticket.sprintNumber);
        }
      }
    }
  }

  if (!changed && nextAlerts.size === progress.incidentAlertedSprints.length) {
    return progress;
  }

  return {
    ...progress,
    ticketProgress: nextTickets,
    incidentAlertedSprints: Array.from(nextAlerts).sort((a, b) => a - b),
  };
}

export function createGameReducer(track: TrackDefinition) {
  const findTicket = (ticketId: string) =>
    track.tickets.find((t) => t.id === ticketId) ?? null;

  return function gameReducer(state: GameState, action: GameAction): GameState {
    const progress = state.tracks[track.id] ?? createEmptyTrackProgress(track);
    const now = () => new Date().toISOString();

    const updateTrack = (nextProgress: TrackProgressState, patch?: Partial<GameState>): GameState => ({
      ...state,
      ...patch,
      tracks: {
        ...state.tracks,
        [track.id]: nextProgress,
      },
      lastSavedAt: now(),
    });

    switch (action.type) {
      case 'SET_VIEW':
        return { ...state, activeView: action.view, lastSavedAt: now() };

      case 'SET_CHANNEL':
        return { ...state, activeChannelId: action.channelId, lastSavedAt: now() };

      case 'OPEN_TICKET': {
        const ticket = findTicket(action.ticketId);
        if (!ticket) return state;
        const sprintTickets = track.tickets.filter(
          (t) => t.sprintNumber === ticket.sprintNumber,
        );
        if (!isTicketUnlocked(ticket, progress, sprintTickets)) {
          return state;
        }
        const current = progress.ticketProgress[ticket.id];
        if (!current) return state;
        const nextStatus =
          current.status === 'todo' || current.status === 'backlog'
            ? 'in_progress'
            : current.status;
        return updateTrack(
          {
            ...progress,
            ticketProgress: {
              ...progress.ticketProgress,
              [ticket.id]: {
                ...current,
                status: nextStatus,
              },
            },
          },
          {
            selectedTicketId: ticket.id,
            activeView: 'workspace',
          },
        );
      }

      case 'UPDATE_DRAFT': {
        const current = progress.ticketProgress[action.ticketId];
        if (!current) return state;
        return updateTrack({
          ...progress,
          ticketProgress: {
            ...progress.ticketProgress,
            [action.ticketId]: {
              ...current,
              draftCode: action.code,
            },
          },
        });
      }

      case 'RESET_DRAFT': {
        const ticket = findTicket(action.ticketId);
        const current = progress.ticketProgress[action.ticketId];
        if (!ticket || !current) return state;
        return updateTrack({
          ...progress,
          ticketProgress: {
            ...progress.ticketProgress,
            [action.ticketId]: {
              ...current,
              draftCode: ticket.starterCode,
            },
          },
        });
      }

      case 'REQUEST_HINT': {
        const current = progress.ticketProgress[action.ticketId];
        if (!current) return state;
        const nextHints = Math.min(3, current.hintsUsed + 1);
        if (nextHints === current.hintsUsed) return state;
        return updateTrack({
          ...progress,
          ticketProgress: {
            ...progress.ticketProgress,
            [action.ticketId]: {
              ...current,
              hintsUsed: nextHints,
            },
          },
        });
      }

      case 'RECORD_EVALUATION': {
        const current = progress.ticketProgress[action.ticketId];
        if (!current) return state;
        const isPr = action.evaluation.mode === 'pr';
        const nextStatus =
          isPr && current.status !== 'production' ? 'in_review' : current.status;
        const nextPrAttempts = isPr ? current.prAttempts + 1 : current.prAttempts;

        return updateTrack({
          ...progress,
          ticketProgress: {
            ...progress.ticketProgress,
            [action.ticketId]: {
              ...current,
              status: nextStatus,
              prAttempts: nextPrAttempts,
              lastEvaluation: action.evaluation,
            },
          },
        });
      }

      case 'MERGE_AND_DEPLOY': {
        const ticket = findTicket(action.ticketId);
        const current = progress.ticketProgress[action.ticketId];
        if (!ticket || !current) return state;
        const evalResult = current.lastEvaluation;
        if (!evalResult || evalResult.mode !== 'pr' || !evalResult.approved) {
          return state;
        }

        const alreadyShipped = current.status === 'production';
        const nextTicketProgress: TicketProgress = {
          ...current,
          status: 'production',
          completedAt: current.completedAt ?? now(),
          cleanCodeEarned: current.cleanCodeEarned || evalResult.cleanCodeEligible,
          firstTryApproved: alreadyShipped
            ? current.firstTryApproved
            : current.prAttempts === 1,
        };

        let nextProgress: TrackProgressState = {
          ...progress,
          ticketProgress: {
            ...progress.ticketProgress,
            [ticket.id]: nextTicketProgress,
          },
        };

        // Unlock mid-sprint incident if threshold reached.
        nextProgress = syncUnlockedTickets(track, nextProgress);

        // Strict sprint gating: only promote when EVERY ticket in currentSprint is in production.
        let pendingSprintReview = state.pendingSprintReview;
        const currentSprint = nextProgress.currentSprint;
        if (
          !alreadyShipped &&
          isSprintComplete(currentSprint, track, nextProgress) &&
          !nextProgress.sprintReviewsSeen.includes(currentSprint)
        ) {
          pendingSprintReview = currentSprint;
          const nextSprint = (
            currentSprint < 4 ? currentSprint + 1 : 4
          ) as 1 | 2 | 3 | 4;
          nextProgress = {
            ...nextProgress,
            currentSprint: nextSprint,
            sprintReviewsSeen: [...nextProgress.sprintReviewsSeen, currentSprint],
          };
          nextProgress = syncUnlockedTickets(track, nextProgress);
        }

        return updateTrack(nextProgress, { pendingSprintReview });
      }

      case 'DISMISS_DAILY':
        return updateTrack({
          ...progress,
          dailyDismissedKey: getDailyKey(progress),
        });

      case 'CLOSE_SPRINT_REVIEW':
        return {
          ...state,
          pendingSprintReview: null,
          lastSavedAt: now(),
        };

      case 'IMPORT_STATE':
        return {
          ...action.state,
          lastSavedAt: now(),
        };

      case 'RESET_CAREER':
        return createInitialState(track);

      default:
        return state;
    }
  };
}
