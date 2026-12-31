import type {
  AvatarId,
  GameState,
  LogicProgressState,
  RpgProgressState,
  TrackDefinition,
  TrackId,
  TrackProgressState,
} from '../types/domain';
import { TRACK_ROADMAP } from '../data/tracks/catalog';
import { LOGIC_PHASES } from '../data/logic/logicPhases';
import { createDefaultLogicState } from './logicSelectors';
import { createDefaultRpgState, createInitialState } from './stateReducer';

export const STORAGE_KEY = 'novapag-dev-sim:state';
const KNOWN_TRACK_IDS = new Set<TrackId>(TRACK_ROADMAP.map((item) => item.id));
const VALID_VIEWS = new Set(['rpg', 'board', 'chat', 'workspace', 'career']);
const VALID_AVATARS = new Set<AvatarId>([
  'dev_cyan',
  'dev_amber',
  'dev_violet',
  'dev_emerald',
]);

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

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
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

function validateRpgState(raw: unknown): RpgProgressState | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.started !== 'boolean') return null;
  if (typeof raw.playerName !== 'string') return null;
  if (typeof raw.avatarId !== 'string' || !VALID_AVATARS.has(raw.avatarId as AvatarId)) {
    return null;
  }
  if (!isFiniteNonNegInt(raw.squadTrust) || raw.squadTrust > 100) return null;
  if (!isStringArray(raw.acceptedTicketIds)) return null;
  if (!Array.isArray(raw.seenChapterIntros) || !raw.seenChapterIntros.every(isValidSprintNumber)) {
    return null;
  }
  if (!isStringArray(raw.seenMissionOutros)) return null;
  if (!isRecord(raw.choicesMade)) return null;
  for (const v of Object.values(raw.choicesMade)) {
    if (typeof v !== 'string') return null;
  }
  if (typeof raw.muted !== 'boolean') return null;

  return {
    started: raw.started,
    playerName: raw.playerName.trim().slice(0, 24) || 'Dev',
    avatarId: raw.avatarId as AvatarId,
    squadTrust: raw.squadTrust,
    acceptedTicketIds: [...raw.acceptedTicketIds],
    seenChapterIntros: [...raw.seenChapterIntros],
    seenMissionOutros: [...raw.seenMissionOutros],
    choicesMade: { ...(raw.choicesMade as Record<string, string>) },
    muted: raw.muted,
  };
}

function migrateRpgFromTrackProgress(progress: TrackProgressState): RpgProgressState {
  const acceptedTicketIds: string[] = [];
  const seenMissionOutros: string[] = [];
  let anyProgress = false;

  for (const [ticketId, tp] of Object.entries(progress.ticketProgress)) {
    if (tp.status === 'in_progress' || tp.status === 'in_review' || tp.status === 'production') {
      acceptedTicketIds.push(ticketId);
      anyProgress = true;
    }
    if (tp.status === 'production') {
      seenMissionOutros.push(ticketId);
    }
  }

  const seenChapterIntros: number[] = [];
  if (anyProgress || progress.currentSprint > 1) {
    for (let s = 1; s <= progress.currentSprint; s += 1) {
      seenChapterIntros.push(s);
    }
  }

  return {
    ...createDefaultRpgState(),
    started: anyProgress || progress.currentSprint > 1,
    acceptedTicketIds,
    seenChapterIntros,
    seenMissionOutros,
  };
}

function hasExistingCampaignProgress(
  progress: TrackProgressState | undefined,
  rpg: RpgProgressState,
): boolean {
  if (rpg.acceptedTicketIds.length > 0 || rpg.seenChapterIntros.length > 0) {
    return true;
  }
  if (!progress) return false;
  if (progress.currentSprint > 1) return true;
  return Object.values(progress.ticketProgress).some(
    (tp) => tp.status !== 'todo' && tp.status !== 'backlog',
  );
}

function validateLogicState(raw: unknown): LogicProgressState | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.introSeen !== 'boolean') return null;
  if (typeof raw.skippedToInternship !== 'boolean') return null;
  if (!isStringArray(raw.reasoningSolvedIds)) return null;
  if (!isStringArray(raw.completedPhaseIds)) return null;
  if (!isRecord(raw.drafts)) return null;
  for (const val of Object.values(raw.drafts)) {
    if (typeof val !== 'string') return null;
  }
  if (!isRecord(raw.hintsUsed)) return null;
  for (const val of Object.values(raw.hintsUsed)) {
    if (!isFiniteNonNegInt(val) || val > 2) return null;
  }

  const defaults = createDefaultLogicState();
  const drafts: Record<string, string> = { ...defaults.drafts };
  const hintsUsed: Record<string, number> = { ...defaults.hintsUsed };
  for (const [k, v] of Object.entries(raw.drafts)) {
    drafts[k] = v as string;
  }
  for (const [k, v] of Object.entries(raw.hintsUsed)) {
    hintsUsed[k] = v as number;
  }
  // Ensure every current phase has a draft and hint entry forward-compatibly.
  for (const phase of LOGIC_PHASES) {
    if (!(phase.id in drafts)) {
      drafts[phase.id] = phase.codeChallenge.starterCode;
    }
    if (!(phase.id in hintsUsed)) {
      hintsUsed[phase.id] = 0;
    }
  }

  return {
    introSeen: raw.introSeen,
    skippedToInternship: raw.skippedToInternship,
    reasoningSolvedIds: [...raw.reasoningSolvedIds],
    completedPhaseIds: [...raw.completedPhaseIds],
    drafts,
    hintsUsed,
  };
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

  const schemaVersion = parsed.schemaVersion;
  if (schemaVersion !== 1 && schemaVersion !== 2) {
    return {
      ok: false,
      error: `Versão de backup não suportada (${String(schemaVersion)}). Esperado schemaVersion: 1 ou 2.`,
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

  let rpg: RpgProgressState;
  if (schemaVersion === 1) {
    const baseTrackProgress = validatedTracks[track.id];
    rpg = baseTrackProgress
      ? migrateRpgFromTrackProgress(baseTrackProgress)
      : createDefaultRpgState();
  } else {
    const validatedRpg = validateRpgState(parsed.rpg);
    if (!validatedRpg) {
      return {
        ok: false,
        error: 'Dados de campanha RPG inválidos no backup.',
      };
    }
    rpg = validatedRpg;
  }

  let logic: LogicProgressState;
  if (parsed.logic === undefined) {
    const legacyProgress = validatedTracks[track.id];
    const hasProgress = hasExistingCampaignProgress(legacyProgress, rpg);
    logic = hasProgress
      ? {
          ...createDefaultLogicState(),
          introSeen: true,
          skippedToInternship: true,
        }
      : createDefaultLogicState();
  } else {
    const validatedLogic = validateLogicState(parsed.logic);
    if (!validatedLogic) {
      return {
        ok: false,
        error: 'Dados da Academia de Lógica inválidos no backup.',
      };
    }
    logic = validatedLogic;
  }

  const activeView =
    schemaVersion === 2 &&
    typeof parsed.activeView === 'string' &&
    VALID_VIEWS.has(parsed.activeView)
      ? (parsed.activeView as GameState['activeView'])
      : 'rpg';

  const normalized: GameState = {
    schemaVersion: 2,
    activeTrackId: parsed.activeTrackId as TrackId,
    activeView,
    activeChannelId:
      typeof parsed.activeChannelId === 'string' ? parsed.activeChannelId : 'geral',
    selectedTicketId:
      typeof parsed.selectedTicketId === 'string' || parsed.selectedTicketId === null
        ? parsed.selectedTicketId
        : null,
    tracks: validatedTracks as Record<TrackId, TrackProgressState>,
    rpg,
    logic,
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
