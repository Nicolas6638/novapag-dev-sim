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
import {
  PAPER_COLORS,
  createPaperFibrePattern,
  drawContactPool,
  drawInkedClickRing,
  drawPaperCastShadow,
  drawPaperRect,
  drawPaperVignette,
  drawTiltShiftBands,
  getShadowTint,
  hashSeed,
  hexToRgba,
  mulberry32,
  sampleFlapRise,
  shadePaper,
  tintPaper,
} from './paperKit';

export const AVATAR_PALETTES: Record<
  AvatarId,
  { label: string; shirt: string; hair: string; skin: string; accent: string }
> = {
  dev_cyan: {
    label: 'Ciano',
    shirt: '#48768f',
    hair: '#3a2b25',
    skin: '#e8c39b',
    accent: '#8db4c7',
  },
  dev_amber: {
    label: 'Âmbar',
    shirt: '#c98838',
    hair: '#4a2a18',
    skin: '#cfa073',
    accent: '#f0cf8c',
  },
  dev_violet: {
    label: 'Violeta',
    shirt: '#6d5787',
    hair: '#37284a',
    skin: '#eccbb0',
    accent: '#baa5cf',
  },
  dev_emerald: {
    label: 'Esmeralda',
    shirt: '#547b63',
    hair: '#2a2220',
    skin: '#9d6c45',
    accent: '#98bfa3',
  },
};

const NPC_PALETTES: Record<
  PersonaId,
  { shirt: string; hair: string; skin: string; accent: string; glasses?: boolean; headset?: boolean }
> = {
  helena: {
    shirt: '#485b78',
    hair: '#31283c',
    skin: '#ecc7a1',
    accent: '#a9b8cf',
    glasses: true,
  },
  rafael: {
    shirt: '#5c7c60',
    hair: '#4e2f1d',
    skin: '#c99364',
    accent: '#a9c4a2',
  },
  camila: {
    shirt: '#c9913d',
    hair: '#783c24',
    skin: '#efd0b2',
    accent: '#f3d493',
    headset: true,
  },
  diego: {
    shirt: '#b04d42',
    hair: '#2b2421',
    skin: '#966441',
    accent: '#e2a398',
    headset: true,
  },
};

export interface ClickMarkState {
  x: number;
  y: number;
  startedAt: number;
  fadeOutAt: number | null;
  seed: number;
}

export interface OfficeSceneParams {
  timeMs: number;
  riseElapsedSec?: number;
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
  objectiveTargetId: PersonaId | StationId | null;
  objectiveUrgent: boolean;
  nearby: NearbyInteractable | null;
  clickMark?: ClickMarkState | null;
}

// Cached offscreen ground sheet & paper fibre tile (rebuilt once per environment)
let cachedGround: HTMLCanvasElement | null = null;
let cachedGroundKey = '';
let cachedFibreCanvas: HTMLCanvasElement | null = null;

function getFibreCanvas(): HTMLCanvasElement {
  if (!cachedFibreCanvas) {
    cachedFibreCanvas = createPaperFibrePattern(180, 31);
  }
  return cachedFibreCanvas;
}

function drawFloorTileToCache(
  ctx: CanvasRenderingContext2D,
  kind: string,
  tx: number,
  ty: number,
): void {
  const s = TILE_SIZE;
  const px = tx * s;
  const py = ty * s;
  const rng = mulberry32(hashSeed('floor', tx, ty));

  if (kind === 'floor_tech') {
    // Cool muted brushed-slate cardstock plates (Server Room)
    const alt = (tx + ty) % 2 === 0;
    ctx.fillStyle = alt ? '#cad3d8' : '#bfc9d0';
    ctx.fillRect(px, py, s, s);
    ctx.strokeStyle = 'rgba(62, 74, 88, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
    // Tiny corner brass/slate rivets
    ctx.fillStyle = 'rgba(72, 86, 98, 0.4)';
    ctx.fillRect(px + 3, py + 3, 2, 2);
    ctx.fillRect(px + s - 5, py + 3, 2, 2);
    ctx.fillRect(px + 3, py + s - 5, 2, 2);
    ctx.fillRect(px + s - 5, py + s - 5, 2, 2);
    return;
  }

  if (kind === 'floor_carpet') {
    // Muted warm woven rug tiles with subtle geometric weave
    const isQaWing = tx >= 17 && ty <= 5;
    const base = isQaWing ? '#c8d1cf' : '#d8cab4';
    const motif = isQaWing ? 'rgba(69, 114, 112, 0.2)' : 'rgba(169, 78, 52, 0.14)';
    ctx.fillStyle = base;
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = motif;
    ctx.fillRect(px + 5, py + 5, s - 10, s - 10);
    // Tiny diamond cross-stitch inside tile
    ctx.strokeStyle = isQaWing ? 'rgba(69, 114, 112, 0.26)' : 'rgba(62, 38, 24, 0.12)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(px + s / 2, py + 9);
    ctx.lineTo(px + s - 9, py + s / 2);
    ctx.lineTo(px + s / 2, py + s - 9);
    ctx.lineTo(px + 9, py + s / 2);
    ctx.closePath();
    ctx.stroke();
    return;
  }

  if (kind === 'floor_corridor') {
    // Warm travertine cardstock flagstones
    const alt = (tx + ty) % 2 === 0;
    ctx.fillStyle = alt ? '#e4dac5' : '#d9ccb2';
    ctx.fillRect(px, py, s, s);
    ctx.strokeStyle = 'rgba(98, 72, 50, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
    if (rng() > 0.55) {
      ctx.fillStyle = 'rgba(251, 246, 234, 0.28)';
      ctx.fillRect(px + 2, py + 2, s - 4, 2);
    }
    return;
  }

  // Default: warm oak parquet paper planks (bright & muted so puppets pop!)
  const plankAlt = (tx + ty) % 2 === 0;
  ctx.fillStyle = plankAlt ? '#e2d5be' : '#d8c8ad';
  ctx.fillRect(px, py, s, s);
  // Two horizontal plank seams
  ctx.fillStyle = 'rgba(98, 70, 44, 0.2)';
  ctx.fillRect(px, py + 15, s, 1);
  ctx.fillRect(px, py + 31, s, 1);
  // Staggered vertical plank join
  const joinX = Math.floor(8 + rng() * 16);
  ctx.fillRect(px + joinX, py, 1, 15);
  const joinX2 = Math.floor(4 + rng() * 20);
  ctx.fillRect(px + joinX2, py + 16, 1, 15);
  // Subtle woodgrain stroke
  ctx.strokeStyle = 'rgba(130, 96, 62, 0.14)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(px + 3, py + 6 + rng() * 5);
  ctx.lineTo(px + s - 4, py + 7 + rng() * 4);
  ctx.moveTo(px + 4, py + 21 + rng() * 5);
  ctx.lineTo(px + s - 5, py + 22 + rng() * 4);
  ctx.stroke();
}

function getGroundCache(currentSprint: 1 | 2 | 3 | 4): HTMLCanvasElement {
  const key = `s${currentSprint}`;
  if (cachedGround && cachedGroundKey === key) return cachedGround;

  const width = MAP_COLS * TILE_SIZE;
  const height = MAP_ROWS * TILE_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Base floors for every tile (including beneath props so shadows fall on real ground)
  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      const kind = OFFICE_GRID[ty][tx];
      if (kind.startsWith('floor_')) {
        drawFloorTileToCache(ctx, kind, tx, ty);
      } else {
        const underFloor =
          tx <= 6 && ty <= 5
            ? 'floor_tech'
            : tx >= 17 && ty <= 5
              ? 'floor_carpet'
              : tx >= 19 && ty >= 10
                ? 'floor_corridor'
                : 'floor_wood';
        drawFloorTileToCache(ctx, underFloor, tx, ty);
      }
    }
  }

  // 2. Stitched dashed trim & cream fringes around central Sprint Hub rug
  const rx = 9 * TILE_SIZE;
  const ry = 7 * TILE_SIZE;
  const rw = 6 * TILE_SIZE;
  const rh = 5 * TILE_SIZE;
  ctx.save();
  ctx.strokeStyle = 'rgba(158, 75, 50, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx + 2, ry + 2, rw - 4, rh - 4);
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(62, 38, 24, 0.32)';
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 7, ry + 7, rw - 14, rh - 14);
  ctx.setLineDash([]);
  // Cream carpet tassels on left/right edges
  ctx.fillStyle = PAPER_COLORS.core;
  for (let fy = ry + 6; fy < ry + rh - 6; fy += 8) {
    ctx.fillRect(rx - 4, fy, 4, 3);
    ctx.fillRect(rx + rw, fy, 4, 3);
  }
  // Subtle printed architectural diamond emblem in rug center (walkable, decorative)
  const rcx = rx + rw / 2;
  const rcy = ry + rh * 0.56;
  ctx.strokeStyle = 'rgba(158, 75, 50, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(rcx, rcy - 30);
  ctx.lineTo(rcx + 38, rcy);
  ctx.lineTo(rcx, rcy + 30);
  ctx.lineTo(rcx - 38, rcy);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rcx, rcy, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 8px Georgia, serif';
  ctx.fillStyle = 'rgba(62, 38, 24, 0.28)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOVAPAG', rcx, rcy + 0.5);
  ctx.restore();

  // 3. Stitched border on QA & Finance rug
  const qx = 17 * TILE_SIZE;
  const qy = 2 * TILE_SIZE;
  ctx.save();
  ctx.strokeStyle = 'rgba(69, 114, 112, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(qx + 2, qy + 2, 6 * TILE_SIZE - 4, 4 * TILE_SIZE - 4);
  ctx.restore();

  // 4. Printed architectural paper walls
  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      if (OFFICE_GRID[ty][tx] !== 'wall') continue;
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      if (ty === 0) {
        // Thick kraft top rim of diorama wall
        ctx.fillStyle = '#6c5340';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#8b6d54';
        ctx.fillRect(px, py + 4, TILE_SIZE, TILE_SIZE - 8);
        ctx.fillStyle = PAPER_COLORS.ink;
        ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
      } else if (ty === 1) {
        // Front inner plaster wall face with warm baseboard
        ctx.fillStyle = '#d9ccb2';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#b4946e';
        ctx.fillRect(px, py + TILE_SIZE - 7, TILE_SIZE, 7);
        ctx.fillStyle = PAPER_COLORS.ink;
        ctx.fillRect(px, py + TILE_SIZE - 1.5, TILE_SIZE, 1.5);
        // Subtle vertical wall seam every 2 tiles
        if (tx % 2 === 0) {
          ctx.fillStyle = 'rgba(62, 38, 24, 0.14)';
          ctx.fillRect(px, py, 1, TILE_SIZE - 7);
        }
      } else {
        // Side / bottom kraft border strips
        ctx.fillStyle = '#6b513d';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#84664e';
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }
  }

  // Soft wall shadow cast onto the northern floor row
  const wallShadow = ctx.createLinearGradient(0, 2 * TILE_SIZE, 0, 2 * TILE_SIZE + 14);
  wallShadow.addColorStop(0, 'rgba(62, 38, 24, 0.24)');
  wallShadow.addColorStop(1, 'rgba(62, 38, 24, 0)');
  ctx.fillStyle = wallShadow;
  ctx.fillRect(TILE_SIZE, 2 * TILE_SIZE, (MAP_COLS - 2) * TILE_SIZE, 14);

  // 5. Subtle warm sunlit window shafts across floor
  ctx.save();
  ctx.fillStyle = 'rgba(255, 242, 206, 0.14)';
  ctx.beginPath();
  ctx.moveTo(7 * TILE_SIZE, 2 * TILE_SIZE);
  ctx.lineTo(10.5 * TILE_SIZE, 2 * TILE_SIZE);
  ctx.lineTo(13.5 * TILE_SIZE, 9.5 * TILE_SIZE);
  ctx.lineTo(9.5 * TILE_SIZE, 9.5 * TILE_SIZE);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12 * TILE_SIZE, 2 * TILE_SIZE);
  ctx.lineTo(15.5 * TILE_SIZE, 2 * TILE_SIZE);
  ctx.lineTo(19 * TILE_SIZE, 11 * TILE_SIZE);
  ctx.lineTo(15 * TILE_SIZE, 11 * TILE_SIZE);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 6. Subtle floor leading-path dots from Checkout -> Sprint Hub -> QA/Server doors
  ctx.save();
  ctx.strokeStyle = 'rgba(102, 73, 53, 0.18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(5 * TILE_SIZE + 16, 11 * TILE_SIZE + 16);
  ctx.quadraticCurveTo(8 * TILE_SIZE, 10.5 * TILE_SIZE, 9.5 * TILE_SIZE, 9.5 * TILE_SIZE);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 7. Multiply procedural fibrous cardstock texture across entire ground sheet!
  const fibre = getFibreCanvas();
  const pattern = ctx.createPattern(fibre, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  cachedGround = canvas;
  cachedGroundKey = key;
  return canvas;
}

/** Runs a draw callback hinged along its bottom crease (flat -> pop-up overshoot -> upright). */
function withHingeRise(
  ctx: CanvasRenderingContext2D,
  hingeX: number,
  hingeY: number,
  progress: number,
  draw: () => void,
): void {
  const clamped = Math.max(0.01, progress);
  ctx.save();
  ctx.translate(hingeX, hingeY);
  ctx.scale(1, clamped);
  ctx.translate(-hingeX, -hingeY);
  draw();
  ctx.restore();
}

function getRiseForRow(ty: number, riseElapsedSec: number | undefined): number {
  if (riseElapsedSec === undefined || riseElapsedSec >= 2.2) return 1;
  // Flat-stack far-to-near pop-up rise stagger (~0.04s per row)
  const delay = ty * 0.042;
  return sampleFlapRise(riseElapsedSec - delay, 0.88);
}

function drawWallStampPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  accentHex: string,
): void {
  ctx.save();
  ctx.font = '700 8.5px Georgia, serif';
  const w = Math.max(60, ctx.measureText(text).width + 24);
  const h = 15;
  drawPaperRect(ctx, cx - w / 2, cy - h / 2, w, h, PAPER_COLORS.card, 2.5, 1.1, true);
  // Small wax-dot accents with generous spacing from text
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(cx - w / 2 + 6, cy, 1.8, 0, Math.PI * 2);
  ctx.arc(cx + w / 2 - 6, cy, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAPER_COLORS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function drawPaperProp(
  ctx: CanvasRenderingContext2D,
  kind: string,
  tx: number,
  ty: number,
  params: OfficeSceneParams,
  shadowHex: string,
  glowPools: Array<{ x: number; y: number; r: number; color: string; alpha: number }>,
): void {
  const s = TILE_SIZE;
  const px = tx * s;
  const py = ty * s;
  const t = params.timeMs;
  const rise = getRiseForRow(ty, params.riseElapsedSec);

  if (kind === 'glass_wall') {
    drawContactPool(ctx, px + s / 2, py + 28, s * 0.52, 5, shadowHex, 0.25);
    withHingeRise(ctx, px + s / 2, py + 28, rise, () => {
      // Frosted translucent tissue glass panel
      ctx.save();
      ctx.fillStyle = 'rgba(219, 237, 244, 0.52)';
      ctx.fillRect(px, py + 7, s, 19);
      ctx.fillStyle = 'rgba(251, 246, 234, 0.45)';
      ctx.beginPath();
      ctx.moveTo(px + 4, py + 25);
      ctx.lineTo(px + 13, py + 8);
      ctx.lineTo(px + 18, py + 8);
      ctx.lineTo(px + 9, py + 25);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAPER_COLORS.ink;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px + 0.5, py + 7.5, s - 1, 18);
      // Lower slate sill
      drawPaperRect(ctx, px, py + 23, s, 6, '#5c6b7a', 1, 1.1);
      // Tiny cream masking tape tabs
      ctx.fillStyle = hexToRgba(PAPER_COLORS.core, 0.78);
      ctx.fillRect(px + 2, py + 21, 5, 4);
      ctx.fillRect(px + s - 7, py + 21, 5, 4);
      ctx.restore();
    });
    return;
  }

  if (kind === 'door_locked') {
    const isSecurity = tx === 10;
    const baseHex = isSecurity ? PAPER_COLORS.plum : PAPER_COLORS.teal;
    const archX = px + 2;
    const archY = py + 1;
    const archW = s - 4;
    const archH = s - 1;
    // Outer frame
    drawPaperRect(ctx, archX, archY, archW, archH, shadePaper(baseHex, 0.25), 4, 1.4, true, true);
    // Inner recessed door panel
    drawPaperRect(ctx, archX + 3, archY + 3, archW - 6, archH - 4, baseHex, 3, 1.1, true, true);
    // Tiny cream window slit
    ctx.fillStyle = hexToRgba(PAPER_COLORS.light, 0.5);
    ctx.fillRect(archX + 10, archY + 7, 8, 5);
    ctx.strokeStyle = PAPER_COLORS.ink;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(archX + 10, archY + 7, 8, 5);
    // Brass paper padlock
    ctx.fillStyle = PAPER_COLORS.ochre;
    ctx.strokeStyle = PAPER_COLORS.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px + s / 2, py + 19, 3.2, Math.PI, 0);
    ctx.stroke();
    drawPaperRect(ctx, px + s / 2 - 4, py + 19, 8, 6.5, PAPER_COLORS.ochre, 1.5, 1.1);
    // Clean wall sign sitting directly on row 0 above the door (zero speckling!)
    drawWallStampPlaque(
      ctx,
      px + s / 2,
      py - 15,
      isSecurity ? 'APPSEC' : 'SYS. DESIGN',
      baseHex,
    );
    return;
  }

  if (kind === 'server_rack') {
    drawPaperCastShadow(ctx, px + 3, py + 3, s - 6, s - 5, shadowHex, 0.26 * Math.min(1, rise));
    drawContactPool(ctx, px + s / 2, py + s - 2, 16, 6, shadowHex, 0.36 * Math.min(1, rise));
    withHingeRise(ctx, px + s / 2, py + s - 2, rise, () => {
      // Folded box side depth
      drawPaperRect(ctx, px + 4, py - 2, s - 8, 5, '#596778', 1, 1.1);
      // Rack main cardstock body
      drawPaperRect(ctx, px + 3, py + 2, s - 6, s - 4, '#364456', 2.5, 1.4, true);
      const blink = Math.floor(t / (params.incidentActive ? 190 : 560) + tx * 2 + ty) % 2 === 0;
      for (let row = 0; row < 4; row += 1) {
        ctx.fillStyle = '#202936';
        ctx.fillRect(px + 6, py + 6 + row * 5.5, s - 12, 3.8);
        const ledColor = params.incidentActive
          ? blink
            ? '#f06773'
            : '#8d2b36'
          : blink && row % 2 === 0
            ? '#74c68f'
            : '#ffc45a';
        ctx.fillStyle = ledColor;
        ctx.fillRect(px + 8, py + 7.2 + row * 5.5, 3, 1.8);
        ctx.fillRect(px + 13, py + 7.2 + row * 5.5, 2, 1.8);
      }
      if (params.incidentActive || params.themeMode !== 'day') {
        glowPools.push({
          x: px + s / 2,
          y: py + 15,
          r: params.incidentActive ? 42 : 30,
          color: params.incidentActive ? '#f43f5e' : '#74c68f',
          alpha: params.incidentActive ? 0.28 : 0.16,
        });
      }
    });
    return;
  }

  if (kind === 'war_screen') {
    // Framed dark slate paper screen mounted on wall/stand
    drawPaperRect(ctx, px + 1, py + 3, s - 2, s - 7, '#2d3748', 2.5, 1.3, true);
    const activeGlow = params.currentSprint === 4 || tx >= 19 || params.incidentActive;
    ctx.fillStyle = params.incidentActive ? '#4a1b24' : activeGlow ? '#1c2b3d' : '#354152';
    ctx.fillRect(px + 3, py + 5, s - 6, s - 11);
    for (let i = 0; i < 4; i += 1) {
      const h = 4 + Math.floor(Math.abs(Math.sin(t / 460 + i * 1.1 + tx)) * 10);
      ctx.fillStyle = params.incidentActive
        ? '#eb6b75'
        : activeGlow
          ? i % 2 === 0
            ? '#ffc45a'
            : '#7ec4a0'
          : '#8494a7';
      ctx.fillRect(px + 5.5 + i * 5.2, py + 21 - h, 3.6, h);
    }
    if (activeGlow && (params.themeMode !== 'day' || params.incidentActive)) {
      glowPools.push({
        x: px + s / 2,
        y: py + 14,
        r: 40,
        color: params.incidentActive ? '#ef5d69' : '#ffc45a',
        alpha: 0.24,
      });
    }
    return;
  }

  if (kind === 'desk') {
    const isPlayerPc = tx === 4 && ty === 10;
    const isServerTerminal = tx === 3 && ty === 3;
    drawPaperCastShadow(ctx, px + 1, py + 8, s - 2, 20, shadowHex, 0.24 * Math.min(1, rise));
    drawContactPool(ctx, px + s / 2, py + 27, 17, 6, shadowHex, 0.35 * Math.min(1, rise));
    withHingeRise(ctx, px + s / 2, py + 28, rise, () => {
      // Folded oak volume desk top + dark walnut front apron
      drawPaperRect(ctx, px + 1, py + 18, s - 2, 10, '#855f42', 1.5, 1.2);
      drawPaperRect(ctx, px + 1, py + 7, s - 2, 15, '#b6895e', 2, 1.4, true);
      // Printed woodgrain highlight strip on desk
      ctx.fillStyle = 'rgba(251, 246, 234, 0.22)';
      ctx.fillRect(px + 3, py + 9, s - 6, 3);

      if (isPlayerPc) {
        const sprint = params.currentSprint;
        if (sprint === 1) {
          drawPaperRect(ctx, px + 7, py + 1, 18, 12, '#344155', 2, 1.3);
          ctx.fillStyle = '#253244';
          ctx.fillRect(px + 9, py + 3, 14, 8);
          ctx.fillStyle = '#ffc45a';
          ctx.fillRect(px + 11, py + 5, 6, 1.5);
          ctx.fillStyle = '#8ec5a8';
          ctx.fillRect(px + 11, py + 8, 9, 1.5);
        } else if (sprint === 2) {
          drawPaperRect(ctx, px + 1, py + 1, 14, 11, '#344155', 1.5, 1.2);
          drawPaperRect(ctx, px + 17, py + 1, 14, 11, '#344155', 1.5, 1.2);
          ctx.fillStyle = '#7ec4a0';
          ctx.fillRect(px + 3, py + 3, 10, 7);
          ctx.fillStyle = '#ffc45a';
          ctx.fillRect(px + 19, py + 3, 10, 7);
        } else {
          drawPaperRect(ctx, px + 0.5, py, 31, 12, '#2f3b4d', 2, 1.3);
          ctx.fillStyle = sprint === 4 ? '#4d5b91' : '#3a7573';
          ctx.fillRect(px + 2.5, py + 2, 27, 8);
          ctx.fillStyle = PAPER_COLORS.light;
          ctx.fillRect(px + 5, py + 4, 12, 1.5);
          ctx.fillStyle = PAPER_COLORS.core;
          ctx.fillRect(px + 5, py + 7, 19, 1.5);
        }
        // Paper keyboard + tiny coral sticky note
        drawPaperRect(ctx, px + 9, py + 15, 14, 4.5, PAPER_COLORS.card, 1, 0.9);
        ctx.fillStyle = '#e5a454';
        ctx.fillRect(px + 24, py + 14, 4.5, 4.5);
        glowPools.push({
          x: px + s / 2,
          y: py + 10,
          r: params.themeMode === 'night' ? 52 : 34,
          color: '#ffc45a',
          alpha: params.themeMode === 'night' ? 0.34 : 0.14,
        });
      } else if (isServerTerminal) {
        drawPaperRect(ctx, px + 4, py, 24, 14, '#2d3748', 2, 1.3);
        ctx.fillStyle = params.incidentActive ? '#8f2936' : '#2a5a4d';
        ctx.fillRect(px + 6, py + 2, 20, 10);
        ctx.fillStyle = params.incidentActive ? '#ffc45a' : '#8fd3aa';
        ctx.fillRect(px + 8, py + 4.5, 10, 1.8);
        ctx.fillRect(px + 8, py + 8, 14, 1.8);
        glowPools.push({
          x: px + s / 2,
          y: py + 8,
          r: 44,
          color: params.incidentActive ? '#f43f5e' : '#74c68f',
          alpha: params.incidentActive ? 0.32 : params.themeMode === 'night' ? 0.25 : 0.12,
        });
      } else {
        // NPC desk monitor + cute tiny cup
        drawPaperRect(ctx, px + 8, py + 2, 16, 11, '#344155', 1.5, 1.2);
        ctx.fillStyle = '#7b99b5';
        ctx.fillRect(px + 10, py + 4, 12, 7);
        ctx.fillStyle = PAPER_COLORS.core;
        ctx.fillRect(px + 25, py + 13, 4, 4);
      }
    });
    return;
  }

  if (kind === 'whiteboard') {
    drawPaperCastShadow(ctx, px + 2, py + 6, s - 4, 20, shadowHex, 0.22 * Math.min(1, rise));
    withHingeRise(ctx, px + s / 2, py + 26, rise, () => {
      drawPaperRect(ctx, px + 1, py + 2, s - 2, s - 8, '#8a6443', 2, 1.3, true);
      drawPaperRect(ctx, px + 3, py + 4, s - 6, s - 12, PAPER_COLORS.card, 1.5, 0.9, false);
      // Curling pastel paper sticky notes
      const notes = [
        { x: 5, y: 7, c: '#8eb4c7', r: -0.06 },
        { x: 13, y: 6.5, c: '#e8b85a', r: 0.08 },
        { x: 20.5, y: 8, c: '#8fb388', r: -0.05 },
        { x: 7, y: 15, c: '#d17d67', r: 0.07 },
        { x: 15, y: 15, c: '#a997bd', r: -0.08 },
      ];
      for (const n of notes) {
        ctx.save();
        ctx.translate(px + n.x + 3, py + n.y + 3);
        ctx.rotate(n.r);
        ctx.fillStyle = 'rgba(62, 38, 24, 0.25)';
        ctx.fillRect(-2, -2, 6, 6);
        ctx.fillStyle = n.c;
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    });
    return;
  }

  if (kind === 'coffee') {
    drawContactPool(ctx, px + s / 2, py + 28, 15, 5, shadowHex, 0.34 * Math.min(1, rise));
    withHingeRise(ctx, px + s / 2, py + 28, rise, () => {
      drawPaperRect(ctx, px + 2, py + 12, s - 4, 17, '#876042', 2, 1.3, true);
      drawPaperRect(ctx, px + 7, py + 3, 18, 15, '#4c4643', 2, 1.3, true);
      ctx.fillStyle = PAPER_COLORS.ochre;
      ctx.fillRect(px + 9.5, py + 6, 13, 3.5);
      // Cream paper cup
      drawPaperRect(ctx, px + 13, py + 12, 6, 5.5, PAPER_COLORS.core, 1, 1);
      // Animated curling tissue-paper steam wisps!
      for (let i = 0; i < 3; i += 1) {
        const phase = ((t / 950) + i * 0.33) % 1;
        const sx = px + 14 + i * 3 + Math.sin(t / 320 + i * 2) * 2.2;
        const sy = py + 10 - phase * 14;
        ctx.fillStyle = hexToRgba(PAPER_COLORS.core, (1 - phase) * 0.65);
        ctx.beginPath();
        ctx.arc(sx, sy, 1.7 + phase * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return;
  }

  if (kind === 'plant') {
    // Slotted-cross paper plant (two intersecting foliage cards + round glue tab!)
    const sway = Math.sin(t / 1100 + tx * 1.3 + ty) * 0.035;
    drawContactPool(ctx, px + s / 2, py + 27, 13, 5, shadowHex, 0.34 * Math.min(1, rise));
    // Pale cream round glue tab on the floor
    ctx.fillStyle = hexToRgba(PAPER_COLORS.core, 0.68);
    ctx.beginPath();
    ctx.ellipse(px + s / 2, py + 27, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    withHingeRise(ctx, px + s / 2, py + 27, rise, () => {
      // Terracotta folded pot
      drawPaperRect(ctx, px + 10, py + 18, 12, 9, '#b56343', 2, 1.3, true);
      drawPaperRect(ctx, px + 8.5, py + 16, 15, 4, '#c77454', 1.5, 1.2, true);
      // Foliage with subtle paper sway
      ctx.save();
      ctx.translate(px + s / 2, py + 18);
      ctx.rotate(sway);
      // Back shaded slotted cross half
      ctx.fillStyle = '#4e694a';
      ctx.strokeStyle = PAPER_COLORS.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-4, -7, 6.5, 9, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Front scalloped foliage card
      ctx.fillStyle = '#6c8b63';
      ctx.beginPath();
      ctx.arc(0, -10, 7.5, 0, Math.PI * 2);
      ctx.arc(-6, -5, 5.2, 0, Math.PI * 2);
      ctx.arc(6, -5, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Warm cream lit rim on upper left + tiny ochre flower/bud accents
      ctx.strokeStyle = hexToRgba(PAPER_COLORS.core, 0.7);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-1, -10.5, 6, Math.PI * 0.9, Math.PI * 1.65);
      ctx.stroke();
      ctx.fillStyle = '#e5b254';
      ctx.beginPath();
      ctx.arc(-3, -7, 1.6, 0, Math.PI * 2);
      ctx.arc(4, -9, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
}

function drawPaperPuppet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colors: {
    shirt: string;
    hair: string;
    skin: string;
    accent?: string;
    glasses?: boolean;
    headset?: boolean;
  },
  moving: boolean,
  timeMs: number,
  shadowHex: string,
  rise: number,
  labelInfo?: { text: string; offsetY?: number; isPlayer?: boolean },
  highlight?: boolean,
): void {
  const px = x * TILE_SIZE;
  const py = y * TILE_SIZE;
  const cx = px + 16;
  const footY = py + 28;
  const bob = moving ? Math.sin(timeMs / 95) * 1.5 : Math.sin(timeMs / 1000 + x * 2) * 0.6;
  const tilt = moving ? Math.sin(timeMs / 110) * 0.065 : 0;
  const legStep = moving ? Math.sin(timeMs / 95) * 2.5 : 0;
  const blink = (Math.floor(timeMs / 2400 + x * 3 + y) % 7) === 0 && (timeMs % 2400) < 120;

  // Contact shadow & pale cream round glue tab on the floor
  drawContactPool(ctx, cx, footY, 12, 4.8, shadowHex, 0.42 * Math.min(1, rise));
  ctx.save();
  ctx.fillStyle = highlight
    ? 'rgba(255, 212, 118, 0.92)'
    : hexToRgba(PAPER_COLORS.core, 0.85);
  ctx.strokeStyle = highlight ? PAPER_COLORS.accent : hexToRgba(PAPER_COLORS.ink, 0.55);
  ctx.lineWidth = highlight ? 2 : 1;
  ctx.beginPath();
  ctx.ellipse(cx, footY, highlight ? 13 : 10, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  withHingeRise(ctx, cx, footY, rise, () => {
    ctx.save();
    ctx.translate(cx, footY + bob);
    ctx.rotate(tilt);

    // Subtle folded cardboard back edge offset
    ctx.fillStyle = hexToRgba(shadePaper(colors.shirt, 0.42), 0.7);
    ctx.beginPath();
    ctx.roundRect(-8.5, -17, 19, 13, 4);
    ctx.fill();

    // Two alternating cut-paper leg cards
    drawPaperRect(ctx, -6, -7 + Math.max(0, legStep), 4.6, 7, '#433834', 1.5, 1.1, false);
    drawPaperRect(ctx, 1.4, -7 + Math.max(0, -legStep), 4.6, 7, '#433834', 1.5, 1.1, false);

    // Torso paper card (shirt/jacket with tiny collar fold)
    drawPaperRect(ctx, -8.5, -17, 17, 11.5, colors.shirt, 3.5, 1.4, true);
    // Collar detail
    ctx.fillStyle = tintPaper(colors.accent ?? colors.shirt, 0.55);
    ctx.beginPath();
    ctx.moveTo(-4, -17);
    ctx.lineTo(0, -13);
    ctx.lineTo(4, -17);
    ctx.closePath();
    ctx.fill();

    // Little side arms
    drawPaperRect(ctx, -11.5, -15.5, 3.5, 7.5, shadePaper(colors.shirt, 0.08), 1.5, 1.1);
    drawPaperRect(ctx, 8, -15.5, 3.5, 7.5, shadePaper(colors.shirt, 0.08), 1.5, 1.1);

    // Rounded head cardstock cutout
    ctx.fillStyle = colors.skin;
    ctx.strokeStyle = PAPER_COLORS.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-8, -29.5, 16, 13.5, 6);
    ctx.fill();
    ctx.stroke();

    // Hair bangs + crown
    ctx.fillStyle = colors.hair;
    ctx.beginPath();
    ctx.roundRect(-8.8, -32.2, 17.6, 8, [7, 7, 3, 3]);
    ctx.fill();
    ctx.stroke();
    // Lit-side cream highlight on upper left of hair
    ctx.strokeStyle = hexToRgba(PAPER_COLORS.core, 0.65);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-2.5, -27.5, 5.2, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();

    // Rosy paper cheeks
    ctx.fillStyle = 'rgba(214, 116, 98, 0.45)';
    ctx.beginPath();
    ctx.arc(-4.6, -20.5, 1.7, 0, Math.PI * 2);
    ctx.arc(4.6, -20.5, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (with blink!)
    ctx.fillStyle = PAPER_COLORS.ink;
    if (blink) {
      ctx.fillRect(-4.5, -22.5, 2.5, 1);
      ctx.fillRect(2, -22.5, 2.5, 1);
    } else {
      ctx.beginPath();
      ctx.arc(-3.2, -22.5, 1.35, 0, Math.PI * 2);
      ctx.arc(3.2, -22.5, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smile
    ctx.strokeStyle = PAPER_COLORS.ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, -20.4, 2.2, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Glasses / Headset details
    if (colors.glasses) {
      ctx.strokeStyle = PAPER_COLORS.core;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-5.8, -24.5, 4.8, 3.8);
      ctx.strokeRect(1, -24.5, 4.8, 3.8);
      ctx.beginPath();
      ctx.moveTo(-1, -22.8);
      ctx.lineTo(1, -22.8);
      ctx.stroke();
    }
    if (colors.headset) {
      ctx.fillStyle = PAPER_COLORS.core;
      ctx.strokeStyle = PAPER_COLORS.ink;
      ctx.lineWidth = 0.9;
      ctx.fillRect(-9.5, -25, 2.4, 5.2);
      ctx.strokeRect(-9.5, -25, 2.4, 5.2);
      ctx.beginPath();
      ctx.moveTo(-8, -20.5);
      ctx.lineTo(-3, -19);
      ctx.stroke();
    }

    ctx.restore();
  });

  // Clean paper ribbon name tag (with smart Y offset so labels never collide)
  if (labelInfo && rise > 0.7) {
    ctx.save();
    ctx.font = '700 8.8px Georgia, serif';
    const w = ctx.measureText(labelInfo.text).width + 10;
    const h = 13;
    const lx = cx - w / 2;
    const ly = footY + 3 + (labelInfo.offsetY ?? 0);
    const bg = labelInfo.isPlayer ? '#a94e34' : PAPER_COLORS.card;
    drawPaperRect(ctx, lx, ly, w, h, bg, 2.5, 1, false);
    ctx.fillStyle = labelInfo.isPlayer ? PAPER_COLORS.core : PAPER_COLORS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelInfo.text, cx, ly + h / 2 + 0.5);
    ctx.restore();
  }
}

function drawQuestMarker(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  text: string,
  urgent: boolean,
  timeMs: number,
): void {
  const px = tx * TILE_SIZE + 16;
  const floatY = Math.sin(timeMs / 260) * 3;
  const py = ty * TILE_SIZE - 14 + floatY;
  const bg = urgent ? PAPER_COLORS.rose : PAPER_COLORS.ochre;

  ctx.save();
  // Little paper tab pin below badge
  ctx.fillStyle = bg;
  ctx.strokeStyle = PAPER_COLORS.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(px - 4, py + 7);
  ctx.lineTo(px + 4, py + 7);
  ctx.lineTo(px, py + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawPaperRect(ctx, px - 11, py - 9, 22, 17, bg, 3.5, 1.3, true);
  ctx.fillStyle = PAPER_COLORS.core;
  ctx.font = '700 10.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px, py);
  ctx.restore();
}

export function drawOfficeScene(
  ctx: CanvasRenderingContext2D,
  params: OfficeSceneParams,
): void {
  const width = MAP_COLS * TILE_SIZE;
  const height = MAP_ROWS * TILE_SIZE;
  const shadowHex = getShadowTint(params.themeMode);
  const glowPools: Array<{ x: number; y: number; r: number; color: string; alpha: number }> = [];

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';

  // 1. Cached fibrous printed ground & diorama walls
  const ground = getGroundCache(params.currentSprint);
  ctx.drawImage(ground, 0, 0);

  // 2. Stamped room wall/floor plaques (cleanly separated from server racks & doors!)
  drawWallStampPlaque(
    ctx,
    3.5 * TILE_SIZE,
    18,
    'SALA DE SERVIDORES',
    params.incidentActive ? PAPER_COLORS.rose : PAPER_COLORS.slate,
  );
  drawWallStampPlaque(
    ctx,
    20 * TILE_SIZE,
    18,
    params.currentSprint >= 2 ? 'QA & FINANCEIRO' : 'QA · CAP. 2',
    params.currentSprint >= 2 ? PAPER_COLORS.ochre : '#8b8378',
  );

  // Floor ink stamps (non-overlapping open tiles)
  ctx.save();
  ctx.font = '700 8.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(62, 38, 24, 0.74)';
  ctx.fillText(
    params.currentSprint === 4
      ? 'WAR ROOM · BLACK FRIDAY'
      : params.currentSprint === 3
        ? 'LAB ENGENHARIA'
        : 'CHECKOUT',
    1.25 * TILE_SIZE,
    9.45 * TILE_SIZE,
  );
  ctx.fillText('COPA', 19.35 * TILE_SIZE, 10.45 * TILE_SIZE);
  ctx.restore();

  // 3. Hand-inked dashed click target mark on the floor (paper-ui.md section 2)
  if (params.clickMark) {
    const cm = params.clickMark;
    const fadeIn = Math.min(1, (params.timeMs - cm.startedAt) / 100);
    const fadeOut =
      cm.fadeOutAt !== null ? Math.max(0, 1 - (params.timeMs - cm.fadeOutAt) / 900) : 1;
    const alpha = fadeIn * fadeOut;
    if (alpha > 0.02) {
      drawInkedClickRing(
        ctx,
        cm.x * TILE_SIZE + 16,
        cm.y * TILE_SIZE + 18,
        12,
        alpha,
        cm.seed,
      );
    }
  }

  // 4. Depth-sorted props + NPCs + Player
  type RenderItem = { y: number; draw: () => void };
  const items: RenderItem[] = [];

  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      const kind = OFFICE_GRID[ty][tx];
      if (!kind.startsWith('floor_') && kind !== 'wall') {
        items.push({
          y: ty + 0.05,
          draw: () => drawPaperProp(ctx, kind, tx, ty, params, shadowHex, glowPools),
        });
      }
    }
  }

  for (const npc of OFFICE_NPCS) {
    const npcRise = getRiseForRow(npc.y, params.riseElapsedSec);
    const isThisNpcAbovePlayer =
      Math.abs(npc.x - params.player.x) < 1.1 &&
      params.player.y > npc.y &&
      params.player.y - npc.y < 1.3;
    items.push({
      y: npc.y + 0.35,
      draw: () =>
        drawPaperPuppet(
          ctx,
          npc.x,
          npc.y,
          NPC_PALETTES[npc.id],
          false,
          params.timeMs,
          shadowHex,
          npcRise,
          { text: npc.name, offsetY: isThisNpcAbovePlayer ? -52 : 2 },
          params.nearby?.kind === 'npc' && params.nearby.id === npc.id,
        ),
    });
  }

  const playerRise = getRiseForRow(params.player.y, params.riseElapsedSec);
  const pColors = AVATAR_PALETTES[params.player.avatarId];
  items.push({
    y: params.player.y + 0.35,
    draw: () =>
      drawPaperPuppet(
        ctx,
        params.player.x,
        params.player.y,
        pColors,
        params.player.moving,
        params.timeMs,
        shadowHex,
        playerRise,
        { text: 'Você', offsetY: 2, isPlayer: true },
        false,
      ),
  });

  items.sort((a, b) => a.y - b.y);
  for (const item of items) {
    item.draw();
  }

  // 5. Ambient floating sunlit dust motes (paper life!)
  ctx.save();
  for (let i = 0; i < 14; i += 1) {
    const seed = i * 97.3;
    const mx = ((seed * 13 + params.timeMs * 0.008 * (0.6 + (i % 3) * 0.2)) % (width - 40)) + 20;
    const my = ((seed * 7 + Math.sin(params.timeMs / 1800 + i) * 18) % (height - 40)) + 20;
    ctx.fillStyle =
      params.themeMode === 'night'
        ? 'rgba(255, 212, 130, 0.28)'
        : 'rgba(251, 246, 234, 0.42)';
    ctx.beginPath();
    ctx.arc(mx, my, 1.1 + (i % 2) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Chapter dusk/night re-lighting + warm glowing monitor/lamp pools!
  if (params.themeMode === 'dusk') {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(218, 186, 206, 0.34)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  } else if (params.themeMode === 'night') {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(66, 82, 132, 0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (glowPools.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pool of glowPools) {
      const g = ctx.createRadialGradient(pool.x, pool.y, 2, pool.x, pool.y, pool.r);
      g.addColorStop(0, hexToRgba(pool.color, pool.alpha));
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. P0 Emergency pulsing crimson lantern rim (Server Room + borders)
  if (params.incidentActive) {
    const pulse = (Math.sin(params.timeMs / 290) + 1) / 2;
    const g = ctx.createRadialGradient(
      3.5 * TILE_SIZE,
      3.5 * TILE_SIZE,
      14,
      3.5 * TILE_SIZE,
      3.5 * TILE_SIZE,
      180,
    );
    g.addColorStop(0, `rgba(210, 62, 76, ${0.14 + pulse * 0.14})`);
    g.addColorStop(1, 'rgba(210, 62, 76, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // 8. Macro tilt-shift focus softening bands & subtle warm paper vignette
  drawTiltShiftBands(ctx, width, height, shadowHex);
  drawPaperVignette(ctx, width, height, params.themeMode);

  // 9. Objective marker floating over active NPC or Station (drawn sharp above lighting!)
  if (params.objectiveTargetId) {
    const npc = OFFICE_NPCS.find((n) => n.id === params.objectiveTargetId);
    const station = OFFICE_STATIONS.find((s) => s.id === params.objectiveTargetId);
    if (npc) {
      drawQuestMarker(
        ctx,
        npc.x,
        npc.y,
        params.objectiveUrgent ? '!!' : '!',
        params.objectiveUrgent,
        params.timeMs,
      );
    } else if (station) {
      drawQuestMarker(
        ctx,
        station.x,
        station.y,
        params.objectiveUrgent ? '!!' : '▼',
        params.objectiveUrgent,
        params.timeMs,
      );
    }
  }

  // 10. Proximity [E] die-cut paper prompt bubble
  if (params.nearby) {
    const label = `[E] ${params.nearby.label}`;
    ctx.save();
    ctx.font = '700 11px Georgia, serif';
    const w = ctx.measureText(label).width + 18;
    const bx = Math.max(8, Math.min(width - w - 8, params.nearby.x * TILE_SIZE + 16 - w / 2));
    const by = Math.max(8, params.nearby.y * TILE_SIZE - 34);
    drawContactPool(ctx, bx + w / 2, by + 23, w * 0.45, 4, shadowHex, 0.3);
    drawPaperRect(ctx, bx, by, w, 22, PAPER_COLORS.card, 4, 1.4, true);
    ctx.fillStyle = PAPER_COLORS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + w / 2, by + 11.5);
    ctx.restore();
  }
}

export interface PixelPortraitProps {
  speaker: PersonaId | 'narrator' | 'player';
  mood?: MoodId;
  avatarId?: AvatarId;
  size?: number;
}

/** Multi-layer die-cut papercraft SVG character portrait (replaces blocky 16x16 pixels). */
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
        viewBox="0 0 64 64"
        className="shrink-0 rounded-md"
        style={{
          filter: 'drop-shadow(1px 2px 2px rgba(62,38,24,0.35))',
        }}
        aria-hidden="true"
      >
        <rect x="3" y="3" width="58" height="58" rx="8" fill="#efe0c2" stroke="#3e2618" strokeWidth="2.5" />
        <path d="M8 9h44" stroke="#fbf6ea" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        <rect x="13" y="16" width="38" height="28" rx="4" fill="#2c3749" stroke="#3e2618" strokeWidth="2.2" />
        <rect x="17" y="20" width="30" height="20" rx="2" fill="#18202d" />
        <path d="M22 26l6 4.5-6 4.5M32 35h10" fill="none" stroke="#ffc45a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="24" y="47" width="16" height="4" rx="2" fill="#a94e34" stroke="#3e2618" strokeWidth="1.4" />
      </svg>
    );
  }

  const palette =
    speaker === 'player'
      ? AVATAR_PALETTES[avatarId]
      : NPC_PALETTES[speaker];
  const bg =
    mood === 'alert'
      ? '#ebd0c9'
      : mood === 'happy'
        ? '#d8e3d2'
        : mood === 'thinking'
          ? '#d6dce6'
          : '#e6d8be';

  const eyeY = mood === 'thinking' ? 29.5 : 30.5;
  const hairDark = shadePaper(palette.hair, 0.25);
  const shirtLit = tintPaper(palette.shirt, 0.35);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-md"
      style={{
        filter: 'drop-shadow(1px 2px 2px rgba(62,38,24,0.34))',
      }}
      aria-hidden="true"
    >
      {/* Cardstock base backing */}
      <rect x="2.5" y="2.5" width="59" height="59" rx="8" fill={bg} stroke="#3e2618" strokeWidth="2.4" />
      {/* Upper-left lit paper edge */}
      <path d="M8 9.5C8 6.5 10.5 5 13 5h36" fill="none" stroke="#fbf6ea" strokeWidth="2" strokeLinecap="round" opacity="0.72" />

      {/* Subtle warm contact drop under puppet bust */}
      <ellipse cx="34" cy="56" rx="20" ry="6" fill="#6b4528" opacity="0.18" />

      {/* Shoulders & shirt card */}
      <path
        d="M12 60C12 47 20 43 32 43C44 43 52 47 52 60Z"
        fill={palette.shirt}
        stroke="#3e2618"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M16 56C16.5 48.5 22 45.5 29 45" fill="none" stroke={shirtLit} strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
      {/* Collar V-fold */}
      <path d="M24 44L32 52L40 44" fill="#f4ead6" stroke="#3e2618" strokeWidth="1.8" strokeLinejoin="round" />

      {/* Neck */}
      <rect x="28" y="38" width="8" height="8" rx="3" fill={shadePaper(palette.skin, 0.08)} stroke="#3e2618" strokeWidth="1.8" />

      {/* Hair back volume */}
      <ellipse cx="32" cy="26" rx="17" ry="15" fill={hairDark} stroke="#3e2618" strokeWidth="2.1" />

      {/* Ears */}
      <circle cx="16.5" cy="30" r="3.6" fill={palette.skin} stroke="#3e2618" strokeWidth="1.8" />
      <circle cx="47.5" cy="30" r="3.6" fill={palette.skin} stroke="#3e2618" strokeWidth="1.8" />

      {/* Head cardstock cutout */}
      <rect x="17" y="17" width="30" height="25" rx="12" fill={palette.skin} stroke="#3e2618" strokeWidth="2.2" />

      {/* Hair bangs & lit rim */}
      <path
        d="M15.5 24C16 14 23 10.5 32 10.5C41 10.5 48 14 48.5 24C44 19 37 21 32 19C26 22 19 19 15.5 24Z"
        fill={palette.hair}
        stroke="#3e2618"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M21 15C24.5 12.8 29 12.2 34 12.5" fill="none" stroke="#fbf6ea" strokeWidth="1.5" strokeLinecap="round" opacity="0.52" />

      {/* Rosy paper cheeks */}
      <ellipse cx="23.5" cy="34.5" rx="3.2" ry="1.9" fill="#d87f6b" opacity="0.45" />
      <ellipse cx="40.5" cy="34.5" rx="3.2" ry="1.9" fill="#d87f6b" opacity="0.45" />

      {/* Eyebrows by mood */}
      {mood === 'alert' ? (
        <>
          <path d="M22 25.5L28 27.5" stroke="#3e2618" strokeWidth="2" strokeLinecap="round" />
          <path d="M42 25.5L36 27.5" stroke="#3e2618" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : mood === 'thinking' ? (
        <>
          <path d="M22 26.5H28" stroke="#3e2618" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M36 25.5Q39 23.5 42 25.5" fill="none" stroke="#3e2618" strokeWidth="1.9" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M22.5 26Q25.5 24.5 28 26" fill="none" stroke="#3e2618" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M36 26Q38.5 24.5 41.5 26" fill="none" stroke="#3e2618" strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      <circle cx="25.5" cy={eyeY} r="2.2" fill="#3e2618" />
      <circle cx="38.5" cy={eyeY} r="2.2" fill="#3e2618" />
      <circle cx="24.8" cy={eyeY - 0.8} r="0.7" fill="#fbf6ea" />
      <circle cx="37.8" cy={eyeY - 0.8} r="0.7" fill="#fbf6ea" />

      {/* Glasses (Helena) */}
      {'glasses' in palette && palette.glasses && (
        <g stroke="#3e2618" strokeWidth="1.7" fill="rgba(251,246,234,0.22)">
          <rect x="20.5" y="27.2" width="10" height="7" rx="2.5" />
          <rect x="33.5" y="27.2" width="10" height="7" rx="2.5" />
          <line x1="30.5" y1="30.5" x2="33.5" y2="30.5" />
        </g>
      )}

      {/* Headset (Camila / Diego) */}
      {'headset' in palette && palette.headset && (
        <g>
          <path d="M16.5 27C16.5 16 23 11.5 32 11.5C41 11.5 47.5 16 47.5 27" fill="none" stroke="#3e2618" strokeWidth="2.2" />
          <rect x="13" y="25.5" width="5.5" height="9" rx="2.5" fill="#f4ead6" stroke="#3e2618" strokeWidth="1.8" />
          <rect x="45.5" y="25.5" width="5.5" height="9" rx="2.5" fill="#f4ead6" stroke="#3e2618" strokeWidth="1.8" />
          <path d="M16.5 33.5Q21 38 28 37.5" fill="none" stroke="#3e2618" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {/* Mouth by mood */}
      {mood === 'happy' ? (
        <path d="M27.5 35.5Q32 40.2 36.5 35.5" fill="#b85a4a" stroke="#3e2618" strokeWidth="1.8" strokeLinecap="round" />
      ) : mood === 'alert' ? (
        <ellipse cx="32" cy="36.8" rx="3.2" ry="2.7" fill="#9e433c" stroke="#3e2618" strokeWidth="1.7" />
      ) : mood === 'thinking' ? (
        <path d="M29 36.6Q32.5 35.4 35.5 36.8" fill="none" stroke="#3e2618" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M28.5 36.2Q32 38.6 35.5 36.2" fill="none" stroke="#3e2618" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}
