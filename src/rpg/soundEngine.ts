import { mulberry32 } from './paperKit';

export type SfxKind =
  | 'blip'
  | 'accept'
  | 'alert'
  | 'error'
  | 'deploy'
  | 'promote'
  | 'step';

let sharedCtx: AudioContext | null = null;
let lastFlapAt = 0;
let stepToggle = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/** Synthesises a short, warm, dry paper noise flap / brush (inspired by xikhar/papercraft paper-sound.js). */
function playPaperFlap(
  ctx: AudioContext,
  opts: {
    duration: number;
    centerHz: number;
    q: number;
    gain: number;
    up?: boolean;
    seed?: number;
    delay?: number;
  },
): void {
  const sr = ctx.sampleRate;
  const n = Math.max(64, Math.ceil(opts.duration * sr));
  const buf = ctx.createBuffer(1, n, sr);
  const data = buf.getChannelData(0);
  const rng = mulberry32(opts.seed ?? Math.floor(Math.random() * 1e9));
  const up = opts.up ?? true;

  for (let i = 0; i < n; i += 1) {
    const u = i / n;
    const attack = up ? Math.min(1, u / 0.08) : Math.min(1, u / 0.2);
    const decay = Math.exp(-3.4 * u);
    const grain = 0.68 + 0.32 * Math.sin(u * Math.PI * (6 + rng() * 2));
    data[i] = (rng() * 2 - 1) * attack * decay * grain;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = up ? 320 : 240;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = opts.centerHz;
  bp.Q.value = opts.q;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = up ? 1680 : 1280;

  const gain = ctx.createGain();
  const t0 = ctx.currentTime + (opts.delay ?? 0);
  gain.gain.setValueAtTime(opts.gain, t0);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + opts.duration);

  src.connect(hp);
  hp.connect(bp);
  bp.connect(lp);
  lp.connect(gain);
  gain.connect(ctx.destination);
  src.start(t0);
}

/** Soft felt/wooden mallet chime (replaces harsh square/sawtooth waves). */
function playFeltNote(
  ctx: AudioContext,
  freq: number,
  duration: number,
  gainValue: number,
  delay = 0,
): void {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t0);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(freq * 2.4, t0);
  filter.frequency.exponentialRampToValueAtTime(freq * 1.1, t0 + duration);

  gain.gain.setValueAtTime(0.0005, t0);
  gain.gain.linearRampToValueAtTime(gainValue, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0006, t0 + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playSfx(kind: SfxKind, muted: boolean): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = performance.now();

    switch (kind) {
      case 'step': {
        stepToggle = 1 - stepToggle;
        playPaperFlap(ctx, {
          duration: 0.048,
          centerHz: stepToggle ? 610 : 540,
          q: 0.9,
          gain: 0.022,
          up: false,
          seed: 100 + stepToggle * 17,
        });
        break;
      }
      case 'blip': {
        if (now - lastFlapAt < 90) return;
        lastFlapAt = now;
        playPaperFlap(ctx, {
          duration: 0.085,
          centerHz: 980,
          q: 0.8,
          gain: 0.045,
          up: true,
        });
        break;
      }
      case 'accept': {
        playPaperFlap(ctx, {
          duration: 0.14,
          centerHz: 860,
          q: 0.75,
          gain: 0.065,
          up: true,
        });
        playFeltNote(ctx, 392.0, 0.16, 0.032, 0.04);
        playFeltNote(ctx, 523.25, 0.22, 0.03, 0.11);
        break;
      }
      case 'alert': {
        playPaperFlap(ctx, {
          duration: 0.18,
          centerHz: 520,
          q: 1.0,
          gain: 0.075,
          up: true,
          seed: 901,
        });
        playFeltNote(ctx, 329.63, 0.18, 0.04, 0);
        playFeltNote(ctx, 261.63, 0.26, 0.045, 0.16);
        break;
      }
      case 'error': {
        playPaperFlap(ctx, {
          duration: 0.14,
          centerHz: 460,
          q: 0.85,
          gain: 0.055,
          up: false,
          seed: 404,
        });
        playFeltNote(ctx, 220.0, 0.2, 0.032, 0.02);
        break;
      }
      case 'deploy': {
        playPaperFlap(ctx, {
          duration: 0.16,
          centerHz: 940,
          q: 0.7,
          gain: 0.06,
          up: true,
          seed: 202,
        });
        playFeltNote(ctx, 392.0, 0.22, 0.036, 0.02);
        playFeltNote(ctx, 493.88, 0.22, 0.034, 0.1);
        playFeltNote(ctx, 587.33, 0.34, 0.038, 0.19);
        break;
      }
      case 'promote': {
        playPaperFlap(ctx, {
          duration: 0.22,
          centerHz: 780,
          q: 0.65,
          gain: 0.07,
          up: true,
          seed: 777,
        });
        playFeltNote(ctx, 392.0, 0.24, 0.042, 0.02);
        playFeltNote(ctx, 493.88, 0.24, 0.042, 0.12);
        playFeltNote(ctx, 587.33, 0.24, 0.042, 0.22);
        playFeltNote(ctx, 783.99, 0.52, 0.048, 0.34);
        break;
      }
    }
  } catch {
    // Web Audio may be blocked in headless or restricted contexts.
  }
}
