export type SfxKind =
  | 'blip'
  | 'accept'
  | 'alert'
  | 'error'
  | 'deploy'
  | 'promote'
  | 'step';

let sharedCtx: AudioContext | null = null;
let lastBlipAt = 0;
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

/** Cozy Pixel warm plucked string (triangle + harmonic lowpass decay). */
function playPluck(
  ctx: AudioContext,
  freq: number,
  duration: number,
  gainValue: number,
  delay = 0,
  brightness = 2.8,
): void {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t0);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(freq * brightness, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.1), t0 + duration);
  filter.Q.value = 1.2;

  gain.gain.setValueAtTime(0.0004, t0);
  gain.gain.linearRampToValueAtTime(gainValue, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0005, t0 + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Short ceramic/wooden floor tap for footsteps and quiet UI ticks. */
function playCeramicTap(
  ctx: AudioContext,
  centerHz: number,
  gainValue: number,
  duration = 0.042,
): void {
  const sr = ctx.sampleRate;
  const n = Math.max(32, Math.ceil(duration * sr));
  const buf = ctx.createBuffer(1, n, sr);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i += 1) {
    const u = i / n;
    data[i] = (Math.random() * 2 - 1) * Math.exp(-9 * u);
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = centerHz;
  bp.Q.value = 2.2;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + duration);

  src.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);
  src.start();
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
        const jitter = 0.96 + Math.random() * 0.08;
        playCeramicTap(ctx, (stepToggle ? 540 : 480) * jitter, 0.022, 0.036);
        playPluck(ctx, (stepToggle ? 210 : 180) * jitter, 0.045, 0.016, 0, 1.8);
        break;
      }
      case 'blip': {
        if (now - lastBlipAt < 80) return;
        lastBlipAt = now;
        const jitter = 0.96 + Math.random() * 0.08;
        playCeramicTap(ctx, 980 * jitter, 0.016, 0.028);
        playPluck(ctx, 520 * jitter, 0.055, 0.022, 0, 2.2);
        break;
      }
      case 'accept': {
        // Warm plucked fifth: C5 -> G5
        playPluck(ctx, 523.25, 0.16, 0.036, 0, 3.0);
        playPluck(ctx, 783.99, 0.24, 0.038, 0.075, 2.8);
        break;
      }
      case 'alert': {
        // Urgent warm-berry descending chime: E4 -> B3
        playPluck(ctx, 329.63, 0.22, 0.048, 0, 3.4);
        playPluck(ctx, 246.94, 0.34, 0.052, 0.15, 2.6);
        break;
      }
      case 'error': {
        // Muted wooden thud + minor second tap: F3 -> E3
        playCeramicTap(ctx, 280, 0.045, 0.05);
        playPluck(ctx, 174.61, 0.14, 0.034, 0, 1.9);
        playPluck(ctx, 164.81, 0.22, 0.036, 0.09, 1.7);
        break;
      }
      case 'deploy': {
        // Cozy 3-note arpeggio pluck: C5 -> E5 -> G5
        playPluck(ctx, 523.25, 0.2, 0.036, 0, 3.0);
        playPluck(ctx, 659.25, 0.22, 0.038, 0.08, 3.0);
        playPluck(ctx, 783.99, 0.36, 0.042, 0.16, 3.2);
        break;
      }
      case 'promote': {
        // Celebratory 4-note hearth harp chord: C5 -> E5 -> G5 -> C6
        playPluck(ctx, 523.25, 0.26, 0.04, 0, 3.1);
        playPluck(ctx, 659.25, 0.28, 0.04, 0.095, 3.1);
        playPluck(ctx, 783.99, 0.3, 0.042, 0.19, 3.2);
        playPluck(ctx, 1046.5, 0.56, 0.048, 0.3, 3.4);
        break;
      }
    }
  } catch {
    // Web Audio may be blocked in headless or restricted contexts.
  }
}
