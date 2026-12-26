// Handcrafted pop-up papercraft utilities for Canvas 2D (inspired by xikhar/papercraft)

export const PAPER_COLORS = {
  ink: '#3e2618',
  inkSoft: '#664935',
  core: '#fbf6ea',
  page: '#efe0c2',
  card: '#f4ead6',
  kraft: '#c2a47a',
  kraftDark: '#9e7f56',
  edge: '#d3bd98',
  shadowDay: '#6b4528',
  shadowDusk: '#4e3b68',
  shadowNight: '#18224d',
  accent: '#a94e34',
  sage: '#638260',
  ochre: '#cf983e',
  slate: '#485b78',
  plum: '#665178',
  teal: '#457c7a',
  rose: '#b8424d',
  light: '#ffc45a',
} as const;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(...parts: Array<string | number>): number {
  let h = 0x811c9dc5;
  for (const p of parts) {
    const s = String(p);
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
  }
  return h >>> 0;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const k = clamp(t, 0, 1);
  const [ar, ag, ab] = parseHex(hexA);
  const [br, bg, bb] = parseHex(hexB);
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const b = Math.round(ab + (bb - ab) * k);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/** Darken toward warm umber instead of neutral grey (palettes.md rule 2). */
export function shadePaper(hex: string, amount = 0.24, umber = '#2b1a0e'): string {
  return mixHex(hex, umber, amount);
}

/** Lighten toward warm paper cream instead of pure white. */
export function tintPaper(hex: string, amount = 0.22): string {
  return mixHex(hex, PAPER_COLORS.core, amount);
}

/**
 * Paper hinge spring curve with ~12% overshoot and settling quiver (0 -> 1 over duration).
 * Matches the feel of xikhar/papercraft FlapSpring without per-object allocations.
 */
export function sampleFlapRise(elapsedSec: number, durationSec = 0.92): number {
  if (elapsedSec <= 0) return 0;
  if (elapsedSec >= durationSec) return 1;
  const t = elapsedSec / durationSec;
  const damped = Math.exp(-5.4 * t) * Math.cos(Math.PI * 2.55 * t);
  const settle = 1 - damped * (1 - Math.pow(t, 2));
  return clamp(settle, 0, 1.15);
}

export function getShadowTint(themeMode: 'day' | 'dusk' | 'night'): string {
  if (themeMode === 'night') return PAPER_COLORS.shadowNight;
  if (themeMode === 'dusk') return PAPER_COLORS.shadowDusk;
  return PAPER_COLORS.shadowDay;
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

/** Draws a subtle soft radial contact pool directly beneath a standing cardstock piece. */
export function drawContactPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shadowHex: string,
  alpha = 0.42,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  grad.addColorStop(0, hexToRgba(shadowHex, alpha));
  grad.addColorStop(0.58, hexToRgba(shadowHex, alpha * 0.45));
  grad.addColorStop(1, hexToRgba(shadowHex, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draws an angled drop shadow projected along the upper-left key light toward lower-right. */
export function drawPaperCastShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shadowHex: string,
  alpha = 0.28,
  skewX = 0.36,
  skewY = 0.28,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.fillStyle = hexToRgba(shadowHex, alpha);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w + h * skewX, y + h - h * skewY + 2);
  ctx.lineTo(x + h * skewX, y + h - h * skewY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Draws a rounded-rect cardstock panel with cut edge (dark outline + lit upper-left cream rim only). */
export function drawPaperRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  radius = 3,
  lineWidth = 1.4,
  litEdge = true,
  skipBottomEdge = false,
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();

  if (litEdge) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = hexToRgba(tintPaper(fill, 0.55), 0.72);
    ctx.lineWidth = Math.max(1.2, lineWidth);
    ctx.beginPath();
    ctx.moveTo(x + 1, y + h - 1);
    ctx.lineTo(x + 1, y + r);
    ctx.quadraticCurveTo(x + 1, y + 1, x + r, y + 1);
    ctx.lineTo(x + w - 2, y + 1);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = PAPER_COLORS.ink;
  ctx.lineWidth = lineWidth;
  if (skipBottomEdge) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draws a hand-inked dashed click ring with tiny center cross (paper-ui.md section 2). */
export function drawInkedClickRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number,
  seed: number,
): void {
  if (alpha <= 0.02) return;
  const rng = mulberry32(seed);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rng() - 0.5) * 0.6);
  ctx.strokeStyle = hexToRgba(PAPER_COLORS.ink, alpha * 0.62);
  ctx.lineCap = 'round';

  const dashes = 9;
  const step = (Math.PI * 2) / dashes;
  for (let i = 0; i < dashes; i += 1) {
    const start = i * step + (rng() - 0.5) * 0.08;
    const span = step * (0.52 + rng() * 0.14);
    const rr = radius * (0.95 + rng() * 0.09);
    ctx.lineWidth = Math.max(1.1, radius * 0.1 * (0.8 + rng() * 0.4));
    ctx.beginPath();
    ctx.arc(0, 0, rr, start, start + span);
    ctx.stroke();
  }

  const cs = radius * 0.28;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-cs, -cs * 0.2);
  ctx.lineTo(cs, cs * 0.15);
  ctx.moveTo(cs * 0.15, -cs);
  ctx.lineTo(-cs * 0.1, cs);
  ctx.stroke();
  ctx.restore();
}

/** Builds a tileable procedural paper fibre canvas once and caches it. */
export function createPaperFibrePattern(size = 180, seed = 42): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const rng = mulberry32(seed);
  // Subtle blotches
  for (let i = 0; i < 24; i += 1) {
    const bx = rng() * size;
    const by = rng() * size;
    const br = 12 + rng() * 26;
    const light = rng() > 0.48;
    const g = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    g.addColorStop(0, light ? 'rgba(251, 246, 234, 0.12)' : 'rgba(138, 102, 68, 0.075)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Short organic paper fibres
  const fibres = Math.floor((size * size) / 210);
  for (let i = 0; i < fibres; i += 1) {
    const fx = rng() * size;
    const fy = rng() * size;
    const ang = rng() * Math.PI * 2;
    const len = 4 + rng() * 11;
    const ex = fx + Math.cos(ang) * len;
    const ey = fy + Math.sin(ang) * len;
    const mx = (fx + ex) / 2 + (rng() - 0.5) * len * 0.4;
    const my = (fy + ey) / 2 + (rng() - 0.5) * len * 0.4;
    const light = rng() > 0.45;
    ctx.strokeStyle = light
      ? `rgba(253, 249, 240, ${0.14 + rng() * 0.18})`
      : `rgba(118, 84, 52, ${0.07 + rng() * 0.11})`;
    ctx.lineWidth = 0.65 + rng() * 0.55;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }

  // Tiny warm pulp specks
  for (let i = 0; i < 65; i += 1) {
    ctx.fillStyle = `rgba(90, 58, 36, ${0.06 + rng() * 0.1})`;
    ctx.fillRect(rng() * size, rng() * size, 1.1, 1.1);
  }
  return c;
}

/** Draws a gentle warm paper vignette around the diorama edges. */
export function drawPaperVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  themeMode: 'day' | 'dusk' | 'night',
): void {
  const cx = width / 2;
  const cy = height * 0.52;
  const outer = Math.hypot(width, height) * 0.58;
  const grad = ctx.createRadialGradient(cx, cy, outer * 0.48, cx, cy, outer);
  if (themeMode === 'night') {
    grad.addColorStop(0, 'rgba(18, 24, 56, 0)');
    grad.addColorStop(1, 'rgba(12, 16, 40, 0.48)');
  } else if (themeMode === 'dusk') {
    grad.addColorStop(0, 'rgba(72, 46, 86, 0)');
    grad.addColorStop(1, 'rgba(54, 32, 62, 0.24)');
  } else {
    grad.addColorStop(0, 'rgba(62, 38, 24, 0)');
    grad.addColorStop(1, 'rgba(62, 38, 24, 0.16)');
  }
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

/** Subtle macro tilt-shift focus softening bands at top & bottom borders (paper diorama scale cue). */
export function drawTiltShiftBands(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tintHex: string,
): void {
  const topH = Math.round(height * 0.14);
  const botH = Math.round(height * 0.14);
  ctx.save();
  const gTop = ctx.createLinearGradient(0, 0, 0, topH);
  gTop.addColorStop(0, hexToRgba(tintHex, 0.2));
  gTop.addColorStop(1, hexToRgba(tintHex, 0));
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, width, topH);

  const gBot = ctx.createLinearGradient(0, height, 0, height - botH);
  gBot.addColorStop(0, hexToRgba(tintHex, 0.22));
  gBot.addColorStop(1, hexToRgba(tintHex, 0));
  ctx.fillStyle = gBot;
  ctx.fillRect(0, height - botH, width, botH);
  ctx.restore();
}
