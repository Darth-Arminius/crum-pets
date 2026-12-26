/**
 * Audio engine. Music and dog sounds are real CC0 / public-domain recordings
 * decoded into WebAudio buffers; tiny synth blips remain for UI feedback.
 *
 * Everything — music, SFX and blips — flows through ONE master gain node,
 * and muting simply zeroes that gain. There is no code path that can make a
 * sound while muted, and unmuting restores whatever was already playing.
 *
 * Assets (all CC0 1.0 / public domain, no attribution required):
 *  - home.m4a — WSOS "Rainy Day Quartet", 70 BPM mellow jazz (wsos.app/music)
 *  - park.m4a — WSOS "Bossa Lamp Light", 84 BPM sunny bossa, same producer,
 *    so the two tracks feel like a pair: home is slow and cosy, park is
 *    quicker and upbeat.
 *  - bark/pant/pantfast .mp3 — real dog recordings from the Internet Archive
 *    "Red Library: Animals Dogs" collection (USC/Sunset film-library tapes).
 *    The tapes are quiet and long, and some takes carry the handler's voice
 *    before/after the dog noise, so every clip is a spectrogram-verified
 *    dog-only segment, filtered and gain-boosted to sit over the music.
 *
 * Downloads start at page load (fetch needs no gesture); decoding waits for
 * the first user gesture, per browser autoplay rules.
 */

import homeMusicUrl from '../assets/audio/home.m4a';
import parkMusicUrl from '../assets/audio/park.m4a';
import barkUrl from '../assets/audio/bark.mp3';
import pantUrl from '../assets/audio/pant.mp3';
import pantfastUrl from '../assets/audio/pantfast.mp3';

type ToneOpts = { type?: OscillatorType; vol?: number; delay?: number; slide?: number };
type MusicMode = 'home' | 'park';

/** Trimmed segment of a tape recording: start (s), length (s), gain boost. */
type ClipSpec = { from: number; dur: number; vol: number; rate?: number };

/**
 * AAC encoders pad their streams with a few ms of silence at each end; on a
 * looping music buffer that padding reads as a hitch at the seam. Trim it
 * back so the wrap point is clean audio into clean audio.
 */
function trimEdges(buf: AudioBuffer, ctx: BaseAudioContext): AudioBuffer {
  const thr = 0.0005;
  const chans: Float32Array[] = [];
  for (let c = 0; c < buf.numberOfChannels; c++) chans.push(buf.getChannelData(c));
  const loud = (i: number): boolean => chans.some((ch) => Math.abs(ch[i]) > thr);
  let start = 0;
  let end = buf.length - 1;
  for (let i = 0; i < buf.length; i += 8) {
    if (loud(i)) {
      start = Math.max(0, i - 64);
      break;
    }
  }
  for (let i = buf.length - 1; i >= 0; i -= 8) {
    if (loud(i)) {
      end = Math.min(buf.length - 1, i + 64);
      break;
    }
  }
  const len = end - start + 1;
  if (len >= buf.length * 0.9) return buf;
  const out = ctx.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    out.getChannelData(c).set(chans[c].subarray(start, start + len));
  }
  return out;
}

class Sfx {
  /** bark.mp3 bursts repeat every ~5s; 25.9s is the loudest bark cluster. */
  private static readonly CLIPS: Record<'bark' | 'yip' | 'pant' | 'cuddle', ClipSpec> = {
    // tape window peaks are ~0.10-0.12, so these boosts land the played
    // peaks around 0.3-0.4: clearly audible, never shouting
    bark: { from: 25.9, dur: 1.3, vol: 3.2 },
    // a short high-pitched slice of the same barking tape = squeaky yips
    yip: { from: 0.9, dur: 0.8, vol: 2.8, rate: 1.28 },
    pant: { from: 6.1, dur: 1.7, vol: 1.3 },
    // contented heavy pant for cuddles: the fast-panting take at a slower
    // rate — a different tape and window from the fetch pant, so the two
    // never sound like the same clip (lap.mp3 was retired: spectrograms
    // showed only the handler's voice on that take, no clean lapping)
    cuddle: { from: 8.0, dur: 1.6, vol: 2.8, rate: 0.8 },
  };

  /**
   * Music peak is ~0.78. The blips sit at ~0.05 peak, so the bed's peak has
   * to stay under that or the sustained music masks every boop: 0.06 puts
   * the music peak at ~0.047, a genuine whisper under the whole mix.
   */
  private static readonly MUSIC_VOL = 0.06;

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  private raw: Partial<Record<'home' | 'park' | 'bark' | 'pant' | 'pantfast', ArrayBuffer>> = {};
  private fetches: Promise<void> | null = null;
  private decoding: Promise<void> | null = null;
  private musicBufs: Partial<Record<MusicMode, AudioBuffer>> = {};
  private clipBufs: Partial<Record<'bark' | 'yip' | 'pant' | 'cuddle', AudioBuffer>> = {};

  /** The track the scenes asked for, and the source actually playing it. */
  private musicMode: MusicMode | null = null;
  private musicPlaying: { mode: MusicMode; src: AudioBufferSourceNode; gain: GainNode } | null =
    null;
  /** Pending crossfade step for the looping music chain. */
  private musicTimer: number | null = null;

  constructor() {
    // Kick the downloads off immediately; they're harmless without a gesture.
    const grab = async (
      key: 'home' | 'park' | 'bark' | 'pant' | 'pantfast',
      url: string,
    ): Promise<void> => {
      try {
        const r = await fetch(url);
        if (r.ok) this.raw[key] = await r.arrayBuffer();
      } catch {
        // stay silent for this sound; the game must never break over audio
      }
    };
    this.fetches = Promise.all([
      grab('home', homeMusicUrl),
      grab('park', parkMusicUrl),
      grab('bark', barkUrl),
      grab('pant', pantUrl),
      grab('pantfast', pantfastUrl),
    ]).then(() => undefined);
  }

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
    const ctx = this.ensure();
    if (ctx && this.master) {
      // ramp, never jump, so toggling mute can't click
      const t = ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(m ? 0 : 1, t + 0.04);
    }
    if (!m) {
      // unmuted: live context, buffers decoding, requested track playing
      if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
      void this.decodeAll();
      this.beginMusicIfPending();
    }
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.master.connect(this.ctx.destination);
        // Mobile browsers, the installed PWA especially, can leave the
        // context asleep past the first gesture. Whenever it wakes, finish
        // whatever was waiting on it: decoding and the music bed.
        this.ctx.onstatechange = () => {
          if (this.ctx?.state !== 'running') return;
          void this.decodeAll();
          this.beginMusicIfPending();
        };
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
    return this.ctx;
  }

  /* ------------------------------ music ------------------------------ */

  /** Begin (or switch to) a track. Same mode twice is a no-op. */
  startMusic(mode: MusicMode = 'home'): void {
    this.musicMode = mode;
    if (this.musicPlaying?.mode === mode) return;
    this.stopMusicSource();
    this.beginMusic(mode);
  }

  stopMusic(): void {
    this.musicMode = null;
    this.stopMusicSource();
  }

  /** Call from a user gesture so the audio graph may start. */
  userGestured(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    void this.decodeAll();
    this.beginMusicIfPending();
  }

  private beginMusicIfPending(): void {
    if (this.musicMode && !this.musicPlaying) this.beginMusic(this.musicMode);
  }

  private beginMusic(mode: MusicMode): void {
    const ctx = this.ctx;
    const buf = this.musicBufs[mode];
    if (!ctx || !buf || !this.master || this.musicPlaying) return;
    // buffers not decoded yet — the decode chain starts the track when ready
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // no hard loop=true: the wrap is crossfaded by the chain below
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(Sfx.MUSIC_VOL, ctx.currentTime + 0.8);
    src.connect(g);
    g.connect(this.master);
    src.start();
    this.musicPlaying = { mode, src, gain: g };
    src.onended = () => {
      if (this.musicPlaying?.src === src) this.musicPlaying = null;
    };
    this.scheduleMusicLoop(mode, src, g);
  }

  private clearMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  /**
   * A hard loop leaves a seam every time the track wraps: the tail of the
   * recording meets its intro. Instead, chain overlapping copies with a
   * short crossfade so the wrap blends into itself.
   */
  private scheduleMusicLoop(
    mode: MusicMode,
    src: AudioBufferSourceNode,
    gain: GainNode,
  ): void {
    this.clearMusicTimer();
    const ctx = this.ctx;
    const buf = this.musicBufs[mode];
    const master = this.master;
    if (!ctx || !buf || !master) return;
    const xfade = 1.6;
    const waitMs = Math.max(0, (buf.duration - xfade) * 1000 - 60);
    this.musicTimer = window.setTimeout(() => {
      this.musicTimer = null;
      const cur = this.musicPlaying;
      if (!cur || cur.src !== src) return; // stopped or switched scene
      if (ctx.state !== 'running') {
        // asleep (locked phone, backgrounded tab): try again later, the
        // chain resumes with the context
        this.scheduleMusicLoop(mode, src, gain);
        return;
      }
      const buf2 = this.musicBufs[mode];
      if (!buf2) return;
      const t = ctx.currentTime + 0.02;
      const src2 = ctx.createBufferSource();
      src2.buffer = buf2;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(Sfx.MUSIC_VOL, t + xfade);
      src2.connect(g2);
      g2.connect(master);
      src2.start(t);
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0.0001, t + xfade);
      const oldSrc = src;
      const oldGain = gain;
      window.setTimeout(() => {
        try {
          oldSrc.stop();
        } catch {
          // already stopped
        }
        oldSrc.disconnect();
        oldGain.disconnect();
      }, (xfade + 0.4) * 1000);
      this.musicPlaying = { mode, src: src2, gain: g2 };
      this.scheduleMusicLoop(mode, src2, g2);
    }, waitMs);
  }

  private stopMusicSource(): void {
    this.clearMusicTimer();
    const cur = this.musicPlaying;
    const ctx = this.ctx;
    if (!cur || !ctx) return;
    this.musicPlaying = null;
    const t = ctx.currentTime;
    cur.gain.gain.cancelScheduledValues(t);
    cur.gain.gain.setValueAtTime(cur.gain.gain.value, t);
    cur.gain.gain.linearRampToValueAtTime(0.0001, t + 0.35);
    window.setTimeout(() => {
      try {
        cur.src.stop();
      } catch {
        // already stopped
      }
      cur.src.disconnect();
      cur.gain.disconnect();
    }, 420);
  }

  private async decodeAll(): Promise<void> {
    const ctx = this.ensure();
    if (!ctx || !this.fetches || this.decoding) return;
    this.decoding = this.fetches
      .then(() => this.decodeEverything(ctx))
      .then(() => {
        // clear the in-flight flag so a later miss (a clip that decoded to
        // null, a context that started asleep) can decode again
        this.decoding = null;
        this.beginMusicIfPending();
      });
  }

  private async decodeEverything(ctx: AudioContext): Promise<void> {
    const decode = async (raw: ArrayBuffer | undefined): Promise<AudioBuffer | null> => {
      if (!raw) return null;
      try {
        return await ctx.decodeAudioData(raw);
      } catch {
        return null;
      }
    };
    const [home, park, dog, pant, pantfast] = await Promise.all([
      decode(this.raw.home),
      decode(this.raw.park),
      decode(this.raw.bark),
      decode(this.raw.pant),
      decode(this.raw.pantfast),
    ]);
    if (home) this.musicBufs.home = trimEdges(home, ctx);
    if (park) this.musicBufs.park = trimEdges(park, ctx);
    if (dog) {
      this.clipBufs.bark = dog;
      this.clipBufs.yip = dog;
    }
    if (pant) this.clipBufs.pant = pant;
    if (pantfast) this.clipBufs.cuddle = pantfast;
  }

  /* ---------------------------- dog sounds ---------------------------- */

  /** Play a trimmed segment of a real recording, boosted over the music. */
  private playClip(key: 'bark' | 'yip' | 'pant' | 'cuddle', volMul = 1): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const spec = Sfx.CLIPS[key];
    const buf = this.clipBufs[key];
    if (!buf) {
      void this.decodeAll(); // buffers arrive shortly; this instance is skipped
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // slight pitch jitter so repeated barks never sound machine-gunned
    src.playbackRate.value = (spec.rate ?? 1) * (0.95 + Math.random() * 0.1);
    // old film-library tape: cut the rumble and the hiss
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 130;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5600;
    const g = ctx.createGain();
    const t0 = ctx.currentTime;
    const vol = spec.vol * volMul;
    // tiny fades at the segment edges so trims never click
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.02, spec.dur - 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + spec.dur);
    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(t0, spec.from, spec.dur);
    src.onended = () => {
      src.disconnect();
      hp.disconnect();
      lp.disconnect();
      g.disconnect();
    };
  }

  /** A real woof from a real dog. */
  bark(): void {
    this.playClip('bark');
  }

  /** Excited squeaky yips — small dog, big feelings. */
  yip(): void {
    this.playClip('yip');
  }

  /** Happy pants after running about; more pants = slightly more effort. */
  pant(n = 4): void {
    this.playClip('pant', 0.85 + Math.min(n, 6) * 0.03);
  }

  /** A slow, contented pant — the "ahh, don't stop" sound while being cuddled. */
  cuddle(): void {
    this.playClip('cuddle');
  }

  /* ------------------------- UI blip synth ------------------------- */

  private tone(freq: number, dur: number, opts: ToneOpts = {}): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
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
    gain.connect(this.master);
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

  adopt(): void {
    this.tone(523, 0.12);
    this.tone(659, 0.12, { delay: 0.12 });
    this.tone(784, 0.12, { delay: 0.24 });
    this.tone(1046, 0.3, { delay: 0.36 });
  }
}

export const sfx = new Sfx();