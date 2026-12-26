import { describe, expect, it } from 'vitest';
import {
  OFFICE_NPCS,
  OFFICE_STATIONS,
  PLAYER_SPAWN,
  findNearbyInteractable,
  findTilePath,
  isWalkableTile,
} from '../src/rpg/officeMap';

describe('officeMap', () => {
  it('marks walls and desks non-walkable and spawn walkable', () => {
    expect(isWalkableTile(0, 0)).toBe(false);
    expect(isWalkableTile(4, 10)).toBe(false); // player_pc desk
    expect(isWalkableTile(PLAYER_SPAWN.x, PLAYER_SPAWN.y)).toBe(true);
  });

  it('guarantees every NPC and interactive station is reachable from PLAYER_SPAWN', () => {
    for (const npc of OFFICE_NPCS) {
      const path = findTilePath(PLAYER_SPAWN, { x: npc.x, y: npc.y });
      expect(path.length, `NPC ${npc.id} should be reachable`).toBeGreaterThan(0);
    }

    for (const station of OFFICE_STATIONS) {
      const path = findTilePath(PLAYER_SPAWN, { x: station.x, y: station.y });
      expect(path.length, `Station ${station.id} should be reachable`).toBeGreaterThan(0);
    }
  });

  it('finds nearby interactable when player stands adjacent to PC or Helena', () => {
    const nearPc = findNearbyInteractable(4, 11);
    expect(nearPc?.id).toBe('player_pc');

    const nearHelena = findNearbyInteractable(6, 9);
    expect(nearHelena?.id).toBe('helena');

    const farAway = findNearbyInteractable(12, 12);
    expect(farAway).toBeNull();
  });
});
