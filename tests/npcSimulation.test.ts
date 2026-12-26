import { describe, expect, it } from 'vitest';
import { OFFICE_NPCS } from '../src/rpg/officeMap';
import {
  createNpcSimulation,
  getLiveNpcPositions,
  stepNpcSimulation,
  type NpcSimContext,
} from '../src/rpg/npcSimulation';

function baseCtx(overrides: Partial<NpcSimContext> = {}): NpcSimContext {
  return {
    currentSprint: 1,
    incidentActive: false,
    objectiveNpcId: null,
    playerPos: { x: 1, y: 13 }, // far corner so proximity pause doesn't interfere
    squadTrust: 60,
    paused: false,
    ...overrides,
  };
}

function advance(
  sim: ReturnType<typeof createNpcSimulation>,
  seconds: number,
  ctx: NpcSimContext,
) {
  const step = 0.05;
  const count = Math.round(seconds / step);
  for (let i = 0; i < count; i += 1) {
    stepNpcSimulation(sim, step, ctx);
  }
}

describe('npcSimulation', () => {
  it('spawns all 4 NPCs at their OFFICE_NPCS home tiles', () => {
    const sim = createNpcSimulation(2026);
    const live = getLiveNpcPositions(sim);
    for (const npc of OFFICE_NPCS) {
      expect(live[npc.id]).toEqual({ x: npc.x, y: npc.y });
      expect(sim.actors[npc.id].state).toBe('working');
    }
  });

  it('cycles through intent cue -> walking -> working without overlapping claimed spots', () => {
    const sim = createNpcSimulation(2026);
    const ctx = baseCtx();
    let sawIntentCue = false;
    let sawWalking = false;

    for (let i = 0; i < 400; i += 1) {
      stepNpcSimulation(sim, 0.05, ctx);
      const owners = Object.values(sim.claimedSpots);
      // Each claimed spot key belongs to exactly one owner (Record guarantees uniqueness)
      // Also confirm no actor claims two spots simultaneously.
      expect(new Set(owners).size).toBe(owners.length);

      for (const actor of Object.values(sim.actors)) {
        if (actor.state === 'intent' && actor.intentCue) {
          sawIntentCue = true;
        }
        if (actor.state === 'walking' && actor.moving) {
          sawWalking = true;
        }
      }
    }

    expect(sawIntentCue).toBe(true);
    expect(sawWalking).toBe(true);
  });

  it('rushes Diego to Server Room console during P0 incidentActive', () => {
    const sim = createNpcSimulation(2026);
    // Start Diego away from console first
    sim.actors.diego.x = 20;
    sim.actors.diego.y = 12;

    const ctx = baseCtx({ incidentActive: true });
    stepNpcSimulation(sim, 0.05, ctx);
    expect(sim.actors.diego.state).toBe('alert_rush');
    expect(sim.actors.diego.intentCue?.icon).toBe('alert');

    advance(sim, 10, ctx);
    expect(Math.hypot(sim.actors.diego.x - 4, sim.actors.diego.y - 3)).toBeLessThan(0.35);
  });

  it('pauses movement and turns toward player when player is nearby', () => {
    const sim = createNpcSimulation(2026);
    const ctx = baseCtx({ playerPos: { x: 6, y: 9 } }); // right below Helena at (6,8)
    advance(sim, 3, ctx);

    expect(sim.actors.helena.x).toBe(6);
    expect(sim.actors.helena.y).toBe(8);
    expect(sim.actors.helena.facing).toBe('down');
    expect(sim.actors.helena.moving).toBe(false);
  });

  it('anchors the active quest-giver at their home desk', () => {
    const sim = createNpcSimulation(2026);
    const ctx = baseCtx({ objectiveNpcId: 'helena' });
    advance(sim, 6, ctx);

    expect(sim.actors.helena.x).toBe(6);
    expect(sim.actors.helena.y).toBe(8);
    expect(sim.actors.helena.state).toBe('working');
  });

  it('recovers from a blocked path after timeout by releasing spot claim cleanly', () => {
    const sim = createNpcSimulation(2026);
    // Put Helena walking toward (7,8) with player standing directly on (7,8)
    sim.actors.helena.state = 'walking';
    sim.actors.helena.x = 6;
    sim.actors.helena.y = 8;
    sim.actors.helena.targetSpotId = 'whiteboard_left';
    sim.actors.helena.path = [{ x: 7, y: 8 }];
    sim.claimedSpots['whiteboard_left'] = 'helena';

    // Block with another NPC so proximity pause doesn't override deadlock recovery.
    sim.actors.rafael.x = 7;
    sim.actors.rafael.y = 8;
    sim.actors.rafael.state = 'working';
    sim.actors.rafael.stateTimerSec = 99;

    const blockerCtx = baseCtx({ playerPos: { x: 1, y: 13 } });
    advance(sim, 1.5, blockerCtx);

    expect(sim.actors.helena.state).toBe('working');
    expect(sim.actors.helena.path).toEqual([]);
    expect(sim.claimedSpots['whiteboard_left']).toBeUndefined();
  });
});
