import { LOGIC_PHASES } from '../data/logic/logicPhases';
import type { LogicPhaseDefinition, LogicProgressState } from '../types/logic';

export interface LogicStats {
  completedCount: number;
  totalCount: number;
  percent: number;
  logicXp: number;
  maxLogicXp: number;
}

export function createDefaultLogicState(): LogicProgressState {
  const drafts: Record<string, string> = {};
  const hintsUsed: Record<string, number> = {};
  for (const phase of LOGIC_PHASES) {
    drafts[phase.id] = phase.codeChallenge.starterCode;
    hintsUsed[phase.id] = 0;
  }
  return {
    introSeen: false,
    skippedToInternship: false,
    reasoningSolvedIds: [],
    completedPhaseIds: [],
    drafts,
    hintsUsed,
  };
}

export function isLogicAcademyComplete(logic: LogicProgressState): boolean {
  return LOGIC_PHASES.every((phase) => logic.completedPhaseIds.includes(phase.id));
}

export function isInternshipUnlocked(logic: LogicProgressState): boolean {
  return logic.skippedToInternship || isLogicAcademyComplete(logic);
}

export function isLogicPhaseUnlocked(
  phaseId: string,
  logic: LogicProgressState,
): boolean {
  const idx = LOGIC_PHASES.findIndex((p) => p.id === phaseId);
  if (idx === -1) return false;
  if (idx === 0) return true;
  if (logic.skippedToInternship) return true;
  const prevPhase = LOGIC_PHASES[idx - 1];
  return logic.completedPhaseIds.includes(prevPhase.id);
}

export function getNextLogicPhase(logic: LogicProgressState): LogicPhaseDefinition {
  const pending = LOGIC_PHASES.find(
    (phase) => !logic.completedPhaseIds.includes(phase.id),
  );
  return pending ?? LOGIC_PHASES[LOGIC_PHASES.length - 1];
}

export function getLogicStats(logic: LogicProgressState): LogicStats {
  const totalCount = LOGIC_PHASES.length;
  let completedCount = 0;
  let logicXp = 0;
  let maxLogicXp = 0;

  for (const phase of LOGIC_PHASES) {
    maxLogicXp += phase.xp;
    if (logic.completedPhaseIds.includes(phase.id)) {
      completedCount += 1;
      logicXp += phase.xp;
    }
  }

  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  return {
    completedCount,
    totalCount,
    percent,
    logicXp,
    maxLogicXp,
  };
}
