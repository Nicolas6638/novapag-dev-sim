import type { PersonaId } from '../types/domain';
import { OFFICE_NPCS, findTilePath, type TilePoint } from './officeMap';

export type NpcBehaviorState =
  | 'working'
  | 'intent'
  | 'walking'
  | 'alert_rush'
  | 'talking';

export type NpcIntentCue = {
  icon: 'coffee' | 'board' | 'review' | 'sync' | 'alert' | 'chat';
  label: string;
};

export interface NpcActorState {
  id: PersonaId;
  x: number;
  y: number;
  facing: 'down' | 'up' | 'left' | 'right';
  state: NpcBehaviorState;
  intentCue: NpcIntentCue | null;
  emote: string | null;
  emoteUntilSec: number;
  targetSpotId: string | null;
  targetPos: TilePoint | null;
  path: TilePoint[];
  stateTimerSec: number;
  blockedTimerSec: number;
  moving: boolean;
}

export interface NpcSimContext {
  currentSprint: 1 | 2 | 3 | 4;
  incidentActive: boolean;
  objectiveNpcId: PersonaId | null;
  playerPos: TilePoint;
  squadTrust: number;
  paused: boolean;
  deployCelebrationUntilSec?: number;
}

export interface NpcSimulationState {
  clockSec: number;
  actors: Record<PersonaId, NpcActorState>;
  claimedSpots: Record<string, PersonaId>;
  seed: number;
}

interface WaypointSpec {
  id: string;
  x: number;
  y: number;
  arriveFacing: 'down' | 'up' | 'left' | 'right';
  cue: NpcIntentCue;
  arriveEmote?: string;
  home?: boolean;
}

const WAYPOINTS: Record<PersonaId, WaypointSpec[]> = {
  helena: [
    {
      id: 'helena_home',
      x: 6,
      y: 8,
      arriveFacing: 'down',
      cue: { icon: 'review', label: 'Mesa' },
      home: true,
    },
    {
      id: 'whiteboard_left',
      x: 11,
      y: 8,
      arriveFacing: 'up',
      cue: { icon: 'board', label: 'Quadro' },
      arriveEmote: '✓',
    },
    {
      id: 'checkout_review',
      x: 5,
      y: 10,
      arriveFacing: 'left',
      cue: { icon: 'review', label: 'Review' },
      arriveEmote: '…',
    },
    {
      id: 'coffee_a',
      x: 20,
      y: 11,
      arriveFacing: 'right',
      cue: { icon: 'coffee', label: 'Café' },
      arriveEmote: '☕',
    },
  ],
  rafael: [
    {
      id: 'rafael_home',
      x: 16,
      y: 9,
      arriveFacing: 'left',
      cue: { icon: 'sync', label: 'Mesa' },
      home: true,
    },
    {
      id: 'whiteboard_mid',
      x: 12,
      y: 8,
      arriveFacing: 'up',
      cue: { icon: 'board', label: 'Quadro' },
      arriveEmote: '✓',
    },
    {
      id: 'qa_sync',
      x: 18,
      y: 5,
      arriveFacing: 'up',
      cue: { icon: 'chat', label: 'Sync' },
      arriveEmote: '…',
    },
    {
      id: 'coffee_b',
      x: 20,
      y: 12,
      arriveFacing: 'right',
      cue: { icon: 'coffee', label: 'Café' },
      arriveEmote: '☕',
    },
  ],
  camila: [
    {
      id: 'camila_home',
      x: 19,
      y: 4,
      arriveFacing: 'down',
      cue: { icon: 'review', label: 'QA' },
      home: true,
    },
    {
      id: 'whiteboard_right',
      x: 13,
      y: 8,
      arriveFacing: 'up',
      cue: { icon: 'board', label: 'Quadro' },
      arriveEmote: '✓',
    },
    {
      id: 'coffee_a',
      x: 20,
      y: 11,
      arriveFacing: 'right',
      cue: { icon: 'coffee', label: 'Café' },
      arriveEmote: '☕',
    },
    {
      id: 'corridor_check',
      x: 15,
      y: 4,
      arriveFacing: 'left',
      cue: { icon: 'sync', label: 'Rota' },
    },
  ],
  diego: [
    {
      id: 'diego_home',
      x: 5,
      y: 4,
      arriveFacing: 'down',
      cue: { icon: 'sync', label: 'Ops' },
      home: true,
    },
    {
      id: 'server_console',
      x: 4,
      y: 3,
      arriveFacing: 'left',
      cue: { icon: 'alert', label: 'Logs' },
      arriveEmote: '✓',
    },
    {
      id: 'server_door',
      x: 5,
      y: 6,
      arriveFacing: 'down',
      cue: { icon: 'review', label: 'Check' },
    },
    {
      id: 'coffee_b',
      x: 20,
      y: 12,
      arriveFacing: 'right',
      cue: { icon: 'coffee', label: 'Café' },
      arriveEmote: '☕',
    },
  ],
};

const INITIAL_STAGGER: Record<PersonaId, number> = {
  helena: 1.6,
  rafael: 3.2,
  camila: 4.8,
  diego: 2.5,
};

const NORMAL_SPEED = 1.85;
const RUSH_SPEED = 2.9;
const PROXIMITY_PAUSE_DIST = 2.15;
const BLOCKED_TIMEOUT_SEC = 1.2;

function nextSeeded(sim: NpcSimulationState): number {
  sim.seed = (sim.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(sim.seed ^ (sim.seed >>> 15), 1 | sim.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function facingToward(from: TilePoint, to: TilePoint): 'down' | 'up' | 'left' | 'right' {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}

function releaseActorClaim(sim: NpcSimulationState, actorId: PersonaId): void {
  for (const [spotId, owner] of Object.entries(sim.claimedSpots)) {
    if (owner === actorId) {
      delete sim.claimedSpots[spotId];
    }
  }
}

function findHomeWaypoint(id: PersonaId): WaypointSpec {
  return WAYPOINTS[id].find((w) => w.home) ?? WAYPOINTS[id][0];
}

function findWaypointById(actorId: PersonaId, spotId: string | null): WaypointSpec | null {
  if (!spotId) return null;
  return WAYPOINTS[actorId].find((w) => w.id === spotId) ?? null;
}

function pickNextWaypoint(sim: NpcSimulationState, actor: NpcActorState): WaypointSpec | null {
  const home = findHomeWaypoint(actor.id);
  const atHome = Math.hypot(actor.x - home.x, actor.y - home.y) < 0.35;
  const candidates = WAYPOINTS[actor.id].filter((wp) => {
    const owner = sim.claimedSpots[wp.id];
    if (owner && owner !== actor.id) return false;
    if (Math.hypot(actor.x - wp.x, actor.y - wp.y) < 0.35) return false;
    return true;
  });

  if (candidates.length === 0) return null;
  // Bias gently toward returning home when away so NPCs cycle cleanly around their desks.
  if (!atHome && nextSeeded(sim) < 0.52) {
    const homeFree = candidates.find((c) => c.home);
    if (homeFree) return homeFree;
  }
  const idx = Math.floor(nextSeeded(sim) * candidates.length);
  return candidates[idx];
}

function isTileBlockedByOther(
  sim: NpcSimulationState,
  selfId: PersonaId,
  nextTile: TilePoint,
  playerPos: TilePoint,
): boolean {
  if (Math.hypot(playerPos.x - nextTile.x, playerPos.y - nextTile.y) < 0.72) {
    return true;
  }
  for (const other of Object.values(sim.actors)) {
    if (other.id === selfId) continue;
    if (Math.hypot(other.x - nextTile.x, other.y - nextTile.y) < 0.72) {
      return true;
    }
  }
  return false;
}

export function createNpcSimulation(seed = 2026): NpcSimulationState {
  const actors = {} as Record<PersonaId, NpcActorState>;
  for (const npc of OFFICE_NPCS) {
    actors[npc.id] = {
      id: npc.id,
      x: npc.x,
      y: npc.y,
      facing: npc.facing,
      state: 'working',
      intentCue: null,
      emote: null,
      emoteUntilSec: 0,
      targetSpotId: null,
      targetPos: null,
      path: [],
      stateTimerSec: INITIAL_STAGGER[npc.id],
      blockedTimerSec: 0,
      moving: false,
    };
  }
  return {
    clockSec: 0,
    actors,
    claimedSpots: {},
    seed,
  };
}

export function stepNpcSimulation(
  sim: NpcSimulationState,
  rawDtSec: number,
  ctx: NpcSimContext,
): void {
  const dt = Math.max(0, Math.min(0.05, rawDtSec));
  if (ctx.paused || dt === 0) {
    for (const actor of Object.values(sim.actors)) {
      actor.moving = false;
    }
    return;
  }

  sim.clockSec += dt;
  const celebrationActive =
    ctx.deployCelebrationUntilSec !== undefined &&
    ctx.deployCelebrationUntilSec > sim.clockSec;

  const orderedIds: PersonaId[] = ['helena', 'rafael', 'camila', 'diego'];

  for (const id of orderedIds) {
    const actor = sim.actors[id];
    actor.moving = false;

    if (actor.emote && sim.clockSec >= actor.emoteUntilSec) {
      actor.emote = null;
    }

    // Priority 1: P0 Incident rush for Diego (shared alert state across office)
    if (ctx.incidentActive) {
      if (id === 'diego') {
        const consoleWp = WAYPOINTS.diego.find((w) => w.id === 'server_console')!;
        const distToConsole = Math.hypot(actor.x - consoleWp.x, actor.y - consoleWp.y);
        if (distToConsole > 0.2) {
          if (actor.state !== 'alert_rush' || actor.targetSpotId !== consoleWp.id) {
            releaseActorClaim(sim, id);
            sim.claimedSpots[consoleWp.id] = id;
            actor.targetSpotId = consoleWp.id;
            actor.targetPos = { x: consoleWp.x, y: consoleWp.y };
            actor.path = findTilePath(
              { x: Math.round(actor.x), y: Math.round(actor.y) },
              actor.targetPos,
              true,
            );
            actor.state = 'alert_rush';
            actor.intentCue = { icon: 'alert', label: 'P0!' };
            actor.blockedTimerSec = 0;
          }
          // Step briskly along rush path
          if (actor.path.length > 0) {
            const next = actor.path[0];
            const dx = next.x - actor.x;
            const dy = next.y - actor.y;
            const dist = Math.hypot(dx, dy);
            actor.facing = facingToward(actor, next);
            if (dist <= RUSH_SPEED * dt + 0.05) {
              actor.x = next.x;
              actor.y = next.y;
              actor.path.shift();
              if (actor.path.length === 0) {
                actor.facing = consoleWp.arriveFacing;
                actor.state = 'working';
                actor.emote = '!!';
                actor.emoteUntilSec = sim.clockSec + 2.5;
              }
            } else {
              actor.x += (dx / dist) * RUSH_SPEED * dt;
              actor.y += (dy / dist) * RUSH_SPEED * dt;
              actor.moving = true;
            }
          }
          continue;
        }
        actor.state = 'working';
        actor.intentCue = { icon: 'alert', label: 'P0!' };
        actor.facing = consoleWp.arriveFacing;
        continue;
      } else if (!actor.emote) {
        actor.emote = '!';
        actor.emoteUntilSec = sim.clockSec + 1.4;
      }
    } else if (actor.state === 'alert_rush') {
      releaseActorClaim(sim, id);
      actor.state = 'working';
      actor.intentCue = null;
      actor.path = [];
      actor.stateTimerSec = 2.0;
    }

    // Priority 2: Deploy celebration near player
    if (celebrationActive) {
      const distPlayer = Math.hypot(actor.x - ctx.playerPos.x, actor.y - ctx.playerPos.y);
      if (distPlayer <= 6.5) {
        actor.facing = facingToward(actor, ctx.playerPos);
        actor.emote = '★';
        actor.emoteUntilSec = ctx.deployCelebrationUntilSec ?? sim.clockSec + 1.0;
        actor.moving = false;
        continue;
      }
    }

    // Priority 3: Player proximity courtesy pause (never run away from player interaction)
    const distToPlayer = Math.hypot(actor.x - ctx.playerPos.x, actor.y - ctx.playerPos.y);
    if (distToPlayer <= PROXIMITY_PAUSE_DIST) {
      actor.facing = facingToward(actor, ctx.playerPos);
      actor.moving = false;
      continue;
    }

    // Priority 4: Active quest giver returns smoothly to home anchor and holds position
    const home = findHomeWaypoint(id);
    if (ctx.objectiveNpcId === id) {
      const distHome = Math.hypot(actor.x - home.x, actor.y - home.y);
      if (distHome <= 0.25) {
        actor.x = home.x;
        actor.y = home.y;
        actor.facing = home.arriveFacing;
        actor.state = 'working';
        actor.intentCue = null;
        actor.path = [];
        releaseActorClaim(sim, id);
        actor.targetSpotId = null;
        actor.targetPos = null;
        actor.stateTimerSec = 2.0;
        continue;
      }
      if (actor.targetSpotId !== home.id || actor.state !== 'walking') {
        releaseActorClaim(sim, id);
        actor.targetSpotId = home.id;
        actor.targetPos = { x: home.x, y: home.y };
        actor.path = findTilePath(
          { x: Math.round(actor.x), y: Math.round(actor.y) },
          actor.targetPos,
          true,
        );
        actor.state = actor.path.length > 0 ? 'walking' : 'working';
        actor.intentCue = null;
        actor.blockedTimerSec = 0;
      }
    }

    // Priority 5: Normal autonomous routine state machine
    if (actor.state === 'working') {
      actor.intentCue = null;
      actor.stateTimerSec -= dt;
      if (actor.stateTimerSec <= 0) {
        const nextWp = pickNextWaypoint(sim, actor);
        if (!nextWp) {
          actor.stateTimerSec = 2.5;
          continue;
        }
        releaseActorClaim(sim, id);
        sim.claimedSpots[nextWp.id] = id;
        actor.targetSpotId = nextWp.id;
        actor.targetPos = { x: nextWp.x, y: nextWp.y };
        actor.state = 'intent';
        actor.intentCue = nextWp.cue;
        actor.stateTimerSec = 1.1;
        actor.facing = facingToward(actor, nextWp);
        actor.blockedTimerSec = 0;
      }
      continue;
    }

    if (actor.state === 'intent') {
      actor.stateTimerSec -= dt;
      if (actor.stateTimerSec <= 0) {
        if (!actor.targetPos) {
          releaseActorClaim(sim, id);
          actor.state = 'working';
          actor.intentCue = null;
          actor.stateTimerSec = 3.0;
          continue;
        }
        const path = findTilePath(
          { x: Math.round(actor.x), y: Math.round(actor.y) },
          actor.targetPos,
          true,
        );
        if (path.length === 0) {
          releaseActorClaim(sim, id);
          actor.targetSpotId = null;
          actor.targetPos = null;
          actor.state = 'working';
          actor.intentCue = null;
          actor.blockedTimerSec = 0;
          actor.stateTimerSec = 2.4;
          continue;
        }
        actor.path = path;
        actor.state = 'walking';
        actor.blockedTimerSec = 0;
      }
      continue;
    }

    if (actor.state === 'walking') {
      if (actor.path.length === 0) {
        const arrivedWp = findWaypointById(id, actor.targetSpotId);
        if (arrivedWp) {
          actor.x = arrivedWp.x;
          actor.y = arrivedWp.y;
          actor.facing = arrivedWp.arriveFacing;
          if (arrivedWp.home) {
            releaseActorClaim(sim, id);
          }
          if (arrivedWp.arriveEmote) {
            actor.emote = arrivedWp.arriveEmote;
            actor.emoteUntilSec = sim.clockSec + 2.2;
          } else if (ctx.squadTrust >= 70 && nextSeeded(sim) < 0.35) {
            actor.emote = '♥';
            actor.emoteUntilSec = sim.clockSec + 1.8;
          }
        }
        actor.state = 'working';
        actor.intentCue = null;
        actor.targetPos = null;
        actor.stateTimerSec = 4.5 + nextSeeded(sim) * 3.0;
        actor.blockedTimerSec = 0;
        continue;
      }

      const nextTile = actor.path[0];
      if (isTileBlockedByOther(sim, id, nextTile, ctx.playerPos)) {
        actor.blockedTimerSec += dt;
        if (actor.blockedTimerSec >= BLOCKED_TIMEOUT_SEC) {
          // Deadlock recovery: release claim cleanly and replan later
          releaseActorClaim(sim, id);
          actor.path = [];
          actor.targetSpotId = null;
          actor.targetPos = null;
          actor.state = 'working';
          actor.intentCue = null;
          actor.emote = '…';
          actor.emoteUntilSec = sim.clockSec + 1.5;
          actor.stateTimerSec = 2.0;
          actor.blockedTimerSec = 0;
        }
        continue;
      }

      actor.blockedTimerSec = 0;
      const dx = nextTile.x - actor.x;
      const dy = nextTile.y - actor.y;
      const dist = Math.hypot(dx, dy);
      actor.facing = facingToward(actor, nextTile);

      if (dist <= NORMAL_SPEED * dt + 0.04) {
        actor.x = nextTile.x;
        actor.y = nextTile.y;
        actor.path.shift();
      } else {
        actor.x += (dx / dist) * NORMAL_SPEED * dt;
        actor.y += (dy / dist) * NORMAL_SPEED * dt;
        actor.moving = true;
      }
    }
  }
}

export function getLiveNpcPositions(
  sim: NpcSimulationState,
): Record<PersonaId, TilePoint> {
  return {
    helena: { x: sim.actors.helena.x, y: sim.actors.helena.y },
    rafael: { x: sim.actors.rafael.x, y: sim.actors.rafael.y },
    camila: { x: sim.actors.camila.x, y: sim.actors.camila.y },
    diego: { x: sim.actors.diego.x, y: sim.actors.diego.y },
  };
}
