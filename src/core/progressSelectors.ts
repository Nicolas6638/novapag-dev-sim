import type {
  RankTier,
  TicketDefinition,
  TrackDefinition,
  TrackProgressState,
} from '../types/domain';

const RANK_BY_SPRINT: Record<1 | 2 | 3 | 4, RankTier> = {
  1: 'Estagiário',
  2: 'Júnior',
  3: 'Pleno',
  4: 'Sênior',
};

export function isSprintUnlocked(
  sprintNumber: 1 | 2 | 3 | 4,
  progress: TrackProgressState,
): boolean {
  return sprintNumber <= progress.currentSprint;
}

export function isTicketUnlocked(
  ticket: TicketDefinition,
  progress: TrackProgressState,
  sprintTickets: TicketDefinition[],
): boolean {
  if (!isSprintUnlocked(ticket.sprintNumber, progress)) {
    return false;
  }
  if (!ticket.unlockAfterCompletedCount) {
    return true;
  }
  const completedNonIncident = sprintTickets.filter(
    (item) =>
      item.id !== ticket.id &&
      item.type !== 'incident' &&
      progress.ticketProgress[item.id]?.status === 'production',
  ).length;
  return completedNonIncident >= ticket.unlockAfterCompletedCount;
}

export function isSprintComplete(
  sprintNumber: 1 | 2 | 3 | 4,
  track: TrackDefinition,
  progress: TrackProgressState,
): boolean {
  const sprintTickets = track.tickets.filter((t) => t.sprintNumber === sprintNumber);
  if (sprintTickets.length === 0) return false;
  return sprintTickets.every(
    (ticket) => progress.ticketProgress[ticket.id]?.status === 'production',
  );
}

export function getActiveIncident(
  track: TrackDefinition,
  progress: TrackProgressState,
): TicketDefinition | null {
  const currentTickets = track.tickets.filter(
    (t) => t.sprintNumber === progress.currentSprint,
  );
  for (const ticket of currentTickets) {
    if (
      ticket.type === 'incident' &&
      isTicketUnlocked(ticket, progress, currentTickets) &&
      progress.ticketProgress[ticket.id]?.status !== 'production'
    ) {
      return ticket;
    }
  }
  return null;
}

export interface TrackStats {
  totalXp: number;
  rank: RankTier;
  completedCount: number;
  totalCount: number;
  cleanCodeCount: number;
  firstTryCount: number;
  incidentsResolved: number;
  topicsMastered: string[];
}

export function computeTrackStats(
  track: TrackDefinition,
  progress: TrackProgressState,
): TrackStats {
  let totalXp = 0;
  let completedCount = 0;
  let cleanCodeCount = 0;
  let firstTryCount = 0;
  let incidentsResolved = 0;
  const topics = new Set<string>();

  for (const ticket of track.tickets) {
    const tp = progress.ticketProgress[ticket.id];
    if (!tp || tp.status !== 'production') continue;
    completedCount += 1;
    totalXp += ticket.xp;
    topics.add(ticket.topic);
    if (tp.cleanCodeEarned) {
      cleanCodeCount += 1;
      totalXp += ticket.cleanCodeBonusXp;
    }
    if (tp.firstTryApproved) {
      firstTryCount += 1;
    }
    if (ticket.type === 'incident') {
      incidentsResolved += 1;
    }
  }

  return {
    totalXp,
    rank: RANK_BY_SPRINT[progress.currentSprint],
    completedCount,
    totalCount: track.tickets.length,
    cleanCodeCount,
    firstTryCount,
    incidentsResolved,
    topicsMastered: Array.from(topics),
  };
}

export function getDailyKey(progress: TrackProgressState): string {
  const completed = Object.values(progress.ticketProgress).filter(
    (tp) => tp.status === 'production',
  ).length;
  return `s${progress.currentSprint}-c${completed}`;
}
