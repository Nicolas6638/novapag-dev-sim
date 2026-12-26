import type { PersonaId } from '../types/domain';
import type { StationId } from '../types/rpg';

export const MAP_COLS = 24;
export const MAP_ROWS = 15;
export const TILE_SIZE = 32;

export type TileKind =
  | 'wall'
  | 'glass_wall'
  | 'floor_wood'
  | 'floor_tech'
  | 'floor_carpet'
  | 'floor_corridor'
  | 'desk'
  | 'server_rack'
  | 'plant'
  | 'coffee'
  | 'whiteboard'
  | 'door_locked'
  | 'war_screen';

export interface TilePoint {
  x: number;
  y: number;
}

export interface OfficeNpcSpec {
  id: PersonaId;
  name: string;
  role: string;
  x: number;
  y: number;
  facing: 'down' | 'up' | 'left' | 'right';
}

export interface OfficeStationSpec {
  id: StationId;
  label: string;
  x: number;
  y: number;
  width?: number;
}

export const PLAYER_SPAWN: TilePoint = { x: 5, y: 11 };

export const OFFICE_NPCS: OfficeNpcSpec[] = [
  { id: 'helena', name: 'Helena', role: 'Tech Lead', x: 6, y: 8, facing: 'down' },
  { id: 'rafael', name: 'Rafael', role: 'PM / PO', x: 16, y: 9, facing: 'left' },
  { id: 'camila', name: 'Camila', role: 'QA', x: 19, y: 4, facing: 'down' },
  { id: 'diego', name: 'Diego', role: 'DevOps / SRE', x: 5, y: 4, facing: 'down' },
];

export const OFFICE_STATIONS: OfficeStationSpec[] = [
  { id: 'player_pc', label: 'Seu PC', x: 4, y: 10 },
  { id: 'server_terminal', label: 'Terminal de Servidores', x: 3, y: 3 },
  { id: 'coffee_machine', label: 'Máquina de Café', x: 21, y: 11 },
  { id: 'sprint_board', label: 'Quadro da Sprint', x: 11, y: 7 },
  { id: 'door_security', label: 'Ala Cibersegurança (Em breve)', x: 10, y: 1 },
  { id: 'door_system_design', label: 'Ala System Design (Em breve)', x: 14, y: 1 },
];

const SOLID_TILES = new Set<TileKind>([
  'wall',
  'glass_wall',
  'desk',
  'server_rack',
  'plant',
  'coffee',
  'whiteboard',
  'door_locked',
  'war_screen',
]);

function createOfficeGrid(): TileKind[][] {
  const grid: TileKind[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => 'floor_wood' as TileKind),
  );

  // Outer perimeter walls
  for (let x = 0; x < MAP_COLS; x += 1) {
    grid[0][x] = 'wall';
    grid[1][x] = 'wall';
    grid[MAP_ROWS - 1][x] = 'wall';
  }
  for (let y = 0; y < MAP_ROWS; y += 1) {
    grid[y][0] = 'wall';
    grid[y][MAP_COLS - 1] = 'wall';
  }

  // Upper corridor strip
  for (let x = 7; x <= 16; x += 1) {
    for (let y = 2; y <= 5; y += 1) {
      grid[y][x] = 'floor_corridor';
    }
  }

  // Locked expansion wing doors on top wall
  grid[1][10] = 'door_locked';
  grid[1][14] = 'door_locked';

  // Server Room (top-left: x=1..6, y=2..5)
  for (let x = 1; x <= 6; x += 1) {
    for (let y = 2; y <= 5; y += 1) {
      grid[y][x] = 'floor_tech';
    }
  }
  grid[2][1] = 'server_rack';
  grid[2][2] = 'server_rack';
  grid[2][3] = 'server_rack';
  grid[2][5] = 'server_rack';
  grid[3][1] = 'server_rack';
  grid[3][3] = 'desk'; // server_terminal
  // Glass divider between server room and main floor, doorway at x=4,5
  grid[5][1] = 'glass_wall';
  grid[5][2] = 'glass_wall';
  grid[5][3] = 'glass_wall';
  grid[5][6] = 'glass_wall';

  // QA & Finance Wing (top-right: x=17..22, y=2..5)
  for (let x = 17; x <= 22; x += 1) {
    for (let y = 2; y <= 5; y += 1) {
      grid[y][x] = 'floor_carpet';
    }
  }
  grid[2][20] = 'war_screen';
  grid[2][21] = 'war_screen';
  grid[3][20] = 'desk';
  grid[3][21] = 'desk';
  grid[5][21] = 'glass_wall';
  grid[5][22] = 'glass_wall';

  // Central carpet & sprint hub
  for (let x = 9; x <= 14; x += 1) {
    for (let y = 7; y <= 11; y += 1) {
      grid[y][x] = 'floor_carpet';
    }
  }
  grid[7][11] = 'whiteboard'; // sprint_board
  grid[7][12] = 'whiteboard';

  // Helena's desk (mid-left)
  grid[7][6] = 'desk';
  grid[7][7] = 'desk';

  // Rafael's desk (mid-right)
  grid[8][16] = 'desk';
  grid[8][17] = 'desk';

  // Player's Checkout / Engineering workstation (bottom-left)
  grid[10][3] = 'desk';
  grid[10][4] = 'desk'; // player_pc

  // Coffee corner (bottom-right)
  for (let x = 19; x <= 22; x += 1) {
    for (let y = 10; y <= 13; y += 1) {
      grid[y][x] = 'floor_corridor';
    }
  }
  grid[11][21] = 'coffee'; // coffee_machine
  grid[12][21] = 'desk';

  // Decorative plants (kept clear of doorways and interact points)
  grid[2][8] = 'plant';
  grid[2][16] = 'plant';
  grid[13][1] = 'plant';
  grid[13][8] = 'plant';
  grid[13][16] = 'plant';
  grid[13][22] = 'plant';

  // War Room decorative screens on central north wall edges (still open!)
  grid[1][2] = 'war_screen';
  grid[1][3] = 'war_screen';
  grid[1][4] = 'war_screen';
  grid[1][19] = 'war_screen';
  grid[1][20] = 'war_screen';

  return grid;
}

export const OFFICE_GRID: TileKind[][] = createOfficeGrid();

export function getTileAt(tx: number, ty: number): TileKind {
  if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) {
    return 'wall';
  }
  return OFFICE_GRID[ty][tx];
}

export function isNpcAt(tx: number, ty: number): boolean {
  return OFFICE_NPCS.some((npc) => npc.x === tx && npc.y === ty);
}

export function isWalkableTile(tx: number, ty: number, ignoreNpc = false): boolean {
  const tile = getTileAt(tx, ty);
  if (SOLID_TILES.has(tile)) return false;
  if (!ignoreNpc && isNpcAt(tx, ty)) return false;
  return true;
}

export type LiveNpcPositions = Partial<Record<PersonaId, TilePoint>>;

export function getTargetPosition(
  targetId: PersonaId | StationId,
  liveNpcs?: LiveNpcPositions,
): TilePoint | null {
  const npc = OFFICE_NPCS.find((n) => n.id === targetId);
  if (npc) {
    const live = liveNpcs?.[npc.id];
    return live ? { x: live.x, y: live.y } : { x: npc.x, y: npc.y };
  }
  const station = OFFICE_STATIONS.find((s) => s.id === targetId);
  if (station) return { x: station.x, y: station.y };
  return null;
}

export function getTargetInteractPoint(
  targetId: PersonaId | StationId,
  from: TilePoint = PLAYER_SPAWN,
  liveNpcs?: LiveNpcPositions,
): TilePoint {
  const target = getTargetPosition(targetId, liveNpcs);
  if (!target) return from;
  const rx = Math.round(target.x);
  const ry = Math.round(target.y);
  const dirs = [
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
  ];
  const liveTiles = liveNpcs
    ? Object.values(liveNpcs)
        .filter((p): p is TilePoint => Boolean(p))
        .map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }))
    : null;

  const candidates = dirs
    .map((d) => ({ x: rx + d.x, y: ry + d.y }))
    .filter((p) => {
      if (!isWalkableTile(p.x, p.y, Boolean(liveNpcs))) return false;
      if (liveTiles && liveTiles.some((lt) => lt.x === p.x && lt.y === p.y)) {
        return false;
      }
      return true;
    });

  if (candidates.length === 0) return { x: rx, y: ry };
  candidates.sort(
    (a, b) =>
      Math.abs(a.x - from.x) +
      Math.abs(a.y - from.y) -
      (Math.abs(b.x - from.x) + Math.abs(b.y - from.y)),
  );
  return candidates[0];
}

export function findTilePath(
  start: TilePoint,
  goal: TilePoint,
  ignoreNpc = false,
): TilePoint[] {
  const sx = Math.round(start.x);
  const sy = Math.round(start.y);
  let gx = Math.round(goal.x);
  let gy = Math.round(goal.y);

  if (gx < 0 || gy < 0 || gx >= MAP_COLS || gy >= MAP_ROWS) return [];

  if (!isWalkableTile(gx, gy, ignoreNpc)) {
    const dirs = [
      { x: 0, y: 1 },
      { x: 0, y: -1 },
      { x: 1, y: 0 },
      { x: -1, y: 0 },
    ];
    const neighbors = dirs
      .map((d) => ({ x: gx + d.x, y: gy + d.y }))
      .filter((p) => isWalkableTile(p.x, p.y, ignoreNpc));
    if (neighbors.length === 0) return [];
    neighbors.sort(
      (a, b) =>
        Math.abs(a.x - sx) + Math.abs(a.y - sy) - (Math.abs(b.x - sx) + Math.abs(b.y - sy)),
    );
    gx = neighbors[0].x;
    gy = neighbors[0].y;
  }

  if (sx === gx && sy === gy) return [];

  const queue: TilePoint[] = [{ x: sx, y: sy }];
  const visited = new Set<string>([`${sx},${sy}`]);
  const parent = new Map<string, TilePoint>();
  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === gx && cur.y === gy) {
      const path: TilePoint[] = [];
      let node: TilePoint | undefined = cur;
      while (node && !(node.x === sx && node.y === sy)) {
        path.push(node);
        node = parent.get(`${node.x},${node.y}`);
      }
      return path.reverse();
    }

    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      const key = `${nx},${ny}`;
      if (visited.has(key) || !isWalkableTile(nx, ny, ignoreNpc)) continue;
      visited.add(key);
      parent.set(key, cur);
      queue.push({ x: nx, y: ny });
    }
  }

  return [];
}

export type NearbyInteractable =
  | { kind: 'npc'; id: PersonaId; label: string; x: number; y: number }
  | { kind: 'station'; id: StationId; label: string; x: number; y: number };

export function findNearbyInteractable(
  px: number,
  py: number,
  liveNpcs?: LiveNpcPositions,
): NearbyInteractable | null {
  const candidates: Array<NearbyInteractable & { dist: number }> = [];

  for (const npc of OFFICE_NPCS) {
    const pos = liveNpcs?.[npc.id] ?? npc;
    const dist = Math.hypot(pos.x - px, pos.y - py);
    if (dist <= 1.65) {
      candidates.push({
        kind: 'npc',
        id: npc.id,
        label: `Falar com ${npc.name}`,
        x: pos.x,
        y: pos.y,
        dist,
      });
    }
  }

  for (const station of OFFICE_STATIONS) {
    const dist = Math.hypot(station.x - px, station.y - py);
    if (dist <= 1.65) {
      candidates.push({
        kind: 'station',
        id: station.id,
        label: station.label,
        x: station.x,
        y: station.y,
        dist,
      });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.dist - b.dist);
  const { dist: _d, ...best } = candidates[0];
  return best;
}

export function findInteractableAtTile(
  tx: number,
  ty: number,
  liveNpcs?: LiveNpcPositions,
): NearbyInteractable | null {
  if (liveNpcs) {
    let bestNpc: { npc: (typeof OFFICE_NPCS)[number]; pos: TilePoint; dist: number } | null = null;
    for (const npc of OFFICE_NPCS) {
      const pos = liveNpcs[npc.id] ?? npc;
      const dist = Math.hypot(pos.x - tx, pos.y - ty);
      if (dist <= 0.85 && (!bestNpc || dist < bestNpc.dist)) {
        bestNpc = { npc, pos, dist };
      }
    }
    if (bestNpc) {
      return {
        kind: 'npc',
        id: bestNpc.npc.id,
        label: `Falar com ${bestNpc.npc.name}`,
        x: bestNpc.pos.x,
        y: bestNpc.pos.y,
      };
    }
  } else {
    const npc = OFFICE_NPCS.find((n) => n.x === tx && n.y === ty);
    if (npc) {
      return {
        kind: 'npc',
        id: npc.id,
        label: `Falar com ${npc.name}`,
        x: npc.x,
        y: npc.y,
      };
    }
  }

  const station = OFFICE_STATIONS.find((s) => s.x === tx && s.y === ty);
  if (station) {
    return {
      kind: 'station',
      id: station.id,
      label: station.label,
      x: station.x,
      y: station.y,
    };
  }
  // Allow clicking right neighbor of sprint board whiteboard
  if (tx === 12 && ty === 7) {
    return {
      kind: 'station',
      id: 'sprint_board',
      label: 'Quadro da Sprint',
      x: 11,
      y: 7,
    };
  }
  return null;
}
