import { MOODS, type Mood, type Track } from "./music";

/** Fade when one track runs into the next (or loops into itself). */
const END_FADE = 4;
/** Fade when the reader picks another mood or skips. */
const SWITCH_FADE = 1.5;
/** Fade on pause/resume, short enough not to feel laggy. */
const PAUSE_FADE = 0.3;

export type MusicState = {
  playing: boolean;
  mood: Mood | null;
  track: Track | null;
  volume: number;
  error: string | null;
};

type Deck = { audio: HTMLAudioElement; gain: GainNode; token: number };

/**
 * Streams tracks with two <audio> elements routed through Web Audio gain nodes,
 * so tracks crossfade instead of cutting. Streaming (not decoding whole files)
 * keeps memory low, and gain nodes are the only volume control iOS respects.
 * Within a mood, tracks rotate; a mood with one track crossfades into itself.
 */
export class MusicPlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private decks: Deck[] = [];
  private active = 0;
  private turn = new Map<string, number>();
  private state: MusicState;
  private listener: (s: MusicState) => void;
  /** Set once the reader closes; late events from the unloaded audio are ignored. */
  private disposed = false;

  constructor(volume: number, listener: (s: MusicState) => void) {
    this.state = { playing: false, mood: null, track: null, volume, error: null };
    this.listener = listener;
  }

  get current() {
    return this.state;
  }

  private emit(patch: Partial<MusicState>) {
    if (this.disposed) return;
    this.state = { ...this.state, ...patch };
    this.listener(this.state);
  }

  /** Audio graph, made on the first play (browsers only allow audio after a tap). */
  private setup() {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = this.state.volume;
    master.connect(ctx.destination);
    this.decks = [0, 1].map((i) => {
      const audio = new Audio();
      audio.preload = "auto";
      audio.crossOrigin = "anonymous"; // needed if tracks move to another origin (R2)
      const gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(audio).connect(gain).connect(master);
      audio.addEventListener("timeupdate", () => this.nearEnd(i));
      audio.addEventListener("ended", () => this.nearEnd(i, true));
      audio.addEventListener("error", () => {
        if (!this.disposed && i === this.active) this.emit({ playing: false, error: "The music couldn't be loaded. Check your connection and try again." });
      });
      return { audio, gain, token: 0 };
    });
    this.ctx = ctx;
    this.master = master;
    return ctx;
  }

  private ramp(param: AudioParam, to: number, seconds: number) {
    const now = this.ctx!.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(to, now + seconds);
  }

  private nextTrack(mood: Mood): Track {
    const n = this.turn.get(mood.id) ?? 0;
    this.turn.set(mood.id, n + 1);
    return mood.tracks[n % mood.tracks.length];
  }

  /** Start `track` on the idle deck and fade it in while the active one fades out. */
  private crossfade(track: Track, seconds: number) {
    const from = this.decks[this.active];
    const toIndex = 1 - this.active;
    const to = this.decks[toIndex];
    const token = ++to.token;
    to.audio.src = track.file;
    to.audio.currentTime = 0;
    to.gain.gain.setValueAtTime(0, this.ctx!.currentTime);
    to.audio
      .play()
      .then(() => {
        if (to.token === token) this.ramp(to.gain.gain, 1, seconds);
      })
      .catch((e) => {
        if (to.token !== token) return;
        console.error("Studio: music play failed", e);
        this.emit({ playing: false, error: "The music couldn't start. Tap play to try again." });
      });

    this.ramp(from.gain.gain, 0, seconds);
    const fromToken = ++from.token;
    setTimeout(() => {
      if (from.token === fromToken) from.audio.pause();
    }, seconds * 1000 + 100);

    this.active = toIndex;
    this.emit({ track, playing: true, error: null });
  }

  /** When the playing track is about to end, roll into the next one. */
  private nearEnd(i: number, ended = false) {
    if (this.disposed || i !== this.active || !this.state.playing || !this.state.mood) return;
    const { duration, currentTime } = this.decks[i].audio;
    if (ended || (Number.isFinite(duration) && duration - currentTime < END_FADE)) {
      this.crossfade(this.nextTrack(this.state.mood), END_FADE);
    }
  }

  /** Play a mood (or resume the current one). */
  async play(moodId?: string) {
    if (this.disposed) return;
    const ctx = this.setup();
    if (ctx.state === "suspended") await ctx.resume();
    const mood = MOODS.find((m) => m.id === moodId) ?? this.state.mood ?? MOODS[0];

    if (mood !== this.state.mood || !this.state.track) {
      this.emit({ mood });
      this.crossfade(this.nextTrack(mood), SWITCH_FADE);
      return;
    }
    // Same mood: resume where it paused.
    const deck = this.decks[this.active];
    deck.token++;
    try {
      await deck.audio.play();
      this.ramp(deck.gain.gain, 1, PAUSE_FADE);
      this.emit({ playing: true, error: null });
    } catch (e) {
      console.error("Studio: music resume failed", e);
      this.emit({ playing: false, error: "The music couldn't start. Tap play to try again." });
    }
  }

  pause() {
    if (!this.ctx || !this.state.playing) return;
    this.emit({ playing: false });
    for (const deck of this.decks) {
      this.ramp(deck.gain.gain, 0, PAUSE_FADE);
      const token = ++deck.token;
      setTimeout(() => {
        if (deck.token === token) deck.audio.pause();
      }, PAUSE_FADE * 1000 + 50);
    }
  }

  toggle() {
    if (this.state.playing) this.pause();
    else void this.play();
  }

  /** Skip to the next track in the current mood. */
  skip() {
    if (!this.ctx || !this.state.mood) return;
    this.crossfade(this.nextTrack(this.state.mood), SWITCH_FADE);
  }

  setVolume(volume: number) {
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
    this.emit({ volume });
  }

  dispose() {
    this.disposed = true;
    for (const deck of this.decks) {
      deck.token++;
      deck.audio.pause();
      deck.audio.removeAttribute("src");
      deck.audio.load();
    }
    void this.ctx?.close();
    this.ctx = null;
    this.decks = [];
  }
}
