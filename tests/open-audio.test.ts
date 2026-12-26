import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioManager } from '../src/app/audio';
import { normalizeSettings } from '../src/content/defaults';

// No media is generated or played: this fixture tests only the existing local-file player's lifecycle.
class FakeAudio {
  static instances: FakeAudio[] = [];
  paused = true; volume = 0; preload = ''; loop = false;
  constructor(public src: string) { FakeAudio.instances.push(this); }
  play = vi.fn(() => { this.paused = false; return Promise.resolve(); });
  pause = vi.fn(() => { this.paused = true; });
  addEventListener = vi.fn();
}
describe('existing audio player lifecycle', () => {
  beforeEach(() => { vi.useFakeTimers(); FakeAudio.instances = []; vi.stubGlobal('Audio', FakeAudio); vi.stubGlobal('window', { setInterval, clearInterval, setTimeout, clearTimeout, speechSynthesis: { cancel: vi.fn() } }); });
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('does not autoplay before a gesture and can toggle a mutated settings object off/on', () => {
    const audio = new AudioManager(), settings = normalizeSettings(); audio.configure(settings); expect(FakeAudio.instances).toHaveLength(0);
    audio.unlock(); expect(audio.isPlaying).toBe(true); settings.musicOn = false; audio.configure(settings); expect(audio.isPlaying).toBe(false); expect(FakeAudio.instances[0].paused).toBe(true);
    settings.musicOn = true; audio.configure(settings); expect(audio.isPlaying).toBe(true); expect(FakeAudio.instances).toHaveLength(2);
  });
  it('quick hide/resume does not leave a delayed pause callback behind', () => {
    const audio = new AudioManager(); audio.configure(normalizeSettings()); audio.unlock(); audio.pauseAll(); expect(audio.isPlaying).toBe(false); audio.resumeAll(); vi.advanceTimersByTime(1000); expect(audio.isPlaying).toBe(true);
  });
  it('bedtime stops current and fading tracks, suppresses speech and cannot resume until reload', () => {
    const audio = new AudioManager(); audio.configure(normalizeSettings()); audio.unlock(); audio.setTheme('meadow'); expect(FakeAudio.instances).toHaveLength(2);
    audio.endSession(); const count = FakeAudio.instances.length; audio.resumeAll(); audio.nextTrack(); audio.configure(normalizeSettings()); audio.setTheme('journey'); vi.advanceTimersByTime(3000);
    expect(FakeAudio.instances).toHaveLength(count); expect(FakeAudio.instances.every(a => a.paused)).toBe(true); expect(audio.isPlaying).toBe(false); expect(audio.playingTrack).toBeNull(); expect(audio.speak('晚安')).toBe(false);
  });
});
