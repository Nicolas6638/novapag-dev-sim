import type { PersonaId } from '../types/domain';
import type { AvatarId, MoodId, StationId } from '../types/rpg';
import {
  MAP_COLS,
  MAP_ROWS,
  OFFICE_GRID,
  OFFICE_NPCS,
  OFFICE_STATIONS,
  TILE_SIZE,
  type NearbyInteractable,
} from './officeMap';
import type { NpcActorState } from './npcSimulation';

// Game-Anything Cozy Pixel palette ("Crisp sprites, copper light and berry shadows")
const CP = {
  ink: '#38243a',
  outline: '#41273a',
  night: '#302033',
  shadow: '#52334a',
  wall: '#694555',
  brick: '#80515d',
  brickAlt: '#754b5b',
  mortar: '#9b6263',
  plank: '#a96a5e',
  plankAlt: '#9e6257',
  plankSeam: '#7d474b',
  high: '#dc9d6d',
  ground: '#d48764',
  surface: '#f9ce9e',
  glaze: '#f6c580',
  cream: '#fff0bf',
  white: '#fff8db',
  accent: '#ae4f43',
  danger: '#b83b4d',
  dangerDark: '#6f2234',
  success: '#35614e',
  sage: '#83976a',
  leaf: '#576f59',
  leafHi: '#b5c289',
  glass: '#775c73',
  steel: '#5c526e',
  steelDark: '#473e59',
  steelLight: '#8d7881',
  teal: '#3f7371',
  plum: '#6b3e5c',
} as const;

export const AVATAR_PALETTES: Record<
  AvatarId,
  {
    label: string;
    shirt: string;
    shirtShade: string;
    hair: string;
    skin: string;
    accent: string;
  }
> = {
  dev_cyan: {
    label: 'Ciano',
    shirt: '#4b8fa6',
    shirtShade: '#34667a',
    hair: '#38243a',
    skin: '#efd4aa',
    accent: '#9bd2db',
  },
  dev_amber: {
    label: 'Âmbar',
    shirt: '#d99345',
    shirtShade: '#a36429',
    hair: '#4f291c',
    skin: '#d9a473',
    accent: '#f6c580',
  },
  dev_violet: {
    label: 'Violeta',
    shirt: '#7f5b8f',
    shirtShade: '#573a66',
    hair: '#301d3b',
    skin: '#f2d8bf',
    accent: '#caa8d9',
  },
  dev_emerald: {
    label: 'Esmeralda',
    shirt: '#4e8a6b',
    shirtShade: '#335f4a',
    hair: '#2b1e24',
    skin: '#a9744d',
    accent: '#97cfa8',
  },
};

const NPC_PALETTES: Record<
  PersonaId,
  {
    shirt: string;
    shirtShade: string;
    hair: string;
    skin: string;
    accent: string;
    glasses?: boolean;
    headset?: boolean;
  }
> = {
  helena: {
    shirt: '#546b8f',
    shirtShade: '#394966',
    hair: '#302033',
    skin: '#efd4aa',
    accent: '#b7c7de',
    glasses: true,
  },
  rafael: {
    shirt: '#4f8564',
    shirtShade: '#345c44',
    hair: '#4f2d1e',
    skin: '#cc9262',
    accent: '#a9cfa2',
  },
  camila: {
    shirt: '#d99345',
    shirtShade: '#9e622a',
    hair: '#7d3a2c',
    skin: '#f5d9bc',
    accent: '#fff0bf',
    headset: true,
  },
  diego: {
    shirt: '#ae4f43',
    shirtShade: '#78322c',
    hair: '#261c24',
    skin: '#9e6946',
    accent: '#f0b199',
    headset: true,
  },
};

export interface OfficeWorldSignals {
  completedCount: number;
  cleanCodeCount: number;
  incidentsResolved: number;
  squadTrust: number;
  choicesMade: Record<string, string>;
  sprintTicketStatuses: Array<
    'backlog' | 'todo' | 'in_progress' | 'in_review' | 'production'
  >;
  sprintCleanFlags: boolean[];
  deployCelebrationUntilMs: number;
  deployTargetStation?: 'player_pc' | 'server_terminal';
}

export interface ClickMarkState {
  x: number;
  y: number;
  startedAt: number;
  fadeOutAt: number | null;
}

export interface OfficeSceneParams {
  timeMs: number;
  currentSprint: 1 | 2 | 3 | 4;
  themeMode: 'day' | 'dusk' | 'night';
  incidentActive: boolean;
  player: {
    x: number;
    y: number;
    facing: 'down' | 'up' | 'left' | 'right';
    moving: boolean;
    avatarId: AvatarId;
  };
  npcs?: NpcActorState[];
  worldSignals?: OfficeWorldSignals;
  reducedMotion?: boolean;
  objectiveTargetId: PersonaId | StationId | null;
  objectiveUrgent: boolean;
  nearby: NearbyInteractable | null;
  clickMark?: ClickMarkState | null;
}

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
): void {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  edge: string = CP.outline,
  hi?: string,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  ctx.fillStyle = edge;
  ctx.fillRect(rx, ry, rw, rh);
  if (rw > 2 && rh > 2) {
    ctx.fillStyle = fill;
    ctx.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);
  }
  if (hi && rw > 2 && rh > 3) {
    ctx.fillStyle = hi;
    ctx.fillRect(rx + 1, ry + 1, rw - 2, 1);
  }
}

// Seeded tiny PRNG for crisp pixel wood/tile variation
function seededHash(x: number, y: number): number {
  let n = Math.imul(x + 17, 374761393) + Math.imul(y + 31, 668265263);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Cached background canvas per sprint + themeMode
let cachedFloorCanvas: HTMLCanvasElement | null = null;
let cachedFloorKey = '';

function drawArchedWindow(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  w: number,
  h: number,
  themeMode: 'day' | 'dusk' | 'night',
): void {
  const skyTop =
    themeMode === 'night'
      ? '#2d2342'
      : themeMode === 'dusk'
        ? '#5b395c'
        : '#8c6980';
  const skyMid =
    themeMode === 'night'
      ? '#3d3057'
      : themeMode === 'dusk'
        ? '#a66573'
        : '#b88388';
  const skyLow =
    themeMode === 'night'
      ? '#5b4363'
      : themeMode === 'dusk'
        ? '#e09d7b'
        : '#e6b18f';

  // Outer plum frame + arched pixel corners
  pxRect(ctx, wx, wy + 2, w, h - 2, CP.outline);
  pxRect(ctx, wx + 2, wy, w - 4, h, CP.outline);
  // Sky bands
  pxRect(ctx, wx + 3, wy + 3, w - 6, h - 6, skyTop);
  pxRect(ctx, wx + 3, wy + Math.floor(h * 0.36), w - 6, Math.floor(h * 0.32), skyMid);
  pxRect(ctx, wx + 3, wy + Math.floor(h * 0.68), w - 6, h - 3 - Math.floor(h * 0.68), skyLow);

  // Subtle São Paulo pixel skyline silhouettes
  const buildings = [
    { ox: 5, bw: 9, bh: 18 },
    { ox: 16, bw: 11, bh: 24 },
    { ox: 29, bw: 8, bh: 15 },
    { ox: 39, bw: 12, bh: 22 },
  ];
  for (const b of buildings) {
    if (b.ox + b.bw > w - 4) continue;
    pxRect(ctx, wx + b.ox, wy + h - 4 - b.bh, b.bw, b.bh, '#523850');
    if (themeMode !== 'day' || b.bh > 20) {
      pxRect(ctx, wx + b.ox + 2, wy + h - b.bh, 2, 3, CP.glaze);
      pxRect(ctx, wx + b.ox + 5, wy + h - b.bh + 6, 2, 3, CP.cream);
    }
  }

  // Mullion crossbars + copper sill
  pxRect(ctx, wx + Math.floor(w / 2) - 1, wy + 2, 2, h - 4, CP.outline);
  pxRect(ctx, wx + 2, wy + Math.floor(h * 0.56), w - 4, 2, CP.outline);
  pxRect(ctx, wx - 2, wy + h - 2, w + 4, 4, CP.high);
  pxRect(ctx, wx - 2, wy + h + 2, w + 4, 1, CP.outline);
}

function getOfficeFloorCache(
  currentSprint: 1 | 2 | 3 | 4,
  themeMode: 'day' | 'dusk' | 'night',
): HTMLCanvasElement {
  const key = `s${currentSprint}:${themeMode}`;
  if (cachedFloorCanvas && cachedFloorKey === key) return cachedFloorCanvas;

  const width = MAP_COLS * TILE_SIZE;
  const height = MAP_ROWS * TILE_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  // 1. Floor tiles (including beneath props)
  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      const s = TILE_SIZE;
      const px = tx * s;
      const py = ty * s;
      const gridKind = OFFICE_GRID[ty][tx];

      const isServer = tx <= 6 && ty <= 5;
      const isQa = tx >= 17 && ty <= 5;
      const isCopa = tx >= 19 && ty >= 10;
      const isCarpet = gridKind === 'floor_carpet' && !isQa;

      if (isServer) {
        // Cool slate-berry riveted Server Room floor
        const alt = (tx + ty) % 2 === 0;
        pxRect(ctx, px, py, s, s, alt ? '#534a66' : '#4a415c');
        pxRect(ctx, px, py, s, 1, '#685c7d');
        pxRect(ctx, px, py, 1, s, '#625777');
        pxRect(ctx, px + s - 1, py, 1, s, '#362e45');
        pxRect(ctx, px, py + s - 1, s, 1, '#362e45');
        // Corner rivets
        pxRect(ctx, px + 3, py + 3, 2, 2, '#7d7091');
        pxRect(ctx, px + s - 5, py + 3, 2, 2, '#7d7091');
        pxRect(ctx, px + 3, py + s - 5, 2, 2, '#7d7091');
        pxRect(ctx, px + s - 5, py + s - 5, 2, 2, '#7d7091');
      } else if (isQa) {
        // Sage-slate QA & Finance floor (dimmer in Sprint 1, warmer from Sprint 2+)
        const alt = (tx + ty) % 2 === 0;
        const lit = currentSprint >= 2;
        pxRect(
          ctx,
          px,
          py,
          s,
          s,
          lit ? (alt ? '#68786d' : '#5e6d63') : alt ? '#4e4659' : '#463f52',
        );
        pxRect(ctx, px + 2, py + 2, s - 4, s - 4, lit ? '#5f6f64' : '#474052');
        pxRect(ctx, px, py, s, 1, lit ? '#849682' : '#5b5266');
        pxRect(ctx, px, py + s - 1, s, 1, '#38243a');
      } else if (isCopa) {
        // Warm ceramic checkerboard Copa tiles
        const alt = (tx + ty) % 2 === 0;
        pxRect(ctx, px, py, s, s, alt ? '#d8a87e' : '#c6936b');
        pxRect(ctx, px, py, s, 2, alt ? '#edd0ad' : '#dba880');
        pxRect(ctx, px, py + s - 1, s, 1, '#9c6c4f');
        pxRect(ctx, px + s - 1, py, 1, s, '#9c6c4f');
      } else if (isCarpet) {
        // Berry-terracotta woven central Sprint Hub rug
        const alt = (tx + ty) % 2 === 0;
        pxRect(ctx, px, py, s, s, alt ? '#8c4d5e' : '#7f4455');
        pxRect(ctx, px + 4, py + 4, s - 8, s - 8, '#733b4b');
        pxRect(ctx, px + 14, py + 14, 4, 4, '#a16067');
      } else {
        // Cozy Pixel copper wood planks (authentic cozy-pixel scene.mjs palette)
        const h1 = seededHash(tx, ty);
        const h2 = seededHash(tx + 9, ty + 3);
        pxRect(ctx, px, py, s, s, (tx + ty) % 2 === 0 ? CP.plank : CP.plankAlt);
        // Horizontal plank bands (3 planks per 32px tile)
        for (const oy of [0, 11, 22]) {
          pxRect(ctx, px, py + oy, s, 1, CP.high);
          pxRect(ctx, px, py + oy + 10, s, 1, CP.plankSeam);
        }
        // Staggered vertical plank seams
        const seam1 = Math.floor(6 + h1 * 18);
        const seam2 = Math.floor(4 + h2 * 22);
        pxRect(ctx, px + seam1, py, 1, 11, CP.plankSeam);
        pxRect(ctx, px + seam2, py + 11, 1, 11, CP.plankSeam);
        // Tiny warm grain flecks
        if (h1 > 0.4) {
          pxRect(ctx, px + Math.floor(h2 * 22) + 2, py + 5, 4, 1, '#c98863');
        }
        if (h2 > 0.5) {
          pxRect(ctx, px + Math.floor(h1 * 20) + 3, py + 16, 5, 1, '#8a5050');
        }
      }
    }
  }

  // 2. Central Sprint Hub rug trim, golden corner diamonds & cream tassels
  const rx = 9 * TILE_SIZE;
  const ry = 7 * TILE_SIZE;
  const rw = 6 * TILE_SIZE;
  const rh = 5 * TILE_SIZE;
  pxRect(ctx, rx, ry, rw, 3, CP.outline);
  pxRect(ctx, rx, ry + rh - 3, rw, 3, CP.outline);
  pxRect(ctx, rx, ry, 3, rh, CP.outline);
  pxRect(ctx, rx + rw - 3, ry, 3, rh, CP.outline);
  pxRect(ctx, rx + 3, ry + 3, rw - 6, 2, CP.glaze);
  pxRect(ctx, rx + 3, ry + rh - 5, rw - 6, 2, CP.glaze);
  pxRect(ctx, rx + 3, ry + 3, 2, rh - 6, CP.glaze);
  pxRect(ctx, rx + rw - 5, ry + 3, 2, rh - 6, CP.glaze);
  // Cream pixel tassels on left and right edges
  for (let fy = ry + 6; fy < ry + rh - 6; fy += 8) {
    pxRect(ctx, rx - 4, fy, 4, 3, CP.cream);
    pxRect(ctx, rx + rw, fy, 4, 3, CP.cream);
    pxRect(ctx, rx - 4, fy + 3, 4, 1, CP.outline);
    pxRect(ctx, rx + rw, fy + 3, 4, 1, CP.outline);
  }
  // Golden pixel center emblem
  const rcx = rx + rw / 2;
  const rcy = ry + Math.round(rh * 0.58);
  pxRect(ctx, rcx - 28, rcy - 1, 56, 2, '#b07168');
  pxRect(ctx, rcx - 10, rcy - 10, 20, 20, '#965162');
  pxRect(ctx, rcx - 6, rcy - 6, 12, 12, CP.glaze);
  pxRect(ctx, rcx - 3, rcy - 3, 6, 6, '#733b4b');

  // 3. Plum-brick perimeter walls (cozy-pixel style!)
  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      if (OFFICE_GRID[ty][tx] !== 'wall') continue;
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;

      if (ty <= 1) {
        pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, CP.wall);
        // Brick courses
        for (let by = 0; by < TILE_SIZE; by += 8) {
          const offset = (by / 8 + ty) % 2 === 0 ? 0 : -8;
          for (let bx = offset; bx < TILE_SIZE; bx += 16) {
            const drawX = Math.max(0, bx);
            const drawW = Math.min(TILE_SIZE, bx + 15) - drawX;
            if (drawW <= 0) continue;
            pxRect(
              ctx,
              px + drawX,
              py + by,
              drawW,
              7,
              (tx + by) % 3 === 0 ? CP.brick : CP.brickAlt,
            );
            pxRect(ctx, px + drawX, py + by, drawW, 1, CP.mortar);
          }
        }
        if (ty === 0) {
          pxRect(ctx, px, py, TILE_SIZE, 6, CP.night);
          pxRect(ctx, px, py + 6, TILE_SIZE, 2, '#9b6263');
        }
        if (ty === 1) {
          // Warm copper baseboard + dark ink floor trim
          pxRect(ctx, px, py + TILE_SIZE - 8, TILE_SIZE, 3, CP.high);
          pxRect(ctx, px, py + TILE_SIZE - 5, TILE_SIZE, 5, CP.outline);
        }
      } else {
        // Side and bottom berry-plum framing walls
        pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, CP.night);
        pxRect(ctx, px + 3, py + 2, TILE_SIZE - 6, TILE_SIZE - 4, CP.wall);
        if (tx === 0) {
          pxRect(ctx, px + TILE_SIZE - 4, py, 2, TILE_SIZE, CP.high);
          pxRect(ctx, px + TILE_SIZE - 2, py, 2, TILE_SIZE, CP.outline);
        } else if (tx === MAP_COLS - 1) {
          pxRect(ctx, px, py, 2, TILE_SIZE, CP.outline);
          pxRect(ctx, px + 2, py, 2, TILE_SIZE, CP.mortar);
        } else if (ty === MAP_ROWS - 1) {
          pxRect(ctx, px, py, TILE_SIZE, 2, CP.outline);
          pxRect(ctx, px, py + 2, TILE_SIZE, 3, CP.high);
        }
      }
    }
  }

  // 4. Arched cozy skyline windows on north brick wall (flanking the locked expansion doors)
  drawArchedWindow(ctx, 7 * TILE_SIZE + 6, 12, 52, 42, themeMode);
  drawArchedWindow(ctx, 16 * TILE_SIZE + 6, 12, 52, 42, themeMode);

  // Crisp berry wall shadow strip directly under the north wall
  pxRect(ctx, TILE_SIZE, 2 * TILE_SIZE, (MAP_COLS - 2) * TILE_SIZE, 6, 'rgba(56, 36, 58, 0.36)');
  pxRect(ctx, TILE_SIZE, 2 * TILE_SIZE + 6, (MAP_COLS - 2) * TILE_SIZE, 4, 'rgba(56, 36, 58, 0.18)');

  // 5. Diagonal stepped-scanline warm sunlight shafts from the two arched windows (no blur!)
  if (themeMode !== 'night') {
    const beamColor =
      themeMode === 'dusk' ? 'rgba(246, 165, 120, 0.12)' : 'rgba(255, 232, 178, 0.13)';
    for (const bx of [7 * TILE_SIZE + 6, 16 * TILE_SIZE + 6]) {
      for (let step = 0; step < 18; step += 1) {
        const y = 2 * TILE_SIZE + step * 6;
        const x = bx - step * 3;
        const w = 50 + step * 2;
        pxRect(ctx, x, y, w, 4, beamColor);
      }
    }
  }

  cachedFloorCanvas = canvas;
  cachedFloorKey = key;
  return canvas;
}

function drawWallPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  dotColor: string,
): void {
  ctx.save();
  ctx.font = 'bold 8.5px monospace';
  const w = Math.max(58, Math.ceil(ctx.measureText(text).width) + 22);
  const h = 15;
  const x = Math.round(cx - w / 2);
  const y = Math.round(cy - h / 2);
  pxBox(ctx, x, y, w, h, CP.surface, CP.outline, CP.cream);
  pxRect(ctx, x + 1, y + h - 2, w - 2, 1, '#bd775e');
  pxRect(ctx, x + 4, y + 6, 3, 3, dotColor);
  pxRect(ctx, x + w - 7, y + 6, 3, 3, dotColor);
  ctx.fillStyle = CP.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.round(cx), Math.round(cy) + 0.5);
  ctx.restore();
}

function drawSteppedLampLight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  // Authentic pixel-stepped warm copper light (zero blurry gradients!)
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha * 0.45;
  ctx.fillRect(rx - radius, ry - Math.round(radius * 0.6), radius * 2, Math.round(radius * 1.2));
  ctx.globalAlpha = alpha * 0.7;
  const r2 = Math.round(radius * 0.66);
  ctx.fillRect(rx - r2, ry - Math.round(r2 * 0.6), r2 * 2, Math.round(r2 * 1.2));
  ctx.globalAlpha = alpha;
  const r3 = Math.round(radius * 0.36);
  ctx.fillRect(rx - r3, ry - Math.round(r3 * 0.6), r3 * 2, Math.round(r3 * 1.2));
  ctx.restore();
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  kind: string,
  tx: number,
  ty: number,
  params: OfficeSceneParams,
  lampQueue: Array<{ x: number; y: number; r: number; color: string; alpha: number }>,
): void {
  const s = TILE_SIZE;
  const px = tx * s;
  const py = ty * s;
  const t = params.reducedMotion ? 0 : params.timeMs;
  const signals = params.worldSignals;

  if (kind === 'glass_wall') {
    pxRect(ctx, px, py + 24, s, 6, CP.shadow);
    pxRect(ctx, px, py + 7, s, 17, 'rgba(176, 152, 186, 0.42)');
    pxRect(ctx, px + 3, py + 8, 4, 15, 'rgba(255, 240, 191, 0.35)');
    pxRect(ctx, px, py + 7, s, 2, CP.cream);
    pxRect(ctx, px, py + 6, s, 1, CP.outline);
    pxBox(ctx, px, py + 22, s, 7, CP.steel, CP.outline, CP.steelLight);
    // Story choice memory badge on Server Room glass (x=3, y=5)
    if (tx === 3 && ty === 5 && signals?.choicesMade.ch1_p0_response) {
      if (signals.choicesMade.ch1_p0_response === 'int_cents') {
        // Gleaming gold pixel coin badge!
        pxBox(ctx, px + 11, py + 11, 10, 10, CP.glaze, CP.outline, CP.white);
        pxRect(ctx, px + 14, py + 13, 4, 6, '#c48333');
        pxRect(ctx, px + 15, py + 14, 2, 4, CP.cream);
      } else {
        // Red warning pixel tag
        pxBox(ctx, px + 11, py + 11, 10, 10, CP.danger, CP.outline, '#e87886');
        pxRect(ctx, px + 15, py + 13, 2, 4, CP.cream);
        pxRect(ctx, px + 15, py + 18, 2, 2, CP.cream);
      }
    }
    // Server Room commemorative 99.99% uptime plaque on glass (x=2, y=5)
    if (tx === 2 && ty === 5 && (signals?.incidentsResolved ?? 0) > 0) {
      pxBox(ctx, px + 3, py + 10, 26, 11, CP.success, CP.outline, '#6cb08c');
      ctx.fillStyle = CP.cream;
      ctx.font = 'bold 6.5px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('99.99%', px + 16, py + 15.5);
    }
    return;
  }

  if (kind === 'door_locked') {
    const isSecurity = tx === 10;
    const base = isSecurity ? CP.plum : CP.teal;
    const hi = isSecurity ? '#9c688a' : '#6ca3a0';
    pxBox(ctx, px + 2, py + 1, s - 4, s - 1, base, CP.outline, hi);
    pxBox(ctx, px + 6, py + 5, s - 12, s - 8, isSecurity ? '#4a2940' : '#284d4b', CP.outline);
    // Tiny copper porthole slit
    pxRect(ctx, px + 12, py + 8, 8, 5, CP.glaze);
    pxRect(ctx, px + 13, py + 9, 4, 2, CP.cream);
    // Brass padlock
    pxRect(ctx, px + 13, py + 15, 6, 3, CP.glaze);
    pxRect(ctx, px + 14, py + 16, 4, 2, '#4a2940');
    pxBox(ctx, px + 12, py + 18, 8, 7, CP.glaze, CP.outline, CP.cream);
    drawWallPlaque(ctx, px + s / 2, py - 15, isSecurity ? 'APPSEC' : 'SYS. DESIGN', base);
    return;
  }

  if (kind === 'server_rack') {
    // Berry drop shadow
    pxRect(ctx, px + 5, py + s - 4, s - 6, 5, CP.shadow);
    pxBox(ctx, px + 3, py + 1, s - 6, s - 3, CP.steel, CP.outline, CP.steelLight);
    pxRect(ctx, px + 4, py + 2, s - 8, 3, CP.steelLight);
    // Slow <= 2 Hz safe pulse during P0
    const blink = Math.floor(t / (params.incidentActive ? 420 : 620) + tx + ty) % 2 === 0;
    for (let row = 0; row < 4; row += 1) {
      pxRect(ctx, px + 6, py + 6 + row * 5, s - 12, 4, '#292136');
      const led = params.incidentActive
        ? blink
          ? '#f06875'
          : CP.dangerDark
        : blink && row % 2 === 0
          ? '#72c995'
          : CP.glaze;
      pxRect(ctx, px + 8, py + 7 + row * 5, 3, 2, led);
      pxRect(ctx, px + 13, py + 7 + row * 5, 2, 2, '#8d7881');
    }
    if (params.incidentActive && !params.reducedMotion) {
      // Stepped pixel smoke/spark puffs (slow 4 fps)
      const frame = Math.floor(t / 250 + tx) % 4;
      pxRect(ctx, px + 10 + frame, py - 2 - frame * 2, 3, 3, '#f6c580');
      pxRect(ctx, px + 18 - frame, py - 4 - frame * 2, 3, 3, '#f06875');
    }
    if (params.incidentActive || params.themeMode === 'night') {
      lampQueue.push({
        x: px + s / 2,
        y: py + 16,
        r: params.incidentActive ? 34 : 26,
        color: params.incidentActive ? '#e85b6d' : '#f6c580',
        alpha: params.incidentActive ? 0.14 : 0.12,
      });
    }
    return;
  }

  if (kind === 'war_screen') {
    pxBox(ctx, px + 1, py + 3, s - 2, s - 7, '#241b2c', CP.outline, '#6b5370');
    const lit =
      params.currentSprint === 4 || tx >= 19 || params.incidentActive;
    pxRect(
      ctx,
      px + 3,
      py + 5,
      s - 6,
      s - 11,
      params.incidentActive ? '#4a1b2b' : lit ? '#1e2c36' : '#3a2d42',
    );
    for (let i = 0; i < 4; i += 1) {
      const h =
        4 + Math.floor(Math.abs(Math.sin(t / 520 + i * 1.15 + tx)) * 10);
      pxRect(
        ctx,
        px + 5 + i * 6,
        py + 21 - h,
        4,
        h,
        params.incidentActive
          ? '#eb6a7a'
          : lit
            ? i % 2 === 0
              ? CP.glaze
              : '#72c995'
            : '#756280',
      );
    }
    if (lit && (params.themeMode !== 'day' || params.incidentActive)) {
      lampQueue.push({
        x: px + s / 2,
        y: py + 16,
        r: 32,
        color: params.incidentActive ? '#e85b6d' : CP.glaze,
        alpha: 0.15,
      });
    }
    return;
  }

  if (kind === 'desk') {
    const isPlayerPc = tx === 4 && ty === 10;
    const isPlayerSideDesk = tx === 3 && ty === 10;
    const isServerTerminal = tx === 3 && ty === 3;
    const isHelenaSideDesk = tx === 7 && ty === 7;
    const isRafaelSideDesk = tx === 17 && ty === 8;

    // Crisp berry floor shadow
    pxRect(ctx, px + 3, py + 23, s - 3, 6, CP.shadow);
    // Desk apron & legs
    pxBox(ctx, px + 2, py + 18, s - 4, 10, '#6e4244', CP.outline);
    pxRect(ctx, px + 4, py + 23, 4, 5, CP.outline);
    pxRect(ctx, px + s - 8, py + 23, 4, 5, CP.outline);
    // Warm copper desk top
    pxBox(ctx, px + 1, py + 8, s - 2, 13, '#b8765b', CP.outline, CP.high);
    pxRect(ctx, px + 3, py + 10, s - 6, 2, '#d4956c');

    if (isPlayerPc) {
      const sprint = params.currentSprint;
      if (sprint === 1) {
        pxBox(ctx, px + 7, py + 1, 18, 12, '#302033', CP.outline, '#6f5370');
        pxRect(ctx, px + 9, py + 3, 14, 8, '#1e2c36');
        pxRect(ctx, px + 11, py + 5, 6, 2, CP.glaze);
        pxRect(ctx, px + 11, py + 8, 9, 2, '#72c995');
      } else if (sprint === 2) {
        pxBox(ctx, px + 1, py + 1, 14, 11, '#302033', CP.outline, '#6f5370');
        pxBox(ctx, px + 17, py + 1, 14, 11, '#302033', CP.outline, '#6f5370');
        pxRect(ctx, px + 3, py + 3, 10, 7, '#72c995');
        pxRect(ctx, px + 19, py + 3, 10, 7, CP.glaze);
      } else {
        pxBox(ctx, px, py, 32, 12, '#2a1d30', CP.outline, '#7c5d80');
        pxRect(
          ctx,
          px + 2,
          py + 2,
          28,
          8,
          sprint === 4 ? '#373161' : '#254a4d',
        );
        pxRect(ctx, px + 4, py + 4, 13, 2, CP.glaze);
        pxRect(ctx, px + 4, py + 7, 20, 2, CP.cream);
      }
      // Keyboard (upgrades at 10+ Clean Code stars!)
      const hasGlowKb = (signals?.cleanCodeCount ?? 0) >= 10;
      pxBox(
        ctx,
        px + 9,
        py + 15,
        14,
        4,
        hasGlowKb ? CP.glaze : CP.cream,
        CP.outline,
      );
      lampQueue.push({
        x: px + s / 2,
        y: py + 14,
        r: params.themeMode === 'night' ? 44 : 28,
        color: CP.glaze,
        alpha: params.themeMode === 'night' ? 0.24 : 0.12,
      });
    } else if (isPlayerSideDesk) {
      // Environmental storytelling trophies from Clean Code stars!
      const clean = signals?.cleanCodeCount ?? 0;
      // Default neat notebook
      pxBox(ctx, px + 4, py + 12, 8, 6, CP.cream, CP.outline);
      if (clean >= 1) {
        // Yellow rubber duck debugging buddy
        pxBox(ctx, px + 14, py + 9, 6, 5, '#f6c580', CP.outline, CP.white);
        pxRect(ctx, px + 19, py + 11, 2, 2, '#ae4f43');
      }
      if (clean >= 3) {
        // Copper coffee mug
        pxBox(ctx, px + 22, py + 10, 6, 6, '#ae4f43', CP.outline, '#dc9d6d');
        pxRect(ctx, px + 23, py + 11, 4, 1, CP.cream);
      }
      if (clean >= 6) {
        // Mini golden trophy
        pxBox(ctx, px + 7, py + 3, 7, 6, CP.glaze, CP.outline, CP.white);
        pxRect(ctx, px + 9, py + 9, 3, 3, '#c48333');
      }
      if (clean >= 10) {
        // Tiny pixel desk succulent
        pxBox(ctx, px + 20, py + 3, 7, 6, CP.leaf, CP.outline, CP.leafHi);
      }
    } else if (isServerTerminal) {
      pxBox(ctx, px + 4, py, 24, 14, '#241b2c', CP.outline, '#7c6582');
      pxRect(
        ctx,
        px + 6,
        py + 2,
        20,
        10,
        params.incidentActive ? '#701f33' : '#264d42',
      );
      pxRect(
        ctx,
        px + 8,
        py + 4,
        11,
        2,
        params.incidentActive ? CP.glaze : '#72c995',
      );
      pxRect(
        ctx,
        px + 8,
        py + 8,
        15,
        2,
        params.incidentActive ? '#f06875' : '#b5e3b0',
      );
      lampQueue.push({
        x: px + s / 2,
        y: py + 10,
        r: 36,
        color: params.incidentActive ? '#e85b6d' : '#72c995',
        alpha: params.incidentActive ? 0.2 : 0.14,
      });
    } else if (isHelenaSideDesk && signals?.choicesMade.ch1_first_pr) {
      // Standard monitor + choice-memory note!
      pxBox(ctx, px + 5, py + 2, 13, 10, '#302033', CP.outline, '#6f5370');
      pxRect(ctx, px + 7, py + 4, 9, 6, '#7ba3b8');
      if (signals.choicesMade.ch1_first_pr === 'clean_careful') {
        // Neat green checklist card
        pxBox(ctx, px + 20, py + 8, 9, 10, '#d7ebd0', CP.outline, CP.white);
        pxRect(ctx, px + 22, py + 10, 5, 1, CP.success);
        pxRect(ctx, px + 22, py + 13, 5, 1, CP.success);
        pxRect(ctx, px + 22, py + 15, 3, 1, CP.success);
      } else {
        // Stacked amber sticky notes
        pxBox(ctx, px + 20, py + 10, 8, 7, CP.glaze, CP.outline, CP.cream);
        pxBox(ctx, px + 22, py + 7, 7, 6, '#dc9d6d', CP.outline);
      }
    } else if (
      isRafaelSideDesk &&
      signals?.choicesMade.ch2_p0_comms === 'transparent_status'
    ) {
      // Green public status page monitor!
      pxBox(ctx, px + 6, py + 1, 20, 12, '#302033', CP.outline, '#6f5370');
      pxRect(ctx, px + 8, py + 3, 16, 8, CP.success);
      pxRect(ctx, px + 10, py + 5, 12, 2, '#95e3a8');
      pxRect(ctx, px + 10, py + 8, 8, 1, CP.cream);
    } else {
      // Standard cozy NPC monitor + tiny ceramic mug
      pxBox(ctx, px + 8, py + 2, 15, 11, '#302033', CP.outline, '#6f5370');
      pxRect(ctx, px + 10, py + 4, 11, 7, '#6f94ab');
      pxRect(ctx, px + 11, py + 5, 4, 2, '#b0dce8');
      pxBox(ctx, px + 25, py + 13, 4, 5, CP.cream, CP.outline);
    }
    return;
  }

  if (kind === 'whiteboard') {
    pxRect(ctx, px + 3, py + 24, s - 4, 5, CP.shadow);
    pxBox(ctx, px + 1, py + 2, s - 2, s - 7, '#80515d', CP.outline, CP.high);
    pxBox(ctx, px + 3, py + 4, s - 6, s - 11, CP.cream, CP.outline);

    // Live Sprint ticket sticky notes mapped across tiles (11,7) and (12,7)!
    if (tx === 11 && signals && signals.sprintTicketStatuses.length > 0) {
      // Draw mini header rule across left board
      pxRect(ctx, px + 4, py + 6, s - 8, 1, '#c98863');
      pxRect(ctx, px + 16, py + 6, 1, 14, '#d9b58f');
      // Group tickets from sprintTicketStatuses
      const todo: number[] = [];
      const active: number[] = [];
      const done: number[] = [];
      signals.sprintTicketStatuses.forEach((st, idx) => {
        if (st === 'production') done.push(idx);
        else if (st === 'in_progress' || st === 'in_review') active.push(idx);
        else todo.push(idx);
      });
      todo.slice(0, 3).forEach((idx, i) => {
        pxBox(ctx, px + 5 + (i % 2) * 5, py + 9 + Math.floor(i / 2) * 6, 4, 4, CP.glaze, CP.outline);
        void idx;
      });
      active.slice(0, 2).forEach((_, i) => {
        pxBox(ctx, px + 18, py + 9 + i * 6, 6, 4, '#dc9d6d', CP.outline);
      });
      // Green done dots count overflows onto tile 12 nicely via static check below
      done.slice(0, 3).forEach((idx, i) => {
        const star = signals.sprintCleanFlags[idx];
        pxBox(ctx, px + 4 + i * 7, py + 19, 5, 3, star ? CP.glaze : '#59a67d', CP.outline);
      });
    } else if (tx === 12 && signals && signals.sprintTicketStatuses.length > 0) {
      pxRect(ctx, px + 4, py + 6, s - 8, 1, '#c98863');
      signals.sprintTicketStatuses.forEach((st, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const color =
          st === 'production'
            ? '#59a67d'
            : st === 'in_progress' || st === 'in_review'
              ? '#dc9d6d'
              : CP.glaze;
        pxBox(ctx, px + 5 + col * 8, py + 9 + row * 7, 6, 5, color, CP.outline);
        if (signals.sprintCleanFlags[idx]) {
          pxRect(ctx, px + 7 + col * 8, py + 10 + row * 7, 2, 2, CP.white);
        }
      });
    } else {
      // Fallback cozy sticky notes
      pxBox(ctx, px + 5, py + 7, 6, 5, CP.glaze, CP.outline);
      pxBox(ctx, px + 13, py + 8, 6, 5, '#59a67d', CP.outline);
      pxBox(ctx, px + 21, py + 7, 5, 5, '#ae4f43', CP.outline);
    }
    return;
  }

  if (kind === 'coffee') {
    pxRect(ctx, px + 4, py + 25, s - 6, 5, CP.shadow);
    pxBox(ctx, px + 2, py + 12, s - 4, 16, '#7a4b4f', CP.outline, CP.high);
    pxBox(ctx, px + 7, py + 3, 18, 14, '#41273a', CP.outline, '#785a73');
    pxRect(ctx, px + 10, py + 6, 12, 3, CP.glaze);
    // Warm ceramic cup
    pxBox(ctx, px + 13, py + 11, 6, 5, CP.cream, CP.outline);
    // Stepped 5 fps steam pixels (cozy-pixel/scene.mjs)
    for (let i = 0; i < 3; i += 1) {
      const dy = params.reducedMotion
        ? i * 2
        : Math.floor((t / 200) + i * 3) % 10;
      pxRect(ctx, px + 13 + i * 3, py + 1 - dy, 2, 3, 'rgba(255, 240, 191, 0.72)');
    }
    return;
  }

  if (kind === 'plant') {
    const sway = params.reducedMotion
      ? 0
      : Math.floor(t / 600 + tx) % 2 === 0
        ? 0
        : 1;
    pxRect(ctx, px + 7, py + 24, 18, 5, CP.shadow);
    // Terracotta pot
    pxBox(ctx, px + 10, py + 18, 12, 9, CP.accent, CP.outline, CP.high);
    pxBox(ctx, px + 8, py + 16, 16, 4, '#c46050', CP.outline, CP.glaze);
    // Crisp stepped pixel foliage
    pxBox(ctx, px + 6 + sway, py + 8, 20, 10, CP.leaf, CP.outline);
    pxBox(ctx, px + 8 + sway, py + 4, 16, 9, CP.sage, CP.outline, CP.leafHi);
    pxRect(ctx, px + 10 + sway, py + 6, 5, 3, CP.leafHi);
    pxRect(ctx, px + 17 + sway, py + 10, 4, 3, CP.glaze);
  }
}

function drawIntentBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  symbol: string,
  urgent: boolean,
): void {
  const w = symbol.length > 2 ? 26 : 20;
  const h = 15;
  const x = Math.round(cx - w / 2);
  const y = Math.round(topY - h);
  pxBox(
    ctx,
    x,
    y,
    w,
    h,
    urgent ? CP.danger : CP.cream,
    CP.outline,
    urgent ? '#e87886' : CP.white,
  );
  pxRect(ctx, Math.round(cx) - 2, y + h, 4, 2, CP.outline);
  pxRect(ctx, Math.round(cx) - 1, y + h - 1, 2, 2, urgent ? CP.danger : CP.cream);
  ctx.fillStyle = urgent ? CP.cream : CP.ink;
  ctx.font = 'bold 8.5px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, Math.round(cx), y + Math.floor(h / 2) + 0.5);
}

function cueIconSymbol(
  icon: 'coffee' | 'board' | 'review' | 'sync' | 'alert' | 'chat',
): string {
  switch (icon) {
    case 'coffee':
      return '☕';
    case 'board':
      return '■';
    case 'review':
      return '<>';
    case 'sync':
      return '···';
    case 'alert':
      return '!!';
    case 'chat':
      return '!';
  }
}

function drawCozyCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 'down' | 'up' | 'left' | 'right',
  colors: {
    shirt: string;
    shirtShade: string;
    hair: string;
    skin: string;
    accent?: string;
    glasses?: boolean;
    headset?: boolean;
  },
  moving: boolean,
  timeMs: number,
  reducedMotion: boolean,
  labelInfo?: { text: string; offsetY?: number; isPlayer?: boolean },
  highlight?: boolean,
  intentBubble?: { symbol: string; urgent: boolean } | null,
): void {
  const px = Math.round(x * TILE_SIZE);
  const py = Math.round(y * TILE_SIZE);
  // Crisp 8 fps cel step (cozy-pixel pack motion rule!)
  const cel = reducedMotion ? 0 : Math.floor(timeMs / 125);
  const stride = moving ? (cel % 2 === 0 ? 1 : -1) : 0;
  const bob = moving ? (cel % 2 === 0 ? -1 : 0) : !reducedMotion && Math.floor(timeMs / 900 + x) % 2 === 0 ? 0 : 1;
  const blink =
    !reducedMotion &&
    facing !== 'up' &&
    Math.floor(timeMs / 2600 + x * 3 + y) % 6 === 0 &&
    timeMs % 2600 < 120;

  // Berry ground shadow
  pxRect(ctx, px + 7, py + 26, 18, 4, CP.shadow);
  if (highlight) {
    pxBox(ctx, px + 5, py + 24, 22, 7, 'rgba(246, 197, 128, 0.35)', CP.glaze);
  }

  // Legs (outlined crisp pixel rectangles)
  pxBox(ctx, px + 9, py + 21 + Math.max(0, stride), 6, 6, '#38243a', CP.outline);
  pxBox(ctx, px + 17, py + 21 + Math.max(0, -stride), 6, 6, '#38243a', CP.outline);

  // Arms
  pxBox(ctx, px + 5, py + 13 + bob, 4, 8, colors.shirtShade, CP.outline);
  pxBox(ctx, px + 23, py + 13 + bob, 4, 8, colors.shirtShade, CP.outline);

  // Torso jacket with copper top lit pixel ramp
  pxBox(ctx, px + 8, py + 12 + bob, 16, 11, colors.shirt, CP.outline, colors.accent ?? CP.cream);
  pxRect(ctx, px + 9, py + 20 + bob, 14, 2, colors.shirtShade);
  if (facing !== 'up') {
    // Shirt collar V
    pxRect(ctx, px + 13, py + 13 + bob, 6, 2, CP.cream);
    pxRect(ctx, px + 15, py + 15 + bob, 2, 2, colors.skin);
  }

  // Head
  pxBox(ctx, px + 8, py + 2 + bob, 16, 12, colors.skin, CP.outline);
  // Hair crown + lit copper rim
  pxBox(ctx, px + 7, py + bob, 18, 6, colors.hair, CP.outline, '#6b4d68');
  if (facing === 'up') {
    // Full hair back when facing away
    pxRect(ctx, px + 8, py + 5 + bob, 16, 7, colors.hair);
  } else {
    // Side hair locks
    pxRect(ctx, px + 7, py + 5 + bob, 3, 5, colors.hair);
    pxRect(ctx, px + 22, py + 5 + bob, 3, 5, colors.hair);

    // Eye offsets follow facing direction
    const eyeShift = facing === 'left' ? -2 : facing === 'right' ? 2 : 0;
    if (blink) {
      pxRect(ctx, px + 11 + eyeShift, py + 9 + bob, 3, 1, CP.outline);
      pxRect(ctx, px + 18 + eyeShift, py + 9 + bob, 3, 1, CP.outline);
    } else {
      pxRect(ctx, px + 11 + eyeShift, py + 8 + bob, 2, 3, CP.outline);
      pxRect(ctx, px + 19 + eyeShift, py + 8 + bob, 2, 3, CP.outline);
    }
    // Warm rosy pixel cheeks
    pxRect(ctx, px + 9 + eyeShift, py + 10 + bob, 2, 2, '#d48778');
    pxRect(ctx, px + 21 + eyeShift, py + 10 + bob, 2, 2, '#d48778');

    if (colors.glasses) {
      pxRect(ctx, px + 10 + eyeShift, py + 7 + bob, 5, 1, CP.cream);
      pxRect(ctx, px + 17 + eyeShift, py + 7 + bob, 5, 1, CP.cream);
      pxRect(ctx, px + 15 + eyeShift, py + 8 + bob, 2, 1, CP.cream);
    }
  }

  if (colors.headset) {
    pxRect(ctx, px + 6, py + 6 + bob, 2, 5, CP.cream);
    pxRect(ctx, px + 24, py + 6 + bob, 2, 5, CP.cream);
    if (facing !== 'up') {
      pxRect(ctx, px + 7, py + 11 + bob, 5, 1, CP.cream);
    }
  }

  // Name plate
  if (labelInfo) {
    ctx.save();
    ctx.font = 'bold 8.5px monospace';
    const w = Math.ceil(ctx.measureText(labelInfo.text).width) + 10;
    const h = 13;
    const lx = Math.round(px + 16 - w / 2);
    const ly = Math.round(py + 30 + (labelInfo.offsetY ?? 0));
    pxBox(
      ctx,
      lx,
      ly,
      w,
      h,
      labelInfo.isPlayer ? CP.accent : CP.surface,
      CP.outline,
      labelInfo.isPlayer ? '#d97a66' : CP.cream,
    );
    ctx.fillStyle = labelInfo.isPlayer ? CP.cream : CP.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelInfo.text, px + 16, ly + 7);
    ctx.restore();
  }

  // Observable intent bubble / emote (cleanly above head)
  if (intentBubble) {
    const bubbleOffset = labelInfo && (labelInfo.offsetY ?? 0) < -30 ? -18 : -4;
    drawIntentBubble(ctx, px + 16, py + bubbleOffset, intentBubble.symbol, intentBubble.urgent);
  }
}

function drawQuestMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  urgent: boolean,
  timeMs: number,
  reducedMotion: boolean,
): void {
  const px = Math.round(x * TILE_SIZE + 16);
  const floatY = reducedMotion ? 0 : Math.floor(Math.sin(timeMs / 240) * 2.5);
  const py = Math.round(y * TILE_SIZE - 14 + floatY);
  const bg = urgent ? CP.danger : CP.glaze;
  const hi = urgent ? '#e87886' : CP.white;
  const fg = urgent ? CP.cream : CP.ink;

  pxBox(ctx, px - 10, py - 9, 20, 16, bg, CP.outline, hi);
  pxRect(ctx, px - 3, py + 7, 6, 3, CP.outline);
  pxRect(ctx, px - 2, py + 6, 4, 3, bg);

  ctx.fillStyle = fg;
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px, py - 1);
}

function drawFestoonLights(
  ctx: CanvasRenderingContext2D,
  timeMs: number,
  reducedMotion: boolean,
): void {
  const startX = 9 * TILE_SIZE + 4;
  const endX = 15 * TILE_SIZE - 4;
  const y = 7 * TILE_SIZE - 8;
  pxRect(ctx, startX, y, endX - startX, 1, CP.outline);
  const bulbs = 7;
  for (let i = 0; i < bulbs; i += 1) {
    const bx = Math.round(startX + (i / (bulbs - 1)) * (endX - startX));
    const sag = Math.round(Math.sin((i / (bulbs - 1)) * Math.PI) * 3);
    const pulse = reducedMotion ? true : (Math.floor(timeMs / 550) + i) % 2 === 0;
    pxRect(ctx, bx - 2, y + sag, 4, 4, CP.outline);
    pxRect(ctx, bx - 1, y + sag + 1, 2, 2, pulse ? CP.cream : CP.glaze);
  }
}

function drawDeployConfetti(
  ctx: CanvasRenderingContext2D,
  signals: OfficeWorldSignals,
  timeMs: number,
): void {
  const remaining = signals.deployCelebrationUntilMs - timeMs;
  if (remaining <= 0) return;
  const elapsed = Math.max(0, (2600 - remaining) / 1000);
  const origin =
    signals.deployTargetStation === 'server_terminal'
      ? { x: 3.5 * TILE_SIZE, y: 3 * TILE_SIZE }
      : { x: 4.5 * TILE_SIZE, y: 10 * TILE_SIZE };
  const colors = [CP.glaze, CP.cream, CP.sage, CP.accent, '#72c995'];
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2;
    const speed = 26 + (i % 4) * 14;
    const x = Math.round(origin.x + Math.cos(angle) * speed * elapsed);
    const y = Math.round(
      origin.y - 12 + Math.sin(angle) * speed * 0.55 * elapsed - 22 * elapsed + 38 * elapsed * elapsed,
    );
    pxRect(ctx, x, y, i % 3 === 0 ? 4 : 3, 3, colors[i % colors.length]);
  }
}

function drawClickReticle(
  ctx: CanvasRenderingContext2D,
  cm: ClickMarkState,
  timeMs: number,
): void {
  const fadeOut =
    cm.fadeOutAt !== null ? Math.max(0, 1 - (timeMs - cm.fadeOutAt) / 650) : 1;
  if (fadeOut <= 0.05) return;
  const px = cm.x * TILE_SIZE;
  const py = cm.y * TILE_SIZE;
  ctx.save();
  ctx.globalAlpha = fadeOut;
  // Crisp stepped pixel corner brackets on the floor tile
  const c = CP.cream;
  const e = CP.outline;
  // Top-left
  pxRect(ctx, px + 3, py + 3, 7, 3, e);
  pxRect(ctx, px + 3, py + 3, 3, 7, e);
  pxRect(ctx, px + 4, py + 4, 5, 1, c);
  pxRect(ctx, px + 4, py + 4, 1, 5, c);
  // Top-right
  pxRect(ctx, px + 22, py + 3, 7, 3, e);
  pxRect(ctx, px + 26, py + 3, 3, 7, e);
  pxRect(ctx, px + 23, py + 4, 5, 1, c);
  pxRect(ctx, px + 27, py + 4, 1, 5, c);
  // Bottom-left
  pxRect(ctx, px + 3, py + 26, 7, 3, e);
  pxRect(ctx, px + 3, py + 22, 3, 7, e);
  pxRect(ctx, px + 4, py + 27, 5, 1, c);
  pxRect(ctx, px + 4, py + 23, 1, 5, c);
  // Bottom-right
  pxRect(ctx, px + 22, py + 26, 7, 3, e);
  pxRect(ctx, px + 26, py + 22, 3, 7, e);
  pxRect(ctx, px + 23, py + 27, 5, 1, c);
  pxRect(ctx, px + 27, py + 23, 1, 5, c);
  ctx.restore();
}

export function drawOfficeScene(
  ctx: CanvasRenderingContext2D,
  params: OfficeSceneParams,
): void {
  const width = MAP_COLS * TILE_SIZE;
  const height = MAP_ROWS * TILE_SIZE;
  const reduced = Boolean(params.reducedMotion);
  const lampQueue: Array<{ x: number; y: number; r: number; color: string; alpha: number }> = [];

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;

  // 1. Cached Cozy Pixel ground, plum brick walls, arched windows & sunbeams
  const bg = getOfficeFloorCache(params.currentSprint, params.themeMode);
  ctx.drawImage(bg, 0, 0);

  // 2. Clean wall plaques (zero overlap with racks/doors!)
  drawWallPlaque(
    ctx,
    3.5 * TILE_SIZE,
    18,
    'SALA DE SERVIDORES',
    params.incidentActive ? CP.danger : CP.steel,
  );
  drawWallPlaque(
    ctx,
    20 * TILE_SIZE,
    18,
    params.currentSprint >= 2 ? 'QA & FINANCEIRO' : 'QA · CAP. 2',
    params.currentSprint >= 2 ? CP.glaze : '#8d7881',
  );

  // Small crisp floor zone plates
  ctx.save();
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4f293b';
  ctx.fillText(
    params.currentSprint === 4
      ? 'WAR ROOM · BLACK FRIDAY'
      : params.currentSprint === 3
        ? 'LAB ENGENHARIA'
        : 'CHECKOUT',
    1.2 * TILE_SIZE,
    9.42 * TILE_SIZE,
  );
  ctx.fillText('COPA', 19.3 * TILE_SIZE, 10.42 * TILE_SIZE);
  ctx.restore();

  // 3. Click destination reticle on floor
  if (params.clickMark) {
    drawClickReticle(ctx, params.clickMark, params.timeMs);
  }

  // 4. Depth-sorted props + autonomous NPCs + Player
  type RenderEntry = { y: number; draw: () => void };
  const entries: RenderEntry[] = [];

  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      const kind = OFFICE_GRID[ty][tx];
      if (!kind.startsWith('floor_') && kind !== 'wall') {
        entries.push({
          y: ty + 0.05,
          draw: () => drawProp(ctx, kind, tx, ty, params, lampQueue),
        });
      }
    }
  }

  const liveActors: NpcActorState[] =
    params.npcs ??
    OFFICE_NPCS.map((n) => ({
      id: n.id,
      x: n.x,
      y: n.y,
      facing: n.facing,
      state: 'working',
      intentCue: null,
      emote: null,
      emoteUntilSec: 0,
      targetSpotId: null,
      targetPos: null,
      path: [],
      stateTimerSec: 0,
      blockedTimerSec: 0,
      moving: false,
    }));

  const labelQueue: Array<() => void> = [];

  for (const actor of liveActors) {
    const npcMeta = OFFICE_NPCS.find((n) => n.id === actor.id)!;
    const isNpcAbovePlayer =
      Math.abs(actor.x - params.player.x) < 1.1 &&
      params.player.y > actor.y &&
      params.player.y - actor.y < 1.3;
    const hasQuestOnNpc = params.objectiveTargetId === actor.id;
    const isNearbyNpc = params.nearby?.kind === 'npc' && params.nearby.id === actor.id;
    // Flip label upward only when standing below NPC AND no quest marker / prompt occupies that space
    const labelOffsetY =
      isNpcAbovePlayer && !hasQuestOnNpc && !isNearbyNpc ? -48 : 2;

    let bubble: { symbol: string; urgent: boolean } | null = null;
    if (!hasQuestOnNpc) {
      if (actor.state === 'alert_rush' || (actor.intentCue && actor.state === 'intent')) {
        bubble = actor.intentCue
          ? {
              symbol: cueIconSymbol(actor.intentCue.icon),
              urgent: actor.intentCue.icon === 'alert',
            }
          : null;
      } else if (actor.emote) {
        bubble = {
          symbol: actor.emote,
          urgent: actor.emote === '!!' || actor.emote === '!',
        };
      }
    }

    entries.push({
      y: actor.y + 0.35,
      draw: () =>
        drawCozyCharacter(
          ctx,
          actor.x,
          actor.y,
          actor.facing,
          NPC_PALETTES[actor.id],
          actor.moving,
          params.timeMs,
          reduced,
          undefined,
          isNearbyNpc,
          bubble,
        ),
    });

    labelQueue.push(() => {
      const px = Math.round(actor.x * TILE_SIZE);
      const py = Math.round(actor.y * TILE_SIZE);
      ctx.save();
      ctx.font = 'bold 8.5px monospace';
      const w = Math.ceil(ctx.measureText(npcMeta.name).width) + 10;
      const h = 13;
      const lx = Math.round(px + 16 - w / 2);
      const ly = Math.round(py + 30 + labelOffsetY);
      pxBox(ctx, lx, ly, w, h, CP.surface, CP.outline, CP.cream);
      ctx.fillStyle = CP.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(npcMeta.name, px + 16, ly + 7);
      ctx.restore();
    });
  }

  const pColors = AVATAR_PALETTES[params.player.avatarId];
  entries.push({
    y: params.player.y + 0.35,
    draw: () =>
      drawCozyCharacter(
        ctx,
        params.player.x,
        params.player.y,
        params.player.facing,
        pColors,
        params.player.moving,
        params.timeMs,
        reduced,
        undefined,
        false,
        null,
      ),
  });
  labelQueue.push(() => {
    const px = Math.round(params.player.x * TILE_SIZE);
    const py = Math.round(params.player.y * TILE_SIZE);
    ctx.save();
    ctx.font = 'bold 8.5px monospace';
    const w = Math.ceil(ctx.measureText('Você').width) + 10;
    const h = 13;
    const lx = Math.round(px + 16 - w / 2);
    const ly = Math.round(py + 32);
    pxBox(ctx, lx, ly, w, h, CP.accent, CP.outline, '#d97a66');
    ctx.fillStyle = CP.cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Você', px + 16, ly + 7);
    ctx.restore();
  });

  entries.sort((a, b) => a.y - b.y);
  for (const item of entries) {
    item.draw();
  }

  // Render character name tags on top of props (never occluded by whiteboard)
  for (const drawLabel of labelQueue) {
    drawLabel();
  }

  // 5. Squad Trust warm ambient fairy lights over Sprint Hub rug
  if ((params.worldSignals?.squadTrust ?? 60) >= 70) {
    drawFestoonLights(ctx, params.timeMs, reduced);
  }

  // 6. Floating cozy dust motes (pixel 2x2 squares)
  if (!reduced) {
    for (let i = 0; i < 16; i += 1) {
      const mx = Math.floor(
        ((i * 53 + params.timeMs * 0.008 * (0.6 + (i % 3) * 0.2)) % (width - 64)) + 32,
      );
      const my = Math.floor(
        ((i * 41 + Math.sin(params.timeMs / 1600 + i) * 14) % (height - 64)) + 32,
      );
      pxRect(
        ctx,
        mx,
        my,
        i % 4 === 0 ? 3 : 2,
        2,
        params.themeMode === 'night'
          ? 'rgba(246, 197, 128, 0.42)'
          : 'rgba(255, 240, 191, 0.35)',
      );
    }
  }

  // 7. Dusk / Night berry lighting tint + stepped copper light pools (NO blur!)
  if (params.themeMode === 'dusk') {
    pxRect(ctx, 0, 0, width, height, 'rgba(92, 46, 78, 0.22)');
  } else if (params.themeMode === 'night') {
    pxRect(ctx, 0, 0, width, height, 'rgba(36, 20, 48, 0.54)');
  }

  for (const l of lampQueue) {
    drawSteppedLampLight(ctx, l.x, l.y, l.r, l.color, l.alpha);
  }

  // 8. Safe bounded P0 alert edge border (<= 2 Hz, never full-screen flash)
  if (params.incidentActive) {
    const pulse = reduced ? 0.5 : (Math.sin(params.timeMs / 420) + 1) / 2;
    const borderAlpha = 0.22 + pulse * 0.22;
    ctx.save();
    ctx.strokeStyle = `rgba(184, 59, 77, ${borderAlpha})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, width - 8, height - 8);
    ctx.restore();
  }

  // 9. Deploy pixel confetti burst
  if (!reduced && params.worldSignals) {
    drawDeployConfetti(ctx, params.worldSignals, params.timeMs);
  }

  // 10. Floating objective marker (! / !! / ▼) drawn sharp on top
  if (params.objectiveTargetId) {
    const npcActor = liveActors.find((a) => a.id === params.objectiveTargetId);
    const station = OFFICE_STATIONS.find((s) => s.id === params.objectiveTargetId);
    if (npcActor) {
      drawQuestMarker(
        ctx,
        npcActor.x,
        npcActor.y,
        params.objectiveUrgent ? '!!' : '!',
        params.objectiveUrgent,
        params.timeMs,
        reduced,
      );
    } else if (station) {
      drawQuestMarker(
        ctx,
        station.x,
        station.y,
        params.objectiveUrgent ? '!!' : '▼',
        params.objectiveUrgent,
        params.timeMs,
        reduced,
      );
    }
  }

  // 11. Crisp Cozy Pixel proximity [E] prompt
  if (params.nearby) {
    const label = `[E] ${params.nearby.label}`;
    ctx.save();
    ctx.font = 'bold 10.5px monospace';
    const w = Math.ceil(ctx.measureText(label).width) + 18;
    const bx = Math.max(
      8,
      Math.min(width - w - 8, Math.round(params.nearby.x * TILE_SIZE + 16 - w / 2)),
    );
    const by = Math.max(8, Math.round(params.nearby.y * TILE_SIZE - 34));
    // Hard pixel drop shadow
    pxRect(ctx, bx + 3, by + 3, w, 21, CP.night);
    pxBox(ctx, bx, by, w, 21, CP.surface, CP.outline, CP.cream);
    ctx.fillStyle = CP.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + Math.floor(w / 2), by + 11);
    ctx.restore();
  }
}

export interface PixelPortraitProps {
  speaker: PersonaId | 'narrator' | 'player';
  mood?: MoodId;
  avatarId?: AvatarId;
  size?: number;
}

/** Crisp 24x24 Cozy Pixel SVG character portrait (shape-rendering: crispEdges). */
export function PixelPortrait({
  speaker,
  mood = 'neutral',
  avatarId = 'dev_cyan',
  size = 64,
}: PixelPortraitProps) {
  if (speaker === 'narrator') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        shapeRendering="crispEdges"
        className="shrink-0"
        style={{
          imageRendering: 'pixelated',
          boxShadow: '2px 2px 0 #38243a',
        }}
        aria-hidden="true"
      >
        <rect x="0" y="0" width="24" height="24" fill="#38243a" />
        <rect x="1" y="1" width="22" height="22" fill="#4c2b44" />
        <rect x="1" y="1" width="22" height="1" fill="#8b4860" />
        {/* Terminal monitor */}
        <rect x="4" y="5" width="16" height="12" fill="#38243a" />
        <rect x="5" y="6" width="14" height="10" fill="#211524" />
        <rect x="5" y="6" width="14" height="1" fill="#6b3e5c" />
        {/* Copper prompt >_ */}
        <rect x="7" y="8" width="1" height="1" fill="#f6c580" />
        <rect x="8" y="9" width="1" height="1" fill="#f6c580" />
        <rect x="9" y="10" width="1" height="1" fill="#f6c580" />
        <rect x="8" y="11" width="1" height="1" fill="#f6c580" />
        <rect x="7" y="12" width="1" height="1" fill="#f6c580" />
        <rect x="11" y="13" width="5" height="1" fill="#fff0bf" />
        {/* Stand */}
        <rect x="10" y="17" width="4" height="2" fill="#38243a" />
        <rect x="7" y="19" width="10" height="2" fill="#ae4f43" />
        <rect x="7" y="19" width="10" height="1" fill="#dc9d6d" />
      </svg>
    );
  }

  const palette =
    speaker === 'player'
      ? AVATAR_PALETTES[avatarId]
      : NPC_PALETTES[speaker];
  const bg =
    mood === 'alert'
      ? '#6e283b'
      : mood === 'happy'
        ? '#35614e'
        : mood === 'thinking'
          ? '#4c3861'
          : '#694555';
  const bgTop =
    mood === 'alert'
      ? '#9b3546'
      : mood === 'happy'
        ? '#5b8a70'
        : mood === 'thinking'
          ? '#765b8c'
          : '#8c6173';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className="shrink-0"
      style={{
        imageRendering: 'pixelated',
        boxShadow: '2px 2px 0 #38243a',
      }}
      aria-hidden="true"
    >
      {/* Crisp pixel outer frame & mood backdrop */}
      <rect x="0" y="0" width="24" height="24" fill="#38243a" />
      <rect x="1" y="1" width="22" height="22" fill={bg} />
      <rect x="1" y="1" width="22" height="5" fill={bgTop} />
      <rect x="1" y="1" width="22" height="1" fill="#fff0bf" opacity="0.35" />

      {/* Shoulders & shirt */}
      <rect x="4" y="17" width="16" height="6" fill="#38243a" />
      <rect x="5" y="18" width="14" height="5" fill={palette.shirt} />
      <rect x="5" y="18" width="14" height="1" fill={palette.accent} />
      <rect x="5" y="21" width="14" height="2" fill={palette.shirtShade} />
      {/* Collar V */}
      <rect x="9" y="18" width="6" height="2" fill="#fff0bf" />
      <rect x="11" y="19" width="2" height="2" fill={palette.skin} />

      {/* Neck */}
      <rect x="10" y="15" width="4" height="3" fill={palette.skin} />

      {/* Hair back + ears */}
      <rect x="5" y="4" width="14" height="11" fill="#38243a" />
      <rect x="5" y="10" width="2" height="3" fill={palette.skin} />
      <rect x="17" y="10" width="2" height="3" fill={palette.skin} />

      {/* Face */}
      <rect x="6" y="7" width="12" height="9" fill={palette.skin} />
      {/* Hair crown + copper rim highlight */}
      <rect x="5" y="4" width="14" height="4" fill={palette.hair} />
      <rect x="6" y="4" width="10" height="1" fill="#a87c8f" opacity="0.55" />
      <rect x="5" y="7" width="2" height="4" fill={palette.hair} />
      <rect x="17" y="7" width="2" height="4" fill={palette.hair} />
      <rect x="7" y="8" width="2" height="1" fill={palette.hair} />
      <rect x="14" y="8" width="2" height="1" fill={palette.hair} />

      {/* Eyebrows by mood */}
      {mood === 'alert' ? (
        <>
          <rect x="8" y="9" width="3" height="1" fill="#38243a" />
          <rect x="13" y="9" width="3" height="1" fill="#38243a" />
        </>
      ) : mood === 'thinking' ? (
        <>
          <rect x="8" y="9" width="3" height="1" fill="#38243a" />
          <rect x="13" y="8" width="3" height="1" fill="#38243a" />
        </>
      ) : null}

      {/* Eyes */}
      <rect x="8" y="10" width="2" height="2" fill="#38243a" />
      <rect x="14" y="10" width="2" height="2" fill="#38243a" />
      <rect x="8" y="10" width="1" height="1" fill="#fff8db" />
      <rect x="14" y="10" width="1" height="1" fill="#fff8db" />

      {/* Rosy pixel cheeks */}
      <rect x="7" y="12" width="2" height="1" fill="#d98073" />
      <rect x="15" y="12" width="2" height="1" fill="#d98073" />

      {/* Glasses (Helena) */}
      {'glasses' in palette && palette.glasses && (
        <>
          <rect x="7" y="9" width="4" height="1" fill="#fff3cc" />
          <rect x="13" y="9" width="4" height="1" fill="#fff3cc" />
          <rect x="7" y="12" width="4" height="1" fill="#fff3cc" />
          <rect x="13" y="12" width="4" height="1" fill="#fff3cc" />
          <rect x="11" y="10" width="2" height="1" fill="#fff3cc" />
        </>
      )}

      {/* Headset (Camila / Diego) */}
      {'headset' in palette && palette.headset && (
        <>
          <rect x="4" y="8" width="2" height="5" fill="#fff0bf" />
          <rect x="18" y="8" width="2" height="5" fill="#fff0bf" />
          <rect x="5" y="13" width="4" height="1" fill="#fff0bf" />
        </>
      )}

      {/* Mouth by mood */}
      {mood === 'happy' ? (
        <>
          <rect x="10" y="13" width="4" height="1" fill="#38243a" />
          <rect x="10" y="14" width="4" height="1" fill="#ae4f43" />
        </>
      ) : mood === 'alert' ? (
        <rect x="11" y="13" width="2" height="2" fill="#9b3546" />
      ) : mood === 'thinking' ? (
        <rect x="11" y="14" width="3" height="1" fill="#38243a" />
      ) : (
        <rect x="10" y="14" width="4" height="1" fill="#38243a" />
      )}
    </svg>
  );
}
