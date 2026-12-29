/**
 * Audio engine. Music and dog sounds are real CC0 / public-domain recordings
 * decoded into WebAudio buffers; tiny synth blips remain for UI feedback.
 *
 * Everything — music, SFX and blips — flows through ONE master gain node,
 * and muting simply zeroes that gain. There is no code path that can make a
 * sound while muted, and unmuting restores whatever was already playing.
 *
 * Assets (all CC0 1.0 / public domain, no attribution required):
 *  - home.m4a/2/3 — WSOS jazz trio: "Rainy Day Quartet", "Brushes at Dusk",
 *    "Dusty Piano Daydream" (wsos.app/music). The home playlist plays them in
 *    order and wraps, with quick crossfades, so no seam and no repetition.
 *  - park.m4a/2/3 — WSOS bossa pair plus companions: "Bossa Lamp Light",
 *    "Sea Glass Bossa", "Lagoon Postcard", same producer, so the park set is
 *    quicker and upbeat: home is slow and cosy, park is lighter on its feet.
 *  - bark/pant/pantfast .mp3 — real dog recordings from the Internet Archive
 *    "Red Library: Animals Dogs" collection (USC/Sunset film-library tapes).
 *    The tapes are quiet and long, and some takes carry the handler's voice
 *    before/after the dog noise, so every clip is a spectrogram-verified
 *    dog-only segment, filtered and gain-boosted to sit over the music.
 *  - door-open/door-close .m4a — a real wooden room door, opening and
 *    closing takes from Iwan Gabovitch (qubodup), CC0 1.0, via OpenGameArt's
 *    "Door open, door close". The first clean take of each, played whole.
 *
 * Downloads start at page load (fetch needs no gesture); decoding waits for
 * the first user gesture, per browser autoplay rules.
 */

import homeMusicUrl from '../assets/audio/home.m4a';
import home2MusicUrl from '../assets/audio/home2.m4a';
import home3MusicUrl from '../assets/audio/home3.m4a';
import parkMusicUrl from '../assets/audio/park.m4a';
import park2MusicUrl from '../assets/audio/park2.m4a';
import park3MusicUrl from '../assets/audio/park3.m4a';
import barkUrl from '../assets/audio/bark.mp3';
import pantUrl from '../assets/audio/pant.mp3';
import pantfastUrl from '../assets/audio/pantfast.mp3';
import doorOpenUrl from '../assets/audio/door-open.m4a';
import doorCloseUrl from '../assets/audio/door-close.m4a';

type ToneOpts = { type?: OscillatorType; vol?: number; delay?: number; slide?: number };
type MusicMode = 'home' | 'park';
/** Every downloadable sound: the music playlist and the dog tape clips. */
type RawKey =
  | 'home'
  | 'home2'
  | 'home3'
  | 'park'
  | 'park2'
  | 'park3'
  | 'bark'
  | 'pant'
  | 'pantfast'
  | 'dooropen'
  | 'doorclose';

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

  private raw: Partial<Record<RawKey, ArrayBuffer>> = {};
  private fetches: Promise<void> | null = null;
  private decoding: Promise<void> | null = null;
  /** Keys already decoded, so a retry never duplicates playlist tracks. */
  private decoded: Set<RawKey> = new Set();
  /** Bounded resume retries: some shells drop the first resume() call. */
  private resumeTries = 0;
  /** Each scene's playlist: tracks play in order, then the set repeats. */
  private musicBufs: Partial<Record<MusicMode, AudioBuffer[]>> = {};
  private clipBufs: Partial<Record<'bark' | 'yip' | 'pant' | 'cuddle', AudioBuffer>> = {};
  /** Whole-clip foley: the room door, opening and closing. */
  private doorBufs: Partial<Record<'open' | 'close', AudioBuffer>> = {};

  /** The track the scenes asked for, and the source actually playing it. */
  private musicMode: MusicMode | null = null;
  private musicPlaying: {
    mode: MusicMode;
    src: AudioBufferSourceNode;
    gain: GainNode;
    track: number;
  } | null = null;
  /** Pending crossfade step for the looping music chain. */
  private musicTimer: number | null = null;

  constructor() {
    // Kick the downloads off immediately; they're harmless without a gesture.
    const grab = async (key: RawKey, url: string): Promise<void> => {
      try {
        const r = await fetch(url);
        if (r.ok) this.raw[key] = await r.arrayBuffer();
      } catch {
        // stay silent for this sound; the game must never break over audio
      }
    };
    this.fetches = Promise.all([
      grab('home', homeMusicUrl),
      grab('home2', home2MusicUrl),
      grab('home3', home3MusicUrl),
      grab('park', parkMusicUrl),
      grab('park2', park2MusicUrl),
      grab('park3', park3MusicUrl),
      grab('bark', barkUrl),
      grab('pant', pantUrl),
      grab('pantfast', pantfastUrl),
      grab('dooropen', doorOpenUrl),
      grab('doorclose', doorCloseUrl),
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
          this.resumeTries = 0;
          void this.decodeAll();
          this.beginMusicIfPending();
        };
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
      this.kickResume();
    }
    return this.ctx;
  }

  /**
   * Some mobile shells (the installed PWA especially) drop the first
   * resume() call: the context stays asleep until something else pokes it,
   * which on a fresh app launch can feel like "no audio at all". Retry a
   * few times with a short gap; once the context is running the counter
   * resets and this stops.
   */
  private kickResume(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running') return;
    if (this.resumeTries >= 6) return;
    this.resumeTries++;
    void ctx.resume().catch(() => undefined);
    window.setTimeout(() => this.kickResume(), 300);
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
    const bufs = this.musicBufs[mode];
    if (!ctx || !bufs || bufs.length === 0 || !this.master || this.musicPlaying) return;
    // buffers not decoded yet — the decode chain starts the track when ready
    const src = ctx.createBufferSource();
    src.buffer = bufs[0];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(Sfx.MUSIC_VOL, ctx.currentTime + 0.8);
    src.connect(g);
    g.connect(this.master);
    src.start();
    this.musicPlaying = { mode, src, gain: g, track: 0 };
    src.onended = () => {
      if (this.musicPlaying?.src === src) this.musicPlaying = null;
    };
    this.scheduleNextTrack(mode, src, g, 0);
  }

  private clearMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  /**
   * The playlist chain: a track fades out into the next one just before it
   * ends, and after the last song the set wraps back to the first. Between
   * songs there is a short crossfade; nowhere is there a hard seam, and no
   * song repeats while it is still playing.
   */
  private scheduleNextTrack(
    mode: MusicMode,
    src: AudioBufferSourceNode,
    gain: GainNode,
    track: number,
  ): void {
    this.clearMusicTimer();
    const ctx = this.ctx;
    const bufs = this.musicBufs[mode];
    const master = this.master;
    if (!ctx || !bufs || bufs.length === 0 || !master) return;
    const xfade = 1.6;
    const waitMs = Math.max(0, (bufs[track].duration - xfade) * 1000 - 60);
    this.musicTimer = window.setTimeout(() => {
      this.musicTimer = null;
      const cur = this.musicPlaying;
      if (!cur || cur.src !== src) return; // stopped or switched scene
      if (ctx.state !== 'running') {
        // asleep (locked phone, backgrounded tab): try again later, the
        // chain resumes with the context
        this.scheduleNextTrack(mode, src, gain, track);
        return;
      }
      const nowBufs = this.musicBufs[mode];
      if (!nowBufs || nowBufs.length === 0) return;
      const nextTrack = (track + 1) % nowBufs.length;
      const t = ctx.currentTime + 0.02;
      const src2 = ctx.createBufferSource();
      src2.buffer = nowBufs[nextTrack];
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
      this.musicPlaying = { mode, src: src2, gain: g2, track: nextTrack };
      this.scheduleNextTrack(mode, src2, g2, nextTrack);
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
    const decode = async (key: RawKey): Promise<AudioBuffer | null> => {
      const raw = this.raw[key];
      if (!raw || this.decoded.has(key)) return null;
      try {
        const buf = await ctx.decodeAudioData(raw);
        this.decoded.add(key);
        return buf;
      } catch {
        return null;
      }
    };
    // wave one: the first track of each set plus the dog clips, so the bed
    // and the sounds can start while the companions are still decoding
    const [home, park, dog, pant, pantfast, dooropen, doorclose] = await Promise.all([
      decode('home'),
      decode('park'),
      decode('bark'),
      decode('pant'),
      decode('pantfast'),
      decode('dooropen'),
      decode('doorclose'),
    ]);
    if (home) this.musicBufs.home = [trimEdges(home, ctx)];
    if (park) this.musicBufs.park = [trimEdges(park, ctx)];
    if (dog) {
      this.clipBufs.bark = dog;
      this.clipBufs.yip = dog;
    }
    if (pant) this.clipBufs.pant = pant;
    if (pantfast) this.clipBufs.cuddle = pantfast;
    if (dooropen) this.doorBufs.open = trimEdges(dooropen, ctx);
    if (doorclose) this.doorBufs.close = trimEdges(doorclose, ctx);
    this.beginMusicIfPending();
    // wave two: the companions, appended to the playlists; the chain picks
    // them up at the next wrap, so a slow decode never delays the first note
    const [home2, home3, park2, park3] = await Promise.all([
      decode('home2'),
      decode('home3'),
      decode('park2'),
      decode('park3'),
    ]);
    const push = (mode: MusicMode, buf: AudioBuffer | null): void => {
      if (!buf) return;
      const list = this.musicBufs[mode] ?? [];
      list.push(trimEdges(buf, ctx));
      this.musicBufs[mode] = list;
    };
    push('home', home2);
    push('home', home3);
    push('park', park2);
    push('park', park3);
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

  /* ---------------------------- door foley ---------------------------- */

  /**
   * The room door, played whole: a real hinge creak and latch from a real
   * wooden door. Trimming already happened at decode; all that is left is a
   * soft edge fade so the clip never starts or ends with a tick.
   */
  private playDoor(kind: 'open' | 'close', vol: number): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const buf = this.doorBufs[kind];
    if (!buf) {
      void this.decodeAll(); // buffers arrive shortly; this instance is skipped
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.03, buf.duration - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + buf.duration);
    src.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
    };
  }

  /** The door swings open: the creak before Crumpet heads out, or back in. */
  doorOpen(): void {
    this.playDoor('open', 0.3);
  }

  /** The door clicks shut behind him: a touch firmer than the open. */
  doorClose(): void {
    this.playDoor('close', 0.4);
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

  /**
   * The Crumpcoin chime for a purchase: two bright triangle blips, the
   * classic coin ring. Kept at the UI blip family's volume so it sits
   * quietly under the music bed.
   */
  coin(): void {
    this.tone(988, 0.06, { type: 'triangle', vol: 0.05 });
    this.tone(1319, 0.12, { type: 'triangle', vol: 0.05, delay: 0.07 });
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