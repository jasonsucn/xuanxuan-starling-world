import type { BgmMode, Settings } from '../content/types';

export interface TrackDef { id: string; title: string; theme: string; file: string; description: string; }
export const TRACKS: TrackDef[] = [
  { id: 'meadow-morning-a', title: '星芽草原的清晨 A', theme: 'meadow', file: 'assets/bgm/tracks/meadow-morning-a.mp3', description: '音乐盒 / 木琴 / 拨弦 · 清晨探索' },
  { id: 'meadow-morning-b', title: '星芽草原的清晨 B', theme: 'meadow', file: 'assets/bgm/tracks/meadow-morning-b.mp3', description: '音乐盒 / 木琴 / 拨弦 · 清晨探索' },
  { id: 'friendship-duel-a', title: '风铃雀的友谊切磋 A', theme: 'friendship', file: 'assets/bgm/tracks/friendship-duel-a.mp3', description: '拨弦 / 玩具钢琴 · 轻快切磋' },
  { id: 'friendship-duel-b', title: '风铃雀的友谊切磋 B', theme: 'friendship', file: 'assets/bgm/tracks/friendship-duel-b.mp3', description: '拨弦 / 玩具钢琴 · 轻快切磋' },
  { id: 'festival-waltz-a', title: '星光嘉年华的旋转木马 A', theme: 'festival', file: 'assets/bgm/tracks/festival-waltz-a.mp3', description: '风琴 / 铁片琴 / 长笛 · 三拍圆舞曲' },
  { id: 'festival-waltz-b', title: '星光嘉年华的旋转木马 B', theme: 'festival', file: 'assets/bgm/tracks/festival-waltz-b.mp3', description: '风琴 / 铁片琴 / 长笛 · 三拍圆舞曲' },
  { id: 'journey-dawn-a', title: '星图启程 · 晨光万灵树 A', theme: 'journey', file: 'assets/bgm/tracks/journey-dawn-a.mp3', description: '开阔 / 标题 / 世界远景' },
  { id: 'journey-dawn-b', title: '星图启程 · 晨光万灵树 B', theme: 'journey', file: 'assets/bgm/tracks/journey-dawn-b.mp3', description: '开阔 / 标题 / 世界远景' },
  { id: 'startower-a', title: '云海星塔 · 风的回声 A', theme: 'startower', file: 'assets/bgm/tracks/startower-a.mp3', description: '静谧探索 · 古老回声' },
  { id: 'startower-b', title: '云海星塔 · 风的回声 B', theme: 'startower', file: 'assets/bgm/tracks/startower-b.mp3', description: '静谧探索 · 古老回声' },
];
export const TRACKS_BY_ID: Record<string, TrackDef> = Object.fromEntries(TRACKS.map(t => [t.id, t]));

export type SfxName = 'click' | 'open' | 'close' | 'leaf' | 'correct' | 'wrong' | 'star' | 'reward' | 'bell' | 'step';
export interface AudioHooks { onTrackChange?: (track: TrackDef | null) => void; }

/** Browser audio director: 10 local BGM tracks (theme pools / all), tiny WebAudio SFX, zh-CN speech with BGM ducking. */
export class AudioManager {
  private settings: Settings | null = null;
  private theme = 'journey';
  private current: HTMLAudioElement | null = null;
  private currentTrack: TrackDef | null = null;
  private lastThemeIndex = -1;
  private unlocked = false;
  private hidden = false;
  private fading = new Map<HTMLAudioElement, number>();
  private ctx: AudioContext | null = null;
  private hook: AudioHooks;
  private speaking = false;
  private duck = 1;
  private sessionEnded = false;

  constructor(hook: AudioHooks = {}) { this.hook = hook; }

  configure(settings: Settings) {
    // Keep a snapshot: callers may edit the SaveState settings object in place (e.g. the HUD mute toggle).
    const prev = this.settings; this.settings = { ...settings, ops: { ...settings.ops } };
    if (prev && (prev.musicOn !== settings.musicOn || prev.bgmMode !== settings.bgmMode || prev.bgmTheme !== settings.bgmTheme)) {
      if (!settings.musicOn || settings.bgmMode === 'off') this.stopBgm(true);
      else if (!this.current) this.startBgm();
    }
    this.refreshVolume();
  }

  bindVisibility() {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; if (this.hidden) this.pauseAll(); else this.resumeAll(); });
    window.addEventListener('pagehide', () => { this.pauseAll(); });
  }

  /** Must be called from a user gesture (click/keydown). Starts the first BGM track. */
  unlock() {
    if (this.unlocked) return; this.unlocked = true;
    if (!this.hidden) this.startBgm();
  }

  setTheme(theme: string) {
    this.theme = theme;
    if (!this.unlocked) return;
    if (this.current && this.settings?.bgmTheme !== 'all' && this.currentTrack?.theme === theme) return;
    this.startBgm();
  }

  get playingTrack(): TrackDef | null { return this.currentTrack; }
  get isPlaying() { return !!this.current && !this.current.paused; }

  private pickIndex(pool: TrackDef[]): number {
    if (!pool.length) return -1;
    const mode: BgmMode = this.settings?.bgmMode ?? 'random';
    const curIdx = this.currentTrack ? pool.findIndex(t => t.id === this.currentTrack!.id) : -1;
    if (mode === 'sequential') return (curIdx + 1) % pool.length;
    if (pool.length === 1) return 0;
    let i = curIdx; let guard = 0;
    while (i === curIdx && guard++ < 20) i = Math.floor(Math.random() * pool.length);
    if (i === curIdx) i = (curIdx + 1) % pool.length;
    return i;
  }

  private poolForTheme(): TrackDef[] {
    if (this.settings?.bgmTheme === 'all') return TRACKS;
    const pool = TRACKS.filter(t => t.theme === this.theme);
    return pool.length ? pool : TRACKS;
  }

  private startBgm(force = false) {
    if (!this.settings || !this.unlocked || this.hidden || this.sessionEnded) return;
    if (!this.settings.musicOn || this.settings.bgmMode === 'off') { this.stopBgm(true); return; }
    const pool = this.poolForTheme();
    if (!force && this.current && this.currentTrack && pool.some(t => t.id === this.currentTrack!.id)) { this.refreshVolume(); return; }
    const idx = this.pickIndex(pool); if (idx < 0) return;
    this.playTrack(pool[idx], true);
  }

  private fadeTo(el: HTMLAudioElement, target: number, ms: number, onDone?: () => void) {
    if (this.fading.has(el)) window.clearInterval(this.fading.get(el)!);
    const steps = Math.max(1, Math.round(ms / 30)); let i = 0; const start = el.volume;
    const timer = window.setInterval(() => {
      i++; const t = Math.min(1, i / steps); const v = Math.max(0, Math.min(1, start + (target - start) * t)); try { el.volume = v; } catch { /* ignore */ }
      if (t >= 1) { window.clearInterval(timer); this.fading.delete(el); onDone?.(); }
    }, 30);
    this.fading.set(el, timer);
  }

  private targetMusicVolume(): number {
    const s = this.settings; if (!s) return 0;
    return Math.max(0, Math.min(1, s.musicOn && s.bgmMode !== 'off' ? s.musicVolume * this.duck : 0));
  }

  private playTrack(track: TrackDef, fade = true) {
    const old = this.current;
    if (old) { this.fadeTo(old, 0, fade ? 650 : 0, () => { try { old.pause(); old.src = ''; } catch { /* ignore */ } }); }
    const el = new Audio(track.file); el.preload = 'auto'; el.volume = 0; el.loop = false;
    el.addEventListener('ended', () => { if (this.current === el) this.startBgm(true); });
    el.addEventListener('error', () => { /* missing file must never crash the game */ });
    this.current = el; this.currentTrack = track; this.hook.onTrackChange?.(track);
    const target = this.targetMusicVolume();
    const p = el.play();
    if (p && typeof p.catch === 'function') p.catch(() => { /* autoplay blocked until next user gesture */ });
    if (fade) this.fadeTo(el, target, 700); else { try { el.volume = target; } catch { /* ignore */ } }
  }

  stopBgm(immediate = false) {
    const old = this.current; this.current = null; this.currentTrack = null; this.hook.onTrackChange?.(null);
    if (!old) return;
    if (this.fading.has(old)) { window.clearInterval(this.fading.get(old)!); this.fading.delete(old); }
    if (immediate) { try { old.pause(); } catch { /* ignore */ } } else this.fadeTo(old, 0, 500, () => { try { old.pause(); } catch { /* ignore */ } });
  }

  private refreshVolume() {
    if (!this.current) return;
    const target = this.targetMusicVolume();
    if (Math.abs(this.current.volume - target) > 0.02) this.fadeTo(this.current, target, 220);
  }

  pauseAll() {
    // Pause the observed track immediately; a delayed callback must not pause a newly resumed/new track.
    if (this.current) { if (this.fading.has(this.current)) { window.clearInterval(this.fading.get(this.current)!); this.fading.delete(this.current); } try { this.current.pause(); } catch { /* ignore */ } }
    this.stopSpeaking();
  }

  resumeAll() {
    if (!this.unlocked || this.hidden || !this.settings || this.sessionEnded) return;
    if (this.current && this.settings.musicOn && this.settings.bgmMode !== 'off') {
      const p = this.current.play(); if (p && typeof p.catch === 'function') p.catch(() => {});
      this.fadeTo(this.current, this.targetMusicVolume(), 300);
    } else if (!this.current) this.startBgm();
  }

  nextTrack() { if (!this.unlocked) this.unlock(); if (!this.hidden) this.startBgm(true); }

  /** Bedtime is final for this page. Visibility changes must not restart music over the good-night screen. */
  endSession() {
    this.sessionEnded = true; this.stopSpeaking(); this.stopBgm(true);
    for (const [el, timer] of this.fading) { window.clearInterval(timer); try { el.pause(); } catch { /* ignore */ } }
    this.fading.clear();
  }

  // ---------- WebAudio tiny sound effects (soft, no sudden loud sounds) ----------
  private ensureCtx(): AudioContext | null {
    try {
      if (!this.ctx) { const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext; if (!Ctx) return null; this.ctx = new Ctx(); }
      const ctx = this.ctx;
      if (!ctx) return null;
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      return ctx;
    } catch { return null; }
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0, slideTo?: number) {
    const ctx = this.ensureCtx(); if (!ctx) return;
    try {
      const osc = ctx.createOscillator(); const g = ctx.createGain(); osc.type = type; osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + delay + dur);
      g.gain.setValueAtTime(0, ctx.currentTime + delay); g.gain.linearRampToValueAtTime(gain, ctx.currentTime + delay + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + dur);
      osc.connect(g).connect(ctx.destination); osc.start(ctx.currentTime + delay); osc.stop(ctx.currentTime + delay + dur + 0.03);
    } catch { /* audio errors never block gameplay */ }
  }

  sfx(name: SfxName) {
    if (!this.settings?.sfxOn || this.sessionEnded) return;
    const vol = Math.max(0.02, Math.min(1, (this.settings.sfxVolume ?? 0.65) * 0.22));
    switch (name) {
      case 'click': this.tone(660, 0.07, 'sine', vol, 0, 720); break;
      case 'open': this.tone(520, 0.08, 'triangle', vol); this.tone(780, 0.1, 'triangle', vol * 0.8, 0.06); break;
      case 'close': this.tone(520, 0.07, 'sine', vol * 0.8, 0, 420); break;
      case 'leaf': this.tone(330, 0.09, 'triangle', vol, 0, 392); this.tone(494, 0.11, 'triangle', vol * 0.8, 0.08); break;
      case 'correct': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'sine', vol * 0.92, i * 0.1)); break;
      case 'wrong': this.tone(440, 0.16, 'sine', vol * 0.7, 0, 392); this.tone(349.23, 0.2, 'sine', vol * 0.6, 0.16, 329.6); break;
      case 'star': [659.25, 880, 1046.5].forEach((f, i) => this.tone(f, 0.14, 'triangle', vol * 0.7, i * 0.07)); break;
      case 'reward': [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.26, 'sine', vol * 0.8, i * 0.11)); break;
      case 'bell': [783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.5, 'sine', vol * 0.72, i * 0.14)); break;
      case 'step': this.tone(220 + Math.random() * 30, 0.045, 'triangle', vol * 0.28); break;
    }
  }

  // ---------- speech synthesis (zh-CN) with gentle BGM ducking ----------
  speak(text: string, opts: { rate?: number; onEnd?: () => void } = {}) {
    if (this.sessionEnded) { opts.onEnd?.(); return false; }
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { opts.onEnd?.(); return false; }
    if (!this.settings?.voiceOn) { opts.onEnd?.(); return false; }
    try { synth.cancel(); } catch { /* ignore */ }
    try {
      const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = opts.rate ?? 0.84; u.pitch = 1.06; u.volume = Math.max(0, Math.min(1, this.settings.voiceVolume));
      const voices = synth.getVoices(); const zh = voices.find(v => /zh[-_]CN/i.test(v.lang)) || voices.find(v => /^zh/i.test(v.lang));
      if (zh) u.voice = zh;
      const end = () => { if (this.speaking) { this.speaking = false; this.duck = 1; this.refreshVolume(); } opts.onEnd?.(); };
      u.onstart = () => { this.speaking = true; this.duck = 0.34; this.refreshVolume(); };
      u.onend = end; u.onerror = end;
      this.suppressSpeechEnd = true;
      synth.speak(u);
      return true;
    } catch { opts.onEnd?.(); return false; }
  }
  private suppressSpeechEnd = false;
  stopSpeaking() { try { window.speechSynthesis?.cancel(); } catch { /* ignore */ } if (this.speaking) { this.speaking = false; this.duck = 1; this.refreshVolume(); } }

  /** Called by UI after a user gesture; also ensures the sfx context exists. */
  clickSound(name: SfxName = 'click') { this.unlock(); this.sfx(name); }
}
