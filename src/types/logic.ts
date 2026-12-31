import type { TestCaseSpec } from './domain';

export interface LogicReasoningOption {
  id: string;
  label: string;
  feedback: string;
}

export interface LogicReasoningChallenge {
  kind: 'predict_output' | 'spot_bug';
  prompt: string;
  codeSnippet: string;
  options: LogicReasoningOption[];
  correctOptionId: string;
  takeaway: string;
}

export interface LogicCodeChallenge {
  prompt: string;
  signature: string;
  starterCode: string;
  tests: TestCaseSpec[];
  hints: [string, string];
}

export interface LogicPhaseDefinition {
  id: string;
  order: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  topic: string;
  xp: number;
  conceptTitle: string;
  conceptSummary: string;
  conceptExample: string;
  reasoning: LogicReasoningChallenge;
  codeChallenge: LogicCodeChallenge;
}

export interface LogicProgressState {
  introSeen: boolean;
  skippedToInternship: boolean;
  reasoningSolvedIds: string[];
  completedPhaseIds: string[];
  drafts: Record<string, string>;
  hintsUsed: Record<string, number>;
}
