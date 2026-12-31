import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Hand,
  Tablet,
} from 'lucide-react';
import type { PersonaId } from '../../types/domain';
import type { AvatarId, StationId } from '../../types/rpg';
import {
  MAP_COLS,
  MAP_ROWS,
  OFFICE_NPCS,
  PLAYER_SPAWN,
  TILE_SIZE,
  findInteractableAtTile,
  findNearbyInteractable,
  findTilePath,
  getTargetInteractPoint,
  isWalkableTile,
  type NearbyInteractable,
  type TilePoint,
} from '../../rpg/officeMap';
import {
  createNpcSimulation,
  getLiveNpcPositions,
  stepNpcSimulation,
} from '../../rpg/npcSimulation';
import {
  drawOfficeScene,
  type ClickMarkState,
  type OfficeWorldSignals,
} from '../../rpg/pixelSprites';
import { playSfx } from '../../rpg/soundEngine';
import { useCoarsePointer } from '../../hooks/useCoarsePointer';

export interface FastTravelRequest {
  seq: number;
  targetId: PersonaId | StationId;
  kind: 'npc' | 'station';
}

export interface OfficeCanvasProps {
  currentSprint: 1 | 2 | 3 | 4;
  themeMode: 'day' | 'dusk' | 'night';
  incidentActive: boolean;
  avatarId: AvatarId;
  muted: boolean;
  disabled: boolean;
  objectiveTargetId: PersonaId | StationId | null;
  objectiveUrgent: boolean;
  worldSignals: OfficeWorldSignals;
  fastTravelRequest: FastTravelRequest | null;
  floatingToast: string | null;
  onInteract: (target: NearbyInteractable) => void;
  onOpenTablet: () => void;
}

const LOGICAL_WIDTH = MAP_COLS * TILE_SIZE;
const LOGICAL_HEIGHT = MAP_ROWS * TILE_SIZE;

function isTypingInFormField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  if (target.closest('.cm-editor')) return true;
  return false;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function OfficeCanvas({
  currentSprint,
  themeMode,
  incidentActive,
  avatarId,
  muted,
  disabled,
  objectiveTargetId,
  objectiveUrgent,
  worldSignals,
  fastTravelRequest,
  floatingToast,
  onInteract,
  onOpenTablet,
}: OfficeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posRef = useRef<{ x: number; y: number }>({ ...PLAYER_SPAWN });
  const facingRef = useRef<'down' | 'up' | 'left' | 'right'>('down');
  const pathRef = useRef<TilePoint[]>([]);
  const pendingInteractRef = useRef<NearbyInteractable | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const stepSoundCooldownRef = useRef(0);
  const clickMarkRef = useRef<ClickMarkState | null>(null);
  const npcSimRef = useRef(createNpcSimulation(2026));
  const nearbyTargetRef = useRef<NearbyInteractable | null>(null);
  const isCoarsePointer = useCoarsePointer();
  const [nearbyLabel, setNearbyLabel] = useState<string | null>(null);

  const propsRef = useRef({
    currentSprint,
    themeMode,
    incidentActive,
    avatarId,
    muted,
    disabled,
    objectiveTargetId,
    objectiveUrgent,
    worldSignals,
    onInteract,
    onOpenTablet,
  });
  propsRef.current = {
    currentSprint,
    themeMode,
    incidentActive,
    avatarId,
    muted,
    disabled,
    objectiveTargetId,
    objectiveUrgent,
    worldSignals,
    onInteract,
    onOpenTablet,
  };

  // Handle fast-travel button clicks ("Ir ⚡") using live NPC positions
  useEffect(() => {
    if (!fastTravelRequest) return;
    const liveNpcs = getLiveNpcPositions(npcSimRef.current);
    const spot = getTargetInteractPoint(
      fastTravelRequest.targetId,
      posRef.current,
      liveNpcs,
    );
    posRef.current = { x: spot.x, y: spot.y };
    pathRef.current = [];
    pendingInteractRef.current = null;
    const target =
      fastTravelRequest.kind === 'npc'
        ? {
            kind: 'npc' as const,
            id: fastTravelRequest.targetId as PersonaId,
            label: '',
            x: spot.x,
            y: spot.y,
          }
        : {
            kind: 'station' as const,
            id: fastTravelRequest.targetId as StationId,
            label: '',
            x: spot.x,
            y: spot.y,
          };
    propsRef.current.onInteract(target);
  }, [fastTravelRequest]);

  // Clear stuck movement keys whenever disabled toggles on
  useEffect(() => {
    if (disabled) {
      keysRef.current.clear();
      pathRef.current = [];
      pendingInteractRef.current = null;
    }
  }, [disabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (propsRef.current.disabled || isTypingInFormField(e.target)) return;

      const key = e.key.toLowerCase();
      if (key === 'tab') {
        e.preventDefault();
        propsRef.current.onOpenTablet();
        return;
      }

      if (
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)
      ) {
        e.preventDefault();
        keysRef.current.add(key);
        pathRef.current = [];
        pendingInteractRef.current = null;
        return;
      }

      if (key === 'e' || key === ' ' || key === 'enter') {
        e.preventDefault();
        const liveNpcs = getLiveNpcPositions(npcSimRef.current);
        const nearby = findNearbyInteractable(
          posRef.current.x,
          posRef.current.y,
          liveNpcs,
        );
        if (nearby) {
          propsRef.current.onInteract(nearby);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const p = propsRef.current;
      const reduced = prefersReducedMotion();
      const objectiveNpcId =
        p.objectiveTargetId &&
        OFFICE_NPCS.some((npc) => npc.id === p.objectiveTargetId)
          ? (p.objectiveTargetId as PersonaId)
          : null;
      const celebrationRemainingSec = Math.max(
        0,
        (p.worldSignals.deployCelebrationUntilMs - now) / 1000,
      );

      // Step autonomous NPC simulation deterministically
      stepNpcSimulation(npcSimRef.current, dt, {
        currentSprint: p.currentSprint,
        incidentActive: p.incidentActive,
        objectiveNpcId,
        playerPos: posRef.current,
        squadTrust: p.worldSignals.squadTrust,
        paused: p.disabled,
        deployCelebrationUntilSec:
          celebrationRemainingSec > 0
            ? npcSimRef.current.clockSec + celebrationRemainingSec
            : undefined,
      });

      const liveNpcs = getLiveNpcPositions(npcSimRef.current);
      let moving = false;

      if (!p.disabled) {
        let dx = 0;
        let dy = 0;
        if (keysRef.current.has('arrowup') || keysRef.current.has('w')) dy -= 1;
        if (keysRef.current.has('arrowdown') || keysRef.current.has('s')) dy += 1;
        if (keysRef.current.has('arrowleft') || keysRef.current.has('a')) dx -= 1;
        if (keysRef.current.has('arrowright') || keysRef.current.has('d')) dx += 1;

        const speed = 5.2;
        if (dx !== 0 || dy !== 0) {
          moving = true;
          const len = Math.hypot(dx, dy);
          const nx = posRef.current.x + (dx / len) * speed * dt;
          const ny = posRef.current.y + (dy / len) * speed * dt;
          if (Math.abs(dx) > Math.abs(dy)) {
            facingRef.current = dx > 0 ? 'right' : 'left';
          } else {
            facingRef.current = dy > 0 ? 'down' : 'up';
          }

          if (isWalkableTile(Math.round(nx), Math.round(posRef.current.y), true)) {
            posRef.current.x = nx;
          }
          if (isWalkableTile(Math.round(posRef.current.x), Math.round(ny), true)) {
            posRef.current.y = ny;
          }
        } else if (pathRef.current.length > 0) {
          moving = true;
          const target = pathRef.current[0];
          const tx = target.x - posRef.current.x;
          const ty = target.y - posRef.current.y;
          const dist = Math.hypot(tx, ty);
          if (Math.abs(tx) > Math.abs(ty)) {
            facingRef.current = tx >= 0 ? 'right' : 'left';
          } else if (Math.abs(ty) > 0.01) {
            facingRef.current = ty >= 0 ? 'down' : 'up';
          }

          if (dist < 0.09) {
            posRef.current.x = target.x;
            posRef.current.y = target.y;
            pathRef.current.shift();
            if (pathRef.current.length === 0) {
              if (clickMarkRef.current && clickMarkRef.current.fadeOutAt === null) {
                clickMarkRef.current.fadeOutAt = now;
              }
              if (pendingInteractRef.current) {
                const interactTarget = pendingInteractRef.current;
                pendingInteractRef.current = null;
                p.onInteract(interactTarget);
              }
            }
          } else {
            posRef.current.x += (tx / dist) * speed * dt;
            posRef.current.y += (ty / dist) * speed * dt;
          }
        }

        // Gentle soft separation so player never overlaps inside a live NPC
        for (const npcPos of Object.values(liveNpcs)) {
          const sx = posRef.current.x - npcPos.x;
          const sy = posRef.current.y - npcPos.y;
          const dist = Math.hypot(sx, sy);
          if (dist > 0.01 && dist < 0.72) {
            const push = (0.72 - dist) * 0.45;
            const px = posRef.current.x + (sx / dist) * push;
            const py = posRef.current.y + (sy / dist) * push;
            if (isWalkableTile(Math.round(px), Math.round(py), true)) {
              posRef.current.x = px;
              posRef.current.y = py;
            }
          }
        }

        if (moving && now > stepSoundCooldownRef.current) {
          stepSoundCooldownRef.current = now + 260;
          playSfx('step', p.muted);
        }
      }

      const nearby = p.disabled
        ? null
        : findNearbyInteractable(posRef.current.x, posRef.current.y, liveNpcs);
      nearbyTargetRef.current = nearby;
      setNearbyLabel((prev) => {
        const next = nearby?.label ?? null;
        return prev === next ? prev : next;
      });

      if (
        clickMarkRef.current &&
        clickMarkRef.current.fadeOutAt !== null &&
        now - clickMarkRef.current.fadeOutAt > 700
      ) {
        clickMarkRef.current = null;
      }

      drawOfficeScene(ctx!, {
        timeMs: now,
        currentSprint: p.currentSprint,
        themeMode: p.themeMode,
        incidentActive: p.incidentActive,
        player: {
          x: posRef.current.x,
          y: posRef.current.y,
          facing: facingRef.current,
          moving,
          avatarId: p.avatarId,
        },
        npcs: Object.values(npcSimRef.current.actors),
        worldSignals: p.worldSignals,
        reducedMotion: reduced,
        objectiveTargetId: p.objectiveTargetId,
        objectiveUrgent: p.objectiveUrgent,
        nearby,
        clickMark: clickMarkRef.current,
      });

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const tx = Math.floor(((e.clientX - rect.left) / rect.width) * MAP_COLS);
    const ty = Math.floor(((e.clientY - rect.top) / rect.height) * MAP_ROWS);
    const liveNpcs = getLiveNpcPositions(npcSimRef.current);

    const clickedInteractable = findInteractableAtTile(tx, ty, liveNpcs);
    if (clickedInteractable) {
      clickMarkRef.current = {
        x: Math.round(clickedInteractable.x),
        y: Math.round(clickedInteractable.y),
        startedAt: performance.now(),
        fadeOutAt: null,
      };
      const dist = Math.hypot(
        clickedInteractable.x - posRef.current.x,
        clickedInteractable.y - posRef.current.y,
      );
      if (dist <= 1.65) {
        clickMarkRef.current.fadeOutAt = performance.now();
        onInteract(clickedInteractable);
        return;
      }
      const goalSpot = getTargetInteractPoint(
        clickedInteractable.id,
        posRef.current,
        liveNpcs,
      );
      const path = findTilePath(posRef.current, goalSpot, true);
      if (path.length > 0) {
        pendingInteractRef.current = clickedInteractable;
        pathRef.current = path;
      } else {
        onInteract(clickedInteractable);
      }
      return;
    }

    pendingInteractRef.current = null;
    const path = findTilePath(posRef.current, { x: tx, y: ty }, true);
    pathRef.current = path;
    if (path.length > 0) {
      const dest = path[path.length - 1];
      clickMarkRef.current = {
        x: dest.x,
        y: dest.y,
        startedAt: performance.now(),
        fadeOutAt: null,
      };
    }
  };

  const pressVirtualKey = (key: string) => {
    if (disabled) return;
    keysRef.current.add(key);
    pathRef.current = [];
    pendingInteractRef.current = null;
  };

  const releaseVirtualKey = (key: string) => {
    keysRef.current.delete(key);
  };

  const triggerNearbyInteract = () => {
    if (disabled) return;
    const liveNpcs = getLiveNpcPositions(npcSimRef.current);
    const target =
      nearbyTargetRef.current ??
      findNearbyInteractable(posRef.current.x, posRef.current.y, liveNpcs);
    if (target) {
      onInteract(target);
    }
  };

  const dpadBtnClass =
    'cp-btn inline-flex h-[42px] w-[42px] cursor-pointer touch-none select-none items-center justify-center p-0 disabled:opacity-45';

  return (
    <div
      className="cp-safe-bottom relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2.5 overflow-hidden p-2 sm:p-4"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #4c2b44 0%, #302033 70%, #211524 100%)',
      }}
    >
      <div className="relative flex w-full max-w-[1060px] flex-col items-center justify-center">
        {/* Crisp Cozy Pixel display bezel */}
        <div
          className="relative w-full p-[4px] sm:p-[6px]"
          style={{
            backgroundColor: '#694555',
            border: '4px solid #38243a',
            boxShadow:
              'inset 0 2px 0 #9b6263, inset 0 -3px 0 #41273a, 6px 6px 0 #211524',
          }}
        >
          <canvas
            ref={canvasRef}
            width={LOGICAL_WIDTH}
            height={LOGICAL_HEIGHT}
            onClick={handleCanvasClick}
            style={{ imageRendering: 'pixelated' }}
            className="block h-auto max-h-[calc(100dvh-290px)] w-full cursor-pointer touch-manipulation border-2 border-[#38243a] bg-[#4c2b44] sm:max-h-[calc(100dvh-240px)] lg:max-h-[calc(100dvh-124px)]"
            aria-label="Mapa 2D do escritório da NovaPag"
          />

          {floatingToast && (
            <div className="cp-pop pointer-events-none absolute top-3 left-1/2 max-w-[92%] -translate-x-1/2 truncate border-2 border-[#38243a] bg-[#35614e] px-3 py-1 font-mono text-[11px] font-bold tracking-wide text-[#fff3cc] shadow-[3px_3px_0_#38243a] sm:top-4 sm:px-4 sm:py-1.5 sm:text-xs">
              {floatingToast}
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 hidden flex-wrap items-center gap-2 border-2 border-[#38243a] bg-[#f9ce9e]/95 px-3 py-1 font-mono text-[11px] font-bold text-[#38243a] shadow-[3px_3px_0_#38243a] md:flex">
            <span>WASD / Setas ou clique</span>
            <span className="text-[#8b4860]">•</span>
            <span>E / Clique: interagir</span>
            <span className="text-[#8b4860]">•</span>
            <span>Tab: Tablet</span>
            {nearbyLabel && (
              <>
                <span className="text-[#8b4860]">•</span>
                <span className="text-[#ae4f43]">{nearbyLabel}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Hybrid Touch Control Dock (shown on mobile, portrait tablets, and coarse-pointer devices) */}
      <div
        aria-label="Controles táteis do escritório"
        className={`w-full max-w-[560px] shrink-0 items-center justify-between gap-3 border-2 border-[#38243a] bg-[#f9ce9e]/95 px-3 py-2 shadow-[4px_4px_0_#211524] ${
          isCoarsePointer ? 'flex' : 'flex lg:hidden'
        }`}
      >
        <div className="grid grid-cols-3 gap-1">
          <div />
          <button
            type="button"
            disabled={disabled}
            aria-label="Mover para cima"
            onPointerDown={(e) => {
              e.preventDefault();
              pressVirtualKey('arrowup');
            }}
            onPointerUp={() => releaseVirtualKey('arrowup')}
            onPointerLeave={() => releaseVirtualKey('arrowup')}
            onPointerCancel={() => releaseVirtualKey('arrowup')}
            className={dpadBtnClass}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <div />
          <button
            type="button"
            disabled={disabled}
            aria-label="Mover para esquerda"
            onPointerDown={(e) => {
              e.preventDefault();
              pressVirtualKey('arrowleft');
            }}
            onPointerUp={() => releaseVirtualKey('arrowleft')}
            onPointerLeave={() => releaseVirtualKey('arrowleft')}
            onPointerCancel={() => releaseVirtualKey('arrowleft')}
            className={dpadBtnClass}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-label="Mover para baixo"
            onPointerDown={(e) => {
              e.preventDefault();
              pressVirtualKey('arrowdown');
            }}
            onPointerUp={() => releaseVirtualKey('arrowdown')}
            onPointerLeave={() => releaseVirtualKey('arrowdown')}
            onPointerCancel={() => releaseVirtualKey('arrowdown')}
            className={dpadBtnClass}
          >
            <ArrowDown className="h-5 w-5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-label="Mover para direita"
            onPointerDown={(e) => {
              e.preventDefault();
              pressVirtualKey('arrowright');
            }}
            onPointerUp={() => releaseVirtualKey('arrowright')}
            onPointerLeave={() => releaseVirtualKey('arrowright')}
            onPointerCancel={() => releaseVirtualKey('arrowright')}
            className={dpadBtnClass}
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <button
            type="button"
            disabled={disabled || !nearbyLabel}
            onClick={triggerNearbyInteract}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-bold ${
              nearbyLabel && !disabled ? 'cp-btn-primary' : 'cp-btn'
            }`}
          >
            <Hand className="h-4 w-4 shrink-0" />
            <span className="max-w-[140px] truncate">
              {nearbyLabel ? `Interagir: ${nearbyLabel}` : 'Interagir'}
            </span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onOpenTablet}
            className="cp-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 py-1 font-mono text-[11px] font-bold"
          >
            <Tablet className="h-3.5 w-3.5 text-[#6b3e5c]" />
            Abrir Tablet
          </button>
        </div>
      </div>
    </div>
  );
}
