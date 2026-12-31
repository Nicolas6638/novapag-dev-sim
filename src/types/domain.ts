export type TrackId =
  | 'python'
  | 'security'
  | 'system-design'
  | 'sql-data'
  | 'networking-apis'
  | 'devops-cloud';

export type ChallengeKind =
  | 'code-python'
  | 'security-audit'
  | 'architecture-design'
  | 'sql-query';

export type TicketType =
  | 'feature'
  | 'bugfix'
  | 'refactor'
  | 'performance'
  | 'incident';

export type RankTier = 'Trainee' | 'Estagiário' | 'Júnior' | 'Pleno' | 'Sênior';

export type ColumnStatus =
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'in_review'
  | 'production';

export type PersonaId = 'helena' | 'rafael' | 'camila' | 'diego';

export interface PersonaDefinition {
  id: PersonaId;
  name: string;
  role: string;
  initials: string;
  accent: string;
}

export interface TestCaseSpec {
  id: string;
  label: string;
  scenario: string;
  hidden: boolean;
  code: string;
  checkMutation?: boolean;
  maxDurationMs?: number;
}

export type ReviewRuleKind =
  | 'require_symbol'
  | 'require_ast_node'
  | 'max_nesting'
  | 'max_function_lines'
  | 'min_functions'
  | 'require_type_hints'
  | 'require_docstring'
  | 'no_bare_except'
  | 'no_builtin_shadow'
  | 'no_mutable_default'
  | 'prefer_pythonic_hint'
  | 'custom_check';

export interface ReviewRuleSpec {
  id: string;
  severity: 'blocking' | 'suggestion';
  message: string;
  kind: ReviewRuleKind;
  target?: string;
  value?: number | string;
}

export interface TicketDefinition {
  id: string;
  trackId: TrackId;
  sprintNumber: 1 | 2 | 3 | 4;
  tier: RankTier;
  challengeKind: ChallengeKind;
  type: TicketType;
  title: string;
  topic: string;
  xp: number;
  cleanCodeBonusXp: number;
  businessContext: string;
  techBrief: string;
  acceptanceCriteria: string[];
  signature: string;
  starterCode: string;
  publicTests: TestCaseSpec[];
  hiddenTests: TestCaseSpec[];
  reviewRules: ReviewRuleSpec[];
  hints: [string, string, string];
  unlockAfterCompletedCount?: number;
  stackTrace?: string;
  incidentAlert?: string;
}

export interface SprintDefinition {
  number: 1 | 2 | 3 | 4;
  tier: RankTier;
  title: string;
  planningMessage: string;
  reviewMessage: string;
  promotionMessage: string;
}

export interface TrackRoadmapItem {
  id: TrackId;
  title: string;
  squadName: string;
  description: string;
  status: 'active' | 'coming-soon';
  phaseLabel: string;
  plannedTopics: string[];
}

export interface TrackChannelDefinition {
  id: string;
  label: string;
  topic: string;
}

export interface TrackDefinition {
  id: TrackId;
  title: string;
  squadName: string;
  status: 'active';
  channels: TrackChannelDefinition[];
  personas: PersonaDefinition[];
  sprints: SprintDefinition[];
  tickets: TicketDefinition[];
}

export interface RawTestOutcome {
  id: string;
  label: string;
  scenario: string;
  hidden: boolean;
  passed: boolean;
  expected?: string;
  actual?: string;
  message?: string;
  durationMs: number;
}

export interface RawReviewFinding {
  id: string;
  severity: 'blocking' | 'suggestion';
  message: string;
  line?: number;
}

export interface RawEvaluationResponse {
  requestId: string;
  status: 'ok' | 'syntax_error' | 'runtime_error' | 'timeout';
  stdout: string;
  stderr: string;
  traceback?: string;
  tests: RawTestOutcome[];
  findings: RawReviewFinding[];
  totalDurationMs: number;
  timedOut?: boolean;
}

export type PipelineStageStatus =
  | 'idle'
  | 'running'
  | 'passed'
  | 'warning'
  | 'failed';

export interface AdaptedEvaluation {
  mode: 'local' | 'pr';
  status: RawEvaluationResponse['status'];
  stdout: string;
  stderr: string;
  traceback?: string;
  localTests: RawTestOutcome[];
  qaTests: RawTestOutcome[];
  blockingComments: RawReviewFinding[];
  suggestionComments: RawReviewFinding[];
  cleanCodeEligible: boolean;
  approved: boolean;
  pipeline: {
    lint: PipelineStageStatus;
    unit: PipelineStageStatus;
    qa: PipelineStageStatus;
    review: PipelineStageStatus;
  };
  totalDurationMs: number;
}

export interface TicketProgress {
  status: ColumnStatus;
  draftCode: string;
  hintsUsed: number;
  prAttempts: number;
  completedAt?: string;
  cleanCodeEarned: boolean;
  firstTryApproved: boolean;
  lastEvaluation?: AdaptedEvaluation;
}

export interface TrackProgressState {
  currentSprint: 1 | 2 | 3 | 4;
  sprintReviewsSeen: number[];
  ticketProgress: Record<string, TicketProgress>;
  incidentAlertedSprints: number[];
  dailyDismissedKey?: string;
}

import type { AvatarId, RpgProgressState } from './rpg';
import type { LogicProgressState } from './logic';
export type { AvatarId, RpgProgressState, LogicProgressState };

export interface GameState {
  schemaVersion: 2;
  activeTrackId: TrackId;
  activeView: 'rpg' | 'board' | 'chat' | 'workspace' | 'career';
  activeChannelId: string;
  selectedTicketId: string | null;
  tracks: Record<TrackId, TrackProgressState>;
  rpg: RpgProgressState;
  logic: LogicProgressState;
  pendingSprintReview: (1 | 2 | 3 | 4) | null;
  lastSavedAt: string;
}
