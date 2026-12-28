let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

export type SoundKind =
  | 'complete'
  | 'water'
  | 'add'
  | 'soft'
  | 'clay'
  | 'pop'
  | 'coin'
  | 'splash'
  | 'seed'
  | 'moodLow'
  | 'moodOkay'
  | 'moodGreat';

export function playChime(kind: SoundKind, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const playTone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType = 'sine',
      vol = 0.07,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const t0 = now + delay;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur * 0.72);
      }
      gain.gain.setValueAtTime(0.0008, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    };

    switch (kind) {
      case 'complete':
        playTone(523.25, 523.25, 0.14, 'sine', 0.075, 0);
        playTone(659.25, 659.25, 0.15, 'sine', 0.07, 0.06);
        playTone(783.99, 783.99, 0.28, 'sine', 0.08, 0.12);
        break;
      case 'water':
      case 'splash':
        playTone(260, 520, 0.12, 'sine', 0.07, 0);
        playTone(420, 790, 0.14, 'sine', 0.055, 0.06);
        break;
      case 'coin':
        playTone(1318.5, 1318.5, 0.11, 'sine', 0.055, 0);
        playTone(1760, 1760, 0.22, 'triangle', 0.05, 0.055);
        break;
      case 'seed':
        playTone(392, 523.25, 0.12, 'sine', 0.06, 0);
        playTone(523.25, 659.25, 0.18, 'triangle', 0.055, 0.08);
        break;
      case 'clay':
      case 'pop':
        // Soft hollow claymorphic bubble-pop
        playTone(220, 480, 0.09, 'sine', 0.08, 0);
        playTone(320, 180, 0.08, 'triangle', 0.04, 0.03);
        break;
      case 'moodLow':
        playTone(330, 262, 0.24, 'sine', 0.06, 0);
        break;
      case 'moodOkay':
        playTone(392, 415, 0.18, 'sine', 0.06, 0);
        break;
      case 'moodGreat':
        playTone(523.25, 659.25, 0.15, 'sine', 0.07, 0);
        playTone(659.25, 880, 0.22, 'sine', 0.075, 0.07);
        break;
      case 'add':
        playTone(440, 587.33, 0.16, 'triangle', 0.055, 0);
        break;
      default:
        playTone(392, 430, 0.14, 'sine', 0.038, 0);
        break;
    }
  } catch {
    // Audio playback is strictly optional
  }
}
