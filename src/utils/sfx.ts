/**
 * Zero-latency Web Audio API Sound Effects (SFX) synthesizer.
 * Warm tactile Pop & Chime palette (Brilliant / Duolingo inspired).
 * Works 100% offline with zero external audio assets.
 */

interface SfxConfig {
  enabled: boolean;
  volume: number; // 0.0 to 1.0
}

let config: SfxConfig = {
  enabled: true,
  volume: 0.7,
};

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function configureSfx(next: Partial<SfxConfig>): void {
  if (typeof next.enabled === 'boolean') config.enabled = next.enabled;
  if (typeof next.volume === 'number') {
    config.volume = Math.max(0, Math.min(1, next.volume));
  }
}

function canPlay(force = false): boolean {
  if (!force && !config.enabled) return false;
  return config.volume > 0.01;
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    delay?: number;
    duration: number;
    gain: number;
  }
) {
  const now = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freqStart, now);
  if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + opts.duration);
  }

  const peak = Math.max(0.0001, opts.gain * config.volume);
  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.linearRampToValueAtTime(peak, now + Math.min(0.014, opts.duration * 0.25));
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + opts.duration + 0.015);
}

/**
 * Soft tactile click for primary navigation, buttons, prev/next question.
 */
export function playClick(): void {
  if (!canPlay()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: 540,
      freqEnd: 310,
      duration: 0.042,
      gain: 0.09,
    });
  } catch {
    // Ignore audio errors
  }
}

/**
 * Crisp high micro-tap for segmented toggles, True/False pills, flags.
 */
export function playSelect(): void {
  if (!canPlay()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    scheduleTone(ctx, {
      type: 'sine',
      freqStart: 680,
      freqEnd: 520,
      duration: 0.036,
      gain: 0.075,
    });
  } catch {
    // Ignore
  }
}

/**
 * Silky card flip / shuffle swoosh sound.
 */
export function playFlip(): void {
  if (!canPlay()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    scheduleTone(ctx, {
      type: 'sine',
      freqStart: 320,
      freqEnd: 580,
      duration: 0.075,
      gain: 0.07,
    });
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: 460,
      freqEnd: 720,
      delay: 0.035,
      duration: 0.065,
      gain: 0.05,
    });
  } catch {
    // Ignore
  }
}

/**
 * Rising or falling ping when toggling SFX or collapsible bar.
 */
export function playToggle(on: boolean, force = false): void {
  if (!canPlay(force)) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    scheduleTone(ctx, {
      type: 'sine',
      freqStart: on ? 480 : 540,
      freqEnd: on ? 720 : 360,
      duration: 0.08,
      gain: 0.085,
    });
  } catch {
    // Ignore
  }
}

/**
 * Warm ascending chime for a correct answer.
 * Gently rises in pitch across consecutive correct streak (up to +5 semitones).
 */
export function playCorrect(streak = 1, force = false): void {
  if (!canPlay(force)) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    const semitoneBoost = Math.min(5, Math.max(0, streak - 1));
    const factor = Math.pow(2, semitoneBoost / 12);
    const root = 523.25 * factor; // C5 base
    const fifth = 659.25 * factor; // E5
    const octave = 783.99 * factor; // G5

    scheduleTone(ctx, {
      type: 'sine',
      freqStart: root,
      duration: 0.13,
      gain: 0.13,
    });
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: fifth,
      delay: 0.065,
      duration: 0.16,
      gain: 0.11,
    });
    scheduleTone(ctx, {
      type: 'sine',
      freqStart: octave,
      delay: 0.13,
      duration: 0.24,
      gain: 0.11,
    });
  } catch {
    // Ignore
  }
}

/**
 * Short, warm low double-thud for an incorrect answer (clear, never harsh).
 */
export function playWrong(force = false): void {
  if (!canPlay(force)) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: 235,
      freqEnd: 175,
      duration: 0.1,
      gain: 0.14,
    });
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: 185,
      freqEnd: 132,
      delay: 0.085,
      duration: 0.16,
      gain: 0.13,
    });
  } catch {
    // Ignore
  }
}

/**
 * Celebratory 4-note major arpeggio for finishing an exam, 4/4 True/False, or >=80% Essay.
 */
export function playComplete(): void {
  if (!canPlay()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      scheduleTone(ctx, {
        type: idx === notes.length - 1 ? 'sine' : 'triangle',
        freqStart: freq,
        delay: idx * 0.075,
        duration: idx === notes.length - 1 ? 0.38 : 0.16,
        gain: 0.11,
      });
    });
  } catch {
    // Ignore
  }
}

/**
 * Gentle meditative chime for Pomodoro timer phase completion.
 */
export function playGentleChime(): void {
  if (!canPlay()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    scheduleTone(ctx, {
      type: 'sine',
      freqStart: 528,
      freqEnd: 660,
      duration: 0.65,
      gain: 0.11,
    });
  } catch {
    // Ignore
  }
}

export const sfx = {
  click: playClick,
  select: playSelect,
  flip: playFlip,
  toggle: playToggle,
  correct: playCorrect,
  wrong: playWrong,
  complete: playComplete,
  chime: playGentleChime,
};
