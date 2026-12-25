import type { GameState, TrackDefinition, TrackId, TrackProgressState } from '../types/domain';
import { TRACK_ROADMAP } from '../data/tracks/catalog';
import { createInitialState } from './stateReducer';

export const STORAGE_KEY = 'novapag-dev-sim:state';
const KNOWN_TRACK_IDS = new Set<TrackId>(TRACK_ROADMAP.map((item) => item.id));
const VALID_VIEWS = new Set(['board', 'chat', 'workspace', 'career']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidSprintNumber(value: unknown): value is 1 | 2 | 3 | 4 {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

const VALID_COLUMN_STATUSES = new Set([
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'production',
]);
const VALID_PIPELINE_STATUSES = new Set(['idle', 'running', 'passed', 'warning', 'failed']);
const VALID_EVAL_STATUSES = new Set(['ok', 'syntax_error', 'runtime_error', 'timeout']);

function isFiniteNonNegInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isValidAdaptedEvaluation(raw: unknown): boolean {
  if (!isRecord(raw)) return false;
  if (raw.mode !== 'local' && raw.mode !== 'pr') return false;
  if (typeof raw.status !== 'string' || !VALID_EVAL_STATUSES.has(raw.status)) return false;
  if (typeof raw.stdout !== 'string' || typeof raw.stderr !== 'string') return false;
  if (typeof raw.cleanCodeEligible !== 'boolean' || typeof raw.approved !== 'boolean') return false;
  if (typeof raw.totalDurationMs !== 'number' || !Number.isFinite(raw.totalDurationMs)) return false;
  if (
    !Array.isArray(raw.localTests) ||
    !Array.isArray(raw.qaTests) ||
    !Array.isArray(raw.blockingComments) ||
    !Array.isArray(raw.suggestionComments)
  ) {
    return false;
  }
  if (!isRecord(raw.pipeline)) return false;
  for (const key of ['lint', 'unit', 'qa', 'review']) {
    const val = raw.pipeline[key];
    if (typeof val !== 'string' || !VALID_PIPELINE_STATUSES.has(val)) return false;
  }
  return true;
}

function validateTrackProgress(raw: unknown): TrackProgressState | null {
  if (!isRecord(raw)) return null;
  if (!isValidSprintNumber(raw.currentSprint)) return null;
  if (!Array.isArray(raw.sprintReviewsSeen) || !raw.sprintReviewsSeen.every(isValidSprintNumber)) {
    return null;
  }
  if (!isRecord(raw.ticketProgress)) return null;
  if (
    !Array.isArray(raw.incidentAlertedSprints) ||
    !raw.incidentAlertedSprints.every(isValidSprintNumber)
  ) {
    return null;
  }

  for (const tp of Object.values(raw.ticketProgress)) {
    if (!isRecord(tp)) return null;
    if (typeof tp.status !== 'string' || !VALID_COLUMN_STATUSES.has(tp.status)) return null;
    if (typeof tp.draftCode !== 'string') return null;
    if (!isFiniteNonNegInt(tp.hintsUsed) || tp.hintsUsed > 3) return null;
    if (!isFiniteNonNegInt(tp.prAttempts)) return null;
    if (typeof tp.cleanCodeEarned !== 'boolean' || typeof tp.firstTryApproved !== 'boolean') {
      return null;
    }
    if (tp.lastEvaluation !== undefined && !isValidAdaptedEvaluation(tp.lastEvaluation)) {
      return null;
    }
  }

  return raw as unknown as TrackProgressState;
}

function hydrateMissingTickets(state: GameState, track: TrackDefinition): GameState {
  const fresh = createInitialState(track).tracks[track.id];
  const existing = state.tracks[track.id];
  if (!existing) {
    return {
      ...state,
      tracks: { ...state.tracks, [track.id]: fresh },
    };
  }
  const mergedTickets = { ...fresh.ticketProgress, ...existing.ticketProgress };
  return {
    ...state,
    tracks: {
      ...state.tracks,
      [track.id]: {
        ...existing,
        ticketProgress: mergedTickets,
      },
    },
  };
}

export function exportStateJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(
  raw: string,
  track: TrackDefinition,
): { ok: true; state: GameState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: 'O arquivo de backup não contém um JSON válido.',
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Estrutura de backup inválida.' };
  }

  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Versão de backup não suportada (${String(parsed.schemaVersion)}). Esperado schemaVersion: 1.`,
    };
  }

  if (typeof parsed.activeTrackId !== 'string' || !KNOWN_TRACK_IDS.has(parsed.activeTrackId as TrackId)) {
    return {
      ok: false,
      error: `Trilha desconhecida no backup: "${String(parsed.activeTrackId)}".`,
    };
  }

  if (!isRecord(parsed.tracks)) {
    return { ok: false, error: 'O backup não possui o mapa de progresso das trilhas.' };
  }

  const validatedTracks: Record<string, TrackProgressState> = {};
  for (const [trackKey, value] of Object.entries(parsed.tracks)) {
    if (!KNOWN_TRACK_IDS.has(trackKey as TrackId)) {
      return { ok: false, error: `Trilha desconhecida encontrada no backup: "${trackKey}".` };
    }
    const validProgress = validateTrackProgress(value);
    if (!validProgress) {
      return { ok: false, error: `Dados de progresso inválidos na trilha "${trackKey}".` };
    }
    validatedTracks[trackKey] = validProgress;
  }

  const activeView =
    typeof parsed.activeView === 'string' && VALID_VIEWS.has(parsed.activeView)
      ? (parsed.activeView as GameState['activeView'])
      : 'board';

  const normalized: GameState = {
    schemaVersion: 1,
    activeTrackId: parsed.activeTrackId as TrackId,
    activeView,
    activeChannelId:
      typeof parsed.activeChannelId === 'string' ? parsed.activeChannelId : 'geral',
    selectedTicketId:
      typeof parsed.selectedTicketId === 'string' || parsed.selectedTicketId === null
        ? parsed.selectedTicketId
        : null,
    tracks: validatedTracks as Record<TrackId, TrackProgressState>,
    pendingSprintReview: isValidSprintNumber(parsed.pendingSprintReview)
      ? parsed.pendingSprintReview
      : null,
    lastSavedAt:
      typeof parsed.lastSavedAt === 'string'
        ? parsed.lastSavedAt
        : new Date().toISOString(),
  };

  return { ok: true, state: hydrateMissingTickets(normalized, track) };
}

export function loadGameState(
  track: TrackDefinition,
  storage: Storage | undefined = typeof window !== 'undefined' ? window.localStorage : undefined,
): { state: GameState; warning?: string } {
  if (!storage) {
    return { state: createInitialState(track) };
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      state: createInitialState(track),
      warning: 'Não foi possível ler o armazenamento local do navegador. Iniciamos uma sessão nova.',
    };
  }

  if (!raw) {
    return { state: createInitialState(track) };
  }

  const imported = importStateJson(raw, track);
  if (!imported.ok) {
    return {
      state: createInitialState(track),
      warning: `Seu backup salvo localmente estava inválido e foi ignorado (${imported.error}).`,
    };
  }

  return { state: imported.state };
}

export function saveGameState(
  state: GameState,
  storage: Storage | undefined = typeof window !== 'undefined' ? window.localStorage : undefined,
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, exportStateJson(state));
  } catch {
    // Ignore storage quota errors silently so gameplay stays responsive.
  }
}
