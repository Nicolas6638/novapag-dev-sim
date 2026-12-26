import { useEffect, useRef, useState } from 'react';
import type { PersonaId } from '../../types/domain';
import type { AvatarId, StationId } from '../../types/rpg';
import {
  MAP_COLS,
  MAP_ROWS,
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
import { drawOfficeScene, type ClickMarkState } from '../../rpg/pixelSprites';
import { playSfx } from '../../rpg/soundEngine';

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
  const riseStartRef = useRef<number | null>(null);
  const clickMarkRef = useRef<ClickMarkState | null>(null);
  const clickSeqRef = useRef(1);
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
    onInteract,
    onOpenTablet,
  };

  // Re-trigger gentle pop-up hinge rise when changing chapter/sprint
  useEffect(() => {
    if (prefersReducedMotion()) {
      riseStartRef.current = -10000;
      return;
    }
    riseStartRef.current = performance.now();
  }, [currentSprint]);

  // Handle fast-travel button clicks ("Ir ⚡")
  useEffect(() => {
    if (!fastTravelRequest) return;
    const spot = getTargetInteractPoint(fastTravelRequest.targetId, posRef.current);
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

      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        pathRef.current = [];
        pendingInteractRef.current = null;
        return;
      }

      if (key === 'e' || key === ' ' || key === 'enter') {
        e.preventDefault();
        const nearby = findNearbyInteractable(posRef.current.x, posRef.current.y);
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
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const p = propsRef.current;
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
          if (dx > 0) facingRef.current = 'right';
          else if (dx < 0) facingRef.current = 'left';
          else if (dy > 0) facingRef.current = 'down';
          else facingRef.current = 'up';

          if (isWalkableTile(Math.round(nx), Math.round(posRef.current.y))) {
            posRef.current.x = nx;
          }
          if (isWalkableTile(Math.round(posRef.current.x), Math.round(ny))) {
            posRef.current.y = ny;
          }
        } else if (pathRef.current.length > 0) {
          moving = true;
          const target = pathRef.current[0];
          const tx = target.x - posRef.current.x;
          const ty = target.y - posRef.current.y;
          const dist = Math.hypot(tx, ty);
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

        if (moving && now > stepSoundCooldownRef.current) {
          stepSoundCooldownRef.current = now + 260;
          playSfx('step', p.muted);
        }
      }

      const nearby = p.disabled
        ? null
        : findNearbyInteractable(posRef.current.x, posRef.current.y);
      setNearbyLabel((prev) => {
        const next = nearby?.label ?? null;
        return prev === next ? prev : next;
      });

      const riseElapsedSec =
        riseStartRef.current === null
          ? 0
          : riseStartRef.current < 0
            ? 10
            : (now - riseStartRef.current) / 1000;

      if (
        clickMarkRef.current &&
        clickMarkRef.current.fadeOutAt !== null &&
        now - clickMarkRef.current.fadeOutAt > 950
      ) {
        clickMarkRef.current = null;
      }

      drawOfficeScene(ctx!, {
        timeMs: now,
        riseElapsedSec,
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

    const clickedInteractable = findInteractableAtTile(tx, ty);
    if (clickedInteractable) {
      clickMarkRef.current = {
        x: clickedInteractable.x,
        y: clickedInteractable.y,
        startedAt: performance.now(),
        fadeOutAt: null,
        seed: clickSeqRef.current++,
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
      const path = findTilePath(posRef.current, {
        x: clickedInteractable.x,
        y: clickedInteractable.y,
      });
      if (path.length > 0) {
        pendingInteractRef.current = clickedInteractable;
        pathRef.current = path;
      } else {
        onInteract(clickedInteractable);
      }
      return;
    }

    pendingInteractRef.current = null;
    const path = findTilePath(posRef.current, { x: tx, y: ty });
    pathRef.current = path;
    if (path.length > 0) {
      const dest = path[path.length - 1];
      clickMarkRef.current = {
        x: dest.x,
        y: dest.y,
        startedAt: performance.now(),
        fadeOutAt: null,
        seed: clickSeqRef.current++,
      };
    }
  };

  return (
    <div
      className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-4"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #3a2a21 0%, #241914 68%, #18100c 100%)',
      }}
    >
      <div className="relative flex w-full max-w-[1060px] flex-col items-center justify-center">
        {/* Physical mounted pop-up board thickness & warm shadow */}
        <div
          className="relative w-full rounded-[8px] p-[6px]"
          style={{
            backgroundColor: '#c8ab82',
            backgroundImage: 'var(--paper-fibre)',
            boxShadow:
              'inset 1px 1px 0 rgb(251 246 234 / 0.55), 0 0 0 2px #3e2618, 0 5px 0 #8a6c49, 0 18px 34px rgb(12 7 4 / 0.62)',
          }}
        >
          <canvas
            ref={canvasRef}
            width={LOGICAL_WIDTH}
            height={LOGICAL_HEIGHT}
            onClick={handleCanvasClick}
            className="block h-auto max-h-[calc(100vh-124px)] w-full cursor-pointer rounded-[4px] border border-[#3e2618]/65 bg-[#e2d5be]"
            aria-label="Mapa 2D do escritório da NovaPag"
          />

          {floatingToast && (
            <div className="paper-pop-enter pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-[5px] border-2 border-[#3e2618] bg-[#557252] px-4 py-1.5 font-paper text-xs font-bold tracking-wide text-[#fbf6ea] shadow-[2px_3px_0_rgba(62,38,24,0.65)]">
              {floatingToast}
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2 rounded-[4px] border border-[#3e2618]/75 bg-[#f4ead6]/95 px-3 py-1 font-paper text-[11px] text-[#3e2618] shadow-[1px_2px_0_rgba(62,38,24,0.35)]">
            <span>WASD / Setas ou clique no chão</span>
            <span className="text-[#8b6d54]">•</span>
            <span>E / Clique para interagir</span>
            <span className="text-[#8b6d54]">•</span>
            <span>Tab: Tablet</span>
            {nearbyLabel && (
              <>
                <span className="text-[#8b6d54]">•</span>
                <span className="font-bold text-[#9e4b32]">{nearbyLabel}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
