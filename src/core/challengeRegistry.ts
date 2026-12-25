import type { ChallengeKind } from '../types/domain';

export interface ChallengeHandlerDescriptor {
  kind: ChallengeKind;
  label: string;
  available: boolean;
}

const CHALLENGE_HANDLERS: Record<ChallengeKind, ChallengeHandlerDescriptor> = {
  'code-python': {
    kind: 'code-python',
    label: 'Python',
    available: true,
  },
  'security-audit': {
    kind: 'security-audit',
    label: 'Auditoria AppSec',
    available: false,
  },
  'architecture-design': {
    kind: 'architecture-design',
    label: 'System Design',
    available: false,
  },
  'sql-query': {
    kind: 'sql-query',
    label: 'SQL & Dados',
    available: false,
  },
};

export function getChallengeHandler(kind: ChallengeKind): ChallengeHandlerDescriptor {
  return CHALLENGE_HANDLERS[kind];
}

export function isChallengeKindAvailable(kind: ChallengeKind): boolean {
  return CHALLENGE_HANDLERS[kind].available;
}
