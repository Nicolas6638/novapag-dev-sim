import { describe, expect, it } from 'vitest';
import { getChallengeHandler, isChallengeKindAvailable } from '../src/core/challengeRegistry';
import { TRACK_ROADMAP } from '../src/data/tracks/catalog';

describe('challengeRegistry & catalog', () => {
  it('enables only code-python in Phase 1', () => {
    expect(isChallengeKindAvailable('code-python')).toBe(true);
    expect(getChallengeHandler('code-python').label).toBe('Python');
    expect(isChallengeKindAvailable('security-audit')).toBe(false);
    expect(isChallengeKindAvailable('architecture-design')).toBe(false);
    expect(isChallengeKindAvailable('sql-query')).toBe(false);
  });

  it('lists Python active and security/system-design roadmap tracks as coming-soon', () => {
    expect(TRACK_ROADMAP.find((t) => t.id === 'python')?.status).toBe('active');
    expect(TRACK_ROADMAP.find((t) => t.id === 'security')?.status).toBe('coming-soon');
    expect(TRACK_ROADMAP.find((t) => t.id === 'system-design')?.status).toBe('coming-soon');
  });
});
