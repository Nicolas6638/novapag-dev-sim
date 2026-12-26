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

export const AVATAR_PALETTES: Record<
  AvatarId,
  { label: string; shirt: string; hair: string; skin: string; accent: string }
> = {
  dev_cyan: {
    label: 'Ciano',
    shirt: '#0ea5e9',
    hair: '#1e293b',
    skin: '#f1c27d',
    accent: '#7dd3fc',
  },
  dev_amber: {
    label: 'Âmbar',
    shirt: '#f59e0b',
    hair: '#451a03',
    skin: '#d2996a',
    accent: '#fde68a',
  },
  dev_violet: {
    label: 'Violeta',
    shirt: '#8b5cf6',
    hair: '#2e1065',
    skin: '#ffdbac',
    accent: '#ddd6fe',
  },
  dev_emerald: {
    label: 'Esmeralda',
    shirt: '#10b981',
    hair: '#111827',
    skin: '#8d5524',
    accent: '#a7f3d0',
  },
};

const NPC_PALETTES: Record<
  PersonaId,
  { shirt: string; hair: string; skin: string; glasses?: boolean; headset?: boolean }
> = {
  helena: { shirt: '#6366f1', hair: '#1e1b4b', skin: '#f1c27d', glasses: true },
  rafael: { shirt: '#10b981', hair: '#451a03', skin: '#c68642' },
  camila: { shirt: '#f59e0b', hair: '#7c2d12', skin: '#ffdbac', headset: true },
  diego: { shirt: '#f43f5e', hair: '#18181b', skin: '#8d5524', headset: true },
};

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
  objectiveTargetId: PersonaId | StationId | null;
  objectiveUrgent: boolean;
  nearby: NearbyInteractable | null;
}

function drawFloorTile(
  ctx: CanvasRenderingContext2D,
  kind: string,
  px: number,
  py: number,
  tx: number,
  ty: number,
): void {
  const s = TILE_SIZE;
  switch (kind) {
    case 'floor_wood': {
      const alt = (tx + ty) % 2 === 0;
      ctx.fillStyle = alt ? '#232936' : '#1f2531';
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#181d27';
      ctx.fillRect(px, py + 15, s, 1);
      ctx.fillRect(px, py + 31, s, 1);
      if ((tx * 7 + ty * 3) % 3 === 0) {
        ctx.fillRect(px + 10, py, 1, 15);
      }
      break;
    }
    case 'floor_tech': {
      const alt = (tx + ty) % 2 === 0;
      ctx.fillStyle = alt ? '#131d29' : '#101824';
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#1e2f42';
      ctx.fillRect(px, py, s, 1);
      ctx.fillRect(px, py, 1, s);
      break;
    }
    case 'floor_carpet': {
      ctx.fillStyle = '#1e2438';
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#252c45';
      ctx.fillRect(px + 4, py + 4, s - 8, s - 8);
      break;
    }
    case 'floor_corridor': {
      const alt = (tx + ty) % 2 === 0;
      ctx.fillStyle = alt ? '#272f3d' : '#222a36';
      ctx.fillRect(px, py, s, s);
      break;
    }
    default: {
      ctx.fillStyle = '#1f2531';
      ctx.fillRect(px, py, s, s);
      break;
    }
  }
}

function drawWallOrProp(
  ctx: CanvasRenderingContext2D,
  kind: string,
  tx: number,
  ty: number,
  params: OfficeSceneParams,
): void {
  const s = TILE_SIZE;
  const px = tx * s;
  const py = ty * s;
  const t = params.timeMs;

  if (kind === 'wall') {
    ctx.fillStyle = '#11151d';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = ty === 1 ? '#2e3848' : '#1b222e';
    ctx.fillRect(px, py, s, ty === 1 ? s - 6 : s);
    if (ty === 1) {
      ctx.fillStyle = '#0c1017';
      ctx.fillRect(px, py + s - 6, s, 6);
    }
    return;
  }

  // Always draw underlying floor first for props
  const underFloor = tx <= 6 && ty <= 5 ? 'floor_tech' : tx >= 17 && ty <= 5 ? 'floor_carpet' : 'floor_wood';
  drawFloorTile(ctx, underFloor, px, py, tx, ty);

  if (kind === 'glass_wall') {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.2)';
    ctx.fillRect(px, py + 8, s, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px, py + 8, s, 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(px, py + 24, s, 6);
    return;
  }

  if (kind === 'door_locked') {
    const isSecurity = tx === 10;
    ctx.fillStyle = '#1e2633';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = isSecurity ? '#4c1d95' : '#0f766e';
    ctx.fillRect(px + 3, py + 2, s - 6, s - 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + 6, py + 5, s - 12, s - 10);
    // Padlock icon
    ctx.fillStyle = isSecurity ? '#c084fc' : '#5eead4';
    ctx.fillRect(px + 13, py + 13, 6, 6);
    ctx.fillRect(px + 14, py + 10, 4, 3);
    // Small sign above door
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isSecurity ? '#e9d5ff' : '#ccfbf1';
    ctx.fillText(isSecurity ? 'APPSEC' : 'SYS.DES', px + s / 2, py - 4);
    return;
  }

  if (kind === 'server_rack') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + 3, py + 2, s - 6, s - 4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 5, py + 4, s - 10, s - 8);
    const blink = Math.floor(t / (params.incidentActive ? 180 : 500) + tx + ty) % 2 === 0;
    for (let row = 0; row < 4; row += 1) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(px + 7, py + 6 + row * 5, s - 14, 3);
      ctx.fillStyle = params.incidentActive
        ? blink
          ? '#fb7185'
          : '#881337'
        : blink && row % 2 === 0
          ? '#34d399'
          : '#0ea5e9';
      ctx.fillRect(px + 8, py + 7 + row * 5, 2, 1);
      ctx.fillRect(px + 12, py + 7 + row * 5, 2, 1);
    }
    return;
  }

  if (kind === 'war_screen') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + 1, py + 4, s - 2, s - 8);
    const glow = params.currentSprint === 4 || tx >= 19;
    ctx.fillStyle = params.incidentActive
      ? '#4c0519'
      : glow
        ? '#082f49'
        : '#1e293b';
    ctx.fillRect(px + 3, py + 6, s - 6, s - 12);
    // Animated metric bars
    for (let i = 0; i < 4; i += 1) {
      const h = 4 + Math.floor(Math.abs(Math.sin(t / 400 + i + tx)) * 10);
      ctx.fillStyle = params.incidentActive
        ? '#f43f5e'
        : glow
          ? i % 2 === 0
            ? '#38bdf8'
            : '#34d399'
          : '#475569';
      ctx.fillRect(px + 6 + i * 5, py + 20 - h, 3, h);
    }
    return;
  }

  if (kind === 'desk') {
    const isPlayerPc = tx === 4 && ty === 10;
    const isServerTerminal = tx === 3 && ty === 3;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(px + 1, py + 12, s - 2, 18);
    // Wood top
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(px + 1, py + 8, s - 2, 18);
    ctx.fillStyle = '#73503f';
    ctx.fillRect(px + 1, py + 8, s - 2, 10);
    // Front apron
    ctx.fillStyle = '#3e2b22';
    ctx.fillRect(px + 2, py + 24, s - 4, 6);

    if (isPlayerPc) {
      // Monitor upgrades per Sprint!
      const sprint = params.currentSprint;
      ctx.fillStyle = '#0f172a';
      if (sprint === 1) {
        ctx.fillRect(px + 8, py + 2, 16, 11);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px + 10, py + 4, 12, 7);
      } else if (sprint === 2) {
        ctx.fillRect(px + 2, py + 2, 13, 10);
        ctx.fillRect(px + 17, py + 2, 13, 10);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px + 4, py + 4, 9, 6);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(px + 19, py + 4, 9, 6);
      } else {
        ctx.fillRect(px + 1, py + 1, 30, 11);
        ctx.fillStyle = sprint === 4 ? '#818cf8' : '#2dd4bf';
        ctx.fillRect(px + 3, py + 3, 26, 7);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px + 5, py + 5, 10, 1);
        ctx.fillRect(px + 5, py + 7, 16, 1);
      }
      // Keyboard
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px + 10, py + 16, 12, 4);
    } else if (isServerTerminal) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px + 5, py + 1, 22, 13);
      ctx.fillStyle = params.incidentActive ? '#f43f5e' : '#10b981';
      ctx.fillRect(px + 7, py + 3, 18, 9);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px + 9, py + 5, 10, 2);
      ctx.fillRect(px + 9, py + 8, 6, 2);
    } else {
      // Standard monitor on NPC desks
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px + 9, py + 3, 14, 10);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(px + 11, py + 5, 10, 6);
    }
    return;
  }

  if (kind === 'whiteboard') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(px + 1, py + 4, s - 2, s - 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px + 3, py + 6, s - 6, s - 14);
    // Tiny sticky notes
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + 5, py + 9, 5, 5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px + 13, py + 9, 5, 5);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(px + 21, py + 11, 5, 5);
    ctx.fillStyle = '#6366f1';
    ctx.fillRect(px + 7, py + 17, 6, 4);
    return;
  }

  if (kind === 'coffee') {
    ctx.fillStyle = '#3e2b22';
    ctx.fillRect(px + 2, py + 8, s - 4, 22);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 7, py + 3, 18, 16);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px + 10, py + 6, 12, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(px + 13, py + 13, 6, 4);
    // Animated steam
    const rise = Math.floor((t / 280) % 6);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.fillRect(px + 14, py + 1 - rise, 2, 3);
    ctx.fillRect(px + 18, py + 2 - rise, 2, 2);
    return;
  }

  if (kind === 'plant') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px + 8, py + 24, 16, 5);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(px + 10, py + 18, 12, 10);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(px + 6, py + 8, 20, 12);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(px + 8, py + 4, 16, 10);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(px + 11, py + 6, 6, 4);
  }
}

function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colors: { shirt: string; hair: string; skin: string; glasses?: boolean; headset?: boolean },
  moving: boolean,
  timeMs: number,
  nameLabel?: string,
  highlight?: boolean,
): void {
  const px = Math.round(x * TILE_SIZE);
  const py = Math.round(y * TILE_SIZE);
  const bob = moving ? (Math.floor(timeMs / 130) % 2 === 0 ? -1 : 1) : 0;
  const legStep = moving ? (Math.floor(timeMs / 130) % 2 === 0 ? 1 : -1) : 0;

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(px + 8, py + 25, 16, 5);

  if (highlight) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 4, py + 2, 24, 28);
  }

  // Legs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(px + 10, py + 21 + Math.max(0, legStep), 5, 6);
  ctx.fillRect(px + 17, py + 21 + Math.max(0, -legStep), 5, 6);

  // Torso
  ctx.fillStyle = colors.shirt;
  ctx.fillRect(px + 8, py + 13 + bob, 16, 10);
  // Arms
  ctx.fillRect(px + 6, py + 14 + bob, 2, 7);
  ctx.fillRect(px + 24, py + 14 + bob, 2, 7);

  // Head
  ctx.fillStyle = colors.skin;
  ctx.fillRect(px + 9, py + 4 + bob, 14, 10);

  // Hair
  ctx.fillStyle = colors.hair;
  ctx.fillRect(px + 8, py + 2 + bob, 16, 5);
  ctx.fillRect(px + 8, py + 5 + bob, 2, 4);
  ctx.fillRect(px + 22, py + 5 + bob, 2, 4);

  // Eyes / Glasses
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(px + 12, py + 9 + bob, 2, 2);
  ctx.fillRect(px + 18, py + 9 + bob, 2, 2);
  if (colors.glasses) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 11, py + 8 + bob, 4, 4);
    ctx.strokeRect(px + 17, py + 8 + bob, 4, 4);
  }
  if (colors.headset) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px + 7, py + 7 + bob, 2, 4);
    ctx.fillRect(px + 8, py + 10 + bob, 4, 1);
  }

  if (nameLabel) {
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(nameLabel).width + 8;
    ctx.fillStyle = 'rgba(13, 17, 23, 0.8)';
    ctx.fillRect(px + 16 - w / 2, py + 30, w, 12);
    ctx.fillStyle = '#e6edf3';
    ctx.fillText(nameLabel, px + 16, py + 39);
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
  const floatY = Math.sin(timeMs / 250) * 3;
  const py = ty * TILE_SIZE - 8 + floatY;

  ctx.fillStyle = urgent ? '#f43f5e' : '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(px - 10, py - 9, 20, 16, 4);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, px, py + 3);
}

function drawZoneLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void {
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.fillText(text, x * TILE_SIZE + 4, y * TILE_SIZE + 12);
}

export function drawOfficeScene(
  ctx: CanvasRenderingContext2D,
  params: OfficeSceneParams,
): void {
  const width = MAP_COLS * TILE_SIZE;
  const height = MAP_ROWS * TILE_SIZE;
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;

  // 1. Render tiles and props
  for (let ty = 0; ty < MAP_ROWS; ty += 1) {
    for (let tx = 0; tx < MAP_COLS; tx += 1) {
      const kind = OFFICE_GRID[ty][tx];
      if (kind.startsWith('floor_')) {
        drawFloorTile(ctx, kind, tx * TILE_SIZE, ty * TILE_SIZE, tx, ty);
      } else {
        drawWallOrProp(ctx, kind, tx, ty, params);
      }
    }
  }

  // 2. Subtle room labels
  drawZoneLabel(ctx, 'SALA DE SERVIDORES', 1, 2, params.incidentActive ? '#fb7185' : '#38bdf8');
  drawZoneLabel(
    ctx,
    params.currentSprint >= 2 ? 'ALA QA & FINANCEIRO' : 'QA (CAP. 2)',
    17,
    2,
    params.currentSprint >= 2 ? '#fbbf24' : '#64748b',
  );
  drawZoneLabel(
    ctx,
    params.currentSprint === 4 ? 'WAR ROOM · BLACK FRIDAY' : params.currentSprint === 3 ? 'LAB ENGENHARIA' : 'CHECKOUT',
    1,
    9,
    params.currentSprint === 4 ? '#a5b4fc' : '#94a3b8',
  );
  drawZoneLabel(ctx, 'COPA', 19, 10, '#94a3b8');

  // 3. Draw NPCs + player depth-sorted by Y
  const entities: Array<{ y: number; draw: () => void }> = [];

  for (const npc of OFFICE_NPCS) {
    entities.push({
      y: npc.y,
      draw: () =>
        drawCharacterSprite(
          ctx,
          npc.x,
          npc.y,
          NPC_PALETTES[npc.id],
          false,
          params.timeMs,
          npc.name,
          params.nearby?.kind === 'npc' && params.nearby.id === npc.id,
        ),
    });
  }

  const pColors = AVATAR_PALETTES[params.player.avatarId];
  entities.push({
    y: params.player.y,
    draw: () =>
      drawCharacterSprite(
        ctx,
        params.player.x,
        params.player.y,
        pColors,
        params.player.moving,
        params.timeMs,
        'Você',
        false,
      ),
  });

  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) {
    e.draw();
  }

  // 4. Objective marker floating over active NPC or Station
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

  // 5. Proximity [E] prompt bubble
  if (params.nearby) {
    const label = `[E] ${params.nearby.label}`;
    ctx.font = 'bold 11px sans-serif';
    const w = ctx.measureText(label).width + 16;
    const bx = Math.max(8, Math.min(width - w - 8, params.nearby.x * TILE_SIZE + 16 - w / 2));
    const by = Math.max(8, params.nearby.y * TILE_SIZE - 30);
    ctx.fillStyle = 'rgba(13, 17, 23, 0.92)';
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 20, 6);
    ctx.fill();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e6edf3';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + w / 2, by + 14);
  }

  // 6. Chapter day/dusk/night tint
  if (params.themeMode === 'dusk') {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.fillRect(0, 0, width, height);
  } else if (params.themeMode === 'night') {
    ctx.fillStyle = 'rgba(30, 27, 75, 0.24)';
    ctx.fillRect(0, 0, width, height);
  }

  // 7. P0 Emergency pulsing crimson edge tint (no punitive timer!)
  if (params.incidentActive) {
    const pulse = (Math.sin(params.timeMs / 260) + 1) / 2;
    ctx.fillStyle = `rgba(244, 63, 94, ${0.06 + pulse * 0.1})`;
    ctx.fillRect(0, 0, width, height);
  }
}

export interface PixelPortraitProps {
  speaker: PersonaId | 'narrator' | 'player';
  mood?: MoodId;
  avatarId?: AvatarId;
  size?: number;
}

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
        viewBox="0 0 16 16"
        style={{ imageRendering: 'pixelated' }}
        className="shrink-0 rounded-lg border border-[#374151] bg-[#0f172a]"
        aria-hidden="true"
      >
        <rect x="2" y="3" width="12" height="10" fill="#1e293b" />
        <rect x="3" y="4" width="10" height="8" fill="#090d12" />
        <rect x="4" y="6" width="2" height="1" fill="#34d399" />
        <rect x="5" y="7" width="2" height="1" fill="#34d399" />
        <rect x="4" y="8" width="2" height="1" fill="#34d399" />
        <rect x="8" y="9" width="3" height="1" fill="#38bdf8" />
      </svg>
    );
  }

  const palette =
    speaker === 'player'
      ? AVATAR_PALETTES[avatarId]
      : NPC_PALETTES[speaker];
  const bg =
    mood === 'alert'
      ? '#4c0519'
      : mood === 'happy'
        ? '#064e3b'
        : mood === 'thinking'
          ? '#1e1b4b'
          : '#161b22';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={{ imageRendering: 'pixelated' }}
      className="shrink-0 rounded-lg border border-[#374151]"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="16" height="16" fill={bg} />
      {/* Shoulders */}
      <rect x="2" y="12" width="12" height="4" fill={palette.shirt} />
      <rect x="5" y="12" width="6" height="2" fill="#e2e8f0" opacity="0.25" />
      {/* Head */}
      <rect x="4" y="4" width="8" height="8" fill={palette.skin} />
      {/* Hair */}
      <rect x="3" y="2" width="10" height="4" fill={palette.hair} />
      <rect x="3" y="5" width="2" height="4" fill={palette.hair} />
      <rect x="11" y="5" width="2" height="4" fill={palette.hair} />
      {/* Eyes */}
      <rect x="6" y="7" width="1" height="2" fill="#0f172a" />
      <rect x="9" y="7" width="1" height="2" fill="#0f172a" />
      {'glasses' in palette && palette.glasses && (
        <>
          <rect x="5" y="7" width="3" height="2" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
          <rect x="8" y="7" width="3" height="2" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </>
      )}
      {'headset' in palette && palette.headset && (
        <>
          <rect x="3" y="6" width="1" height="3" fill="#e2e8f0" />
          <rect x="4" y="9" width="2" height="1" fill="#e2e8f0" />
        </>
      )}
      {/* Mouth by mood */}
      {mood === 'happy' ? (
        <rect x="6" y="10" width="4" height="1" fill="#7c2d12" />
      ) : mood === 'alert' ? (
        <rect x="7" y="10" width="2" height="2" fill="#7f1d1d" />
      ) : (
        <rect x="7" y="10" width="2" height="1" fill="#7c2d12" />
      )}
    </svg>
  );
}
