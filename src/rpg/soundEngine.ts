export type SfxKind =
  | 'blip'
  | 'accept'
  | 'alert'
  | 'error'
  | 'deploy'
  | 'promote'
  | 'step';

let sharedCtx: AudioContext | null = null;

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

function playTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  delay = 0,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration);
}

export function playSfx(kind: SfxKind, muted: boolean): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (kind) {
      case 'step':
        playTone(ctx, 160, 0.04, 'triangle', 0.025);
        break;
      case 'blip':
        playTone(ctx, 520, 0.045, 'square', 0.02);
        break;
      case 'accept':
        playTone(ctx, 440, 0.09, 'square', 0.04, 0);
        playTone(ctx, 660, 0.14, 'square', 0.04, 0.08);
        break;
      case 'alert':
        playTone(ctx, 620, 0.12, 'sawtooth', 0.045, 0);
        playTone(ctx, 440, 0.15, 'sawtooth', 0.045, 0.14);
        break;
      case 'error':
        playTone(ctx, 220, 0.12, 'sawtooth', 0.04, 0);
        playTone(ctx, 165, 0.18, 'sawtooth', 0.04, 0.1);
        break;
      case 'deploy':
        playTone(ctx, 523.25, 0.09, 'square', 0.04, 0);
        playTone(ctx, 659.25, 0.09, 'square', 0.04, 0.08);
        playTone(ctx, 783.99, 0.18, 'square', 0.045, 0.16);
        break;
      case 'promote':
        playTone(ctx, 523.25, 0.1, 'triangle', 0.06, 0);
        playTone(ctx, 659.25, 0.1, 'triangle', 0.06, 0.09);
        playTone(ctx, 783.99, 0.1, 'triangle', 0.06, 0.18);
        playTone(ctx, 1046.5, 0.3, 'triangle', 0.07, 0.27);
        break;
    }
  } catch {
    // Web Audio may be blocked in headless or restricted contexts.
  }
}
