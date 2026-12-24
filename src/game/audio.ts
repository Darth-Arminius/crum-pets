/**
 * Tiny WebAudio synth for cozy SFX — no audio files, everything generated.
 * The AudioContext is created lazily on the first sound (browsers require a
 * user gesture) and resumed if suspended. Mute state persists.
 */

type ToneOpts = { type?: OscillatorType; vol?: number; delay?: number; slide?: number };
/** One composed melody note: [delay in seconds, frequency, duration]. */
type Note = [number, number, number];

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
    this.tone(620, 0.09, { type: 'sawtooth', vol: 0.1, slide: 290 });
    this.tone(320, 0.11, { type: 'square', vol: 0.06, delay: 0.02, slide: 170 });
  }

  /** Excited squeaky yips — small dog, big feelings. */
  yip(): void {
    this.tone(880, 0.06, { type: 'sawtooth', vol: 0.065, slide: 500 });
    this.tone(990, 0.06, { type: 'sawtooth', vol: 0.06, delay: 0.09, slide: 560 });
  }

  /** Happy pants after running about. */
  pant(n = 4): void {
    for (let i = 0; i < n; i++) {
      this.tone(i % 2 === 0 ? 250 : 310, 0.05, { type: 'sine', vol: 0.045, delay: i * 0.1 });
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
  private musicMode: 'home' | 'park' = 'home';

  /**
   * Two procedural lo-fi tracks: home is slow and cosy, the park is a
   * quicker, bouncier outdoor skip. Every melody note is composed (fixed
   * motif per bar) — no random plucks, so the song never sprays off-key
   * boops and dings over the pad.
   */
  private static readonly TRACKS = {
    home: {
      stepMs: 3200,
      padDur: 3.1,
      padVol: 0.011,
      melVol: 0.016,
      chords: [
        [261.6, 329.6, 392.0, 493.9], // Cmaj7
        [220.0, 261.6, 329.6, 392.0], // Amin7
        [174.6, 220.0, 261.6, 329.6], // Fmaj7
        [196.0, 246.9, 293.7, 392.0], // Gadd
      ],
      // a gentle two-note motif per bar: [delay, freq, dur]
      motif: (step: number): Note[] =>
        ([
          [
            [0.3, 523.3, 0.55],
            [1.6, 659.3, 0.6],
          ],
          [
            [0.3, 587.3, 0.55],
            [1.9, 523.3, 0.6],
          ],
          [
            [0.3, 659.3, 0.55],
            [1.5, 784.0, 0.6],
          ],
          [
            [0.3, 587.3, 0.5],
            [1.7, 493.9, 0.6],
          ],
        ] as Note[][])[step % 4],
    },
    park: {
      stepMs: 2300,
      padDur: 2.2,
      padVol: 0.009,
      melVol: 0.02,
      chords: [
        [261.6, 329.6, 392.0], // C
        [246.9, 293.7, 392.0], // G
        [220.0, 261.6, 329.6], // Am
        [174.6, 220.0, 261.6], // F
      ],
      // bouncy staccato line over a bass pluck: skipping through the grass
      motif: (step: number): Note[] =>
        ([
          [
            [0.15, 659.3, 0.16],
            [0.5, 784.0, 0.16],
            [0.85, 880.0, 0.2],
            [1.5, 784.0, 0.16],
          ],
          [
            [0.15, 587.3, 0.16],
            [0.5, 659.3, 0.16],
            [0.85, 784.0, 0.2],
            [1.5, 659.3, 0.16],
          ],
          [
            [0.15, 523.3, 0.16],
            [0.5, 587.3, 0.16],
            [0.85, 659.3, 0.2],
            [1.5, 880.0, 0.16],
          ],
          [
            [0.15, 493.9, 0.16],
            [0.5, 587.3, 0.16],
            [0.85, 698.5, 0.2],
            [1.5, 587.3, 0.16],
          ],
        ] as Note[][])[step % 4],
    },
  };

  /** Begin (or switch to) a track. Same mode twice is a no-op. */
  startMusic(mode: 'home' | 'park' = this.musicMode): void {
    if (this.muted) return;
    if (this.musicTimer !== null && this.musicMode === mode) return;
    this.stopMusic();
    this.musicMode = mode;
    const track = Sfx.TRACKS[mode];
    this.musicTimer = window.setInterval(() => this.musicTick(), track.stepMs);
  }

  private musicTick(): void {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running') return;
    const track = Sfx.TRACKS[this.musicMode];
    const chord = track.chords[this.musicStep % track.chords.length];
    const step = this.musicStep;
    this.musicStep++;
    // the pad: soft triangles fading in and out together
    for (const f of chord) {
      this.tone(f, track.padDur, { type: 'triangle', vol: track.padVol });
    }
    // the park skip gets a soft bass pluck under each bar
    if (this.musicMode === 'park') {
      this.tone(chord[0] / 2, 0.3, { type: 'sine', vol: 0.02 });
    }
    for (const [d, f, dur] of track.motif(step)) {
      this.tone(f, dur, { type: 'sine', vol: track.melVol, delay: d });
    }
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