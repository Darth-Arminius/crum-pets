/**
 * Tiny WebAudio synth for cozy SFX — no audio files, everything generated.
 * The AudioContext is created lazily on the first sound (browsers require a
 * user gesture) and resumed if suspended. Mute state persists.
 */

type ToneOpts = { type?: OscillatorType; vol?: number; delay?: number; slide?: number };

class Sfx {
  private ctx: AudioContext | null = null;

  get muted(): boolean {
    try {
      return localStorage.getItem('crum-pets-muted') === '1';
    } catch {
      return false;
    }
  }

  setMuted(m: boolean): void {
    try {
      localStorage.setItem('crum-pets-muted', m ? '1' : '0');
    } catch {
      // ignore
    }
    if (m) this.stopMusic();
    else this.userGestured();
  }

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private tone(freq: number, dur: number, opts: ToneOpts = {}): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type ?? 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.slide), t0 + dur);
    }
    const vol = opts.vol ?? 0.05;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  click(): void {
    this.tone(660, 0.05, { vol: 0.035 });
  }

  eat(): void {
    this.tone(240, 0.08, { type: 'triangle' });
    this.tone(200, 0.08, { type: 'triangle', delay: 0.11 });
    this.tone(260, 0.1, { type: 'triangle', delay: 0.22 });
  }

  drink(): void {
    this.tone(330, 0.09, { type: 'sine', slide: 520 });
    this.tone(390, 0.09, { type: 'sine', slide: 620, delay: 0.12 });
  }

  wash(): void {
    this.tone(900, 0.28, { type: 'sine', vol: 0.045, slide: 300 });
    this.tone(1200, 0.2, { type: 'sine', vol: 0.03, delay: 0.1, slide: 500 });
  }

  play(): void {
    this.tone(440, 0.07);
    this.tone(550, 0.07, { delay: 0.08 });
    this.tone(660, 0.1, { delay: 0.16 });
  }

  love(): void {
    this.tone(520, 0.15, { type: 'sine', vol: 0.06 });
    this.tone(780, 0.22, { type: 'sine', vol: 0.05, delay: 0.13 });
  }

  sleep(): void {
    this.tone(400, 0.16, { type: 'sine', vol: 0.045, slide: 220 });
    this.tone(300, 0.22, { type: 'sine', vol: 0.035, delay: 0.18, slide: 150 });
  }

  sniff(): void {
    this.tone(500, 0.05, { vol: 0.04 });
    this.tone(700, 0.05, { delay: 0.07, vol: 0.04 });
    this.tone(900, 0.06, { delay: 0.14, vol: 0.04 });
  }

  /** A proper little woof — mid-size dog energy. */
  bark(): void {
    this.tone(620, 0.07, { type: 'sawtooth', vol: 0.055, slide: 290 });
    this.tone(320, 0.09, { type: 'square', vol: 0.035, delay: 0.02, slide: 170 });
  }

  /** Excited squeaky yips — small dog, big feelings. */
  yip(): void {
    this.tone(880, 0.06, { type: 'sawtooth', vol: 0.045, slide: 500 });
    this.tone(990, 0.06, { type: 'sawtooth', vol: 0.04, delay: 0.09, slide: 560 });
  }

  /** Happy pants after running about. */
  pant(n = 4): void {
    for (let i = 0; i < n; i++) {
      this.tone(i % 2 === 0 ? 250 : 310, 0.05, { type: 'sine', vol: 0.022, delay: i * 0.1 });
    }
  }

  /** A happy lick — quick wet up-slide. */
  lick(): void {
    this.tone(300, 0.06, { type: 'sine', vol: 0.04, slide: 820 });
    this.tone(520, 0.05, { type: 'sine', vol: 0.03, delay: 0.09, slide: 900 });
  }

  adopt(): void {
    this.tone(523, 0.12);
    this.tone(659, 0.12, { delay: 0.12 });
    this.tone(784, 0.12, { delay: 0.24 });
    this.tone(1046, 0.3, { delay: 0.36 });
  }

  /* ------------------------- lo-fi music loop ------------------------- */

  private musicTimer: number | null = null;
  private musicStep = 0;

  /** Quiet procedural lo-fi: warm chord pad + sparse melody plucks. */
  private static readonly CHORDS: number[][] = [
    [261.6, 329.6, 392.0, 493.9], // Cmaj7
    [220.0, 261.6, 329.6, 392.0], // Amin7
    [174.6, 220.0, 261.6, 329.6], // Fmaj7
    [196.0, 246.9, 293.7, 392.0], // Gadd
  ];
  private static readonly MELODY = [523.3, 587.3, 659.3, 784.0, 880.0];

  startMusic(): void {
    if (this.musicTimer !== null || this.muted) return;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx || ctx.state !== 'running') return;
      const chord = Sfx.CHORDS[this.musicStep % Sfx.CHORDS.length];
      this.musicStep++;
      // the pad: four soft triangles fading in and out together
      for (const f of chord) {
        this.tone(f, 3.1, { type: 'triangle', vol: 0.011 });
      }
      // an occasional melody pluck, loosely on top
      if (Math.random() < 0.75) {
        const f = Sfx.MELODY[Math.floor(Math.random() * Sfx.MELODY.length)];
        this.tone(f, 0.55, { type: 'sine', vol: 0.018, delay: 0.3 + Math.random() * 2.2 });
      }
    }, 3200);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  /** Call from a user gesture so the music loop may begin. */
  userGestured(): void {
    if (this.muted) return;
    this.ensure();
    this.startMusic();
  }
}

export const sfx = new Sfx();