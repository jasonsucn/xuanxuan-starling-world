import { describe, expect, it, vi } from 'vitest';
import { persistBeforeExit } from '../src/app/exit';
import { SaveService } from '../src/app/save';
import { MemoryStorage } from '../src/app/storage';
import { makeDefaultSave } from '../src/content/defaults';

describe('save and exit safety', () => {
  it('awaits durable persistence before trying to close the page', async () => { const order: string[] = []; const result = await persistBeforeExit(async () => { order.push('saving'); await Promise.resolve(); order.push('saved'); return true; }, () => order.push('close')); expect(order).toEqual(['saving', 'saved', 'close']); expect(result).toEqual({ saved: true, closeAttempted: true }); });
  it.each([false, 'throw'])('does not close or falsely claim saved on %s', async mode => { const close = vi.fn(); const r = await persistBeforeExit(async () => { if (mode === 'throw') throw new Error('quota'); return false; }, close); expect(close).not.toHaveBeenCalled(); expect(r).toEqual({ saved: false, closeAttempted: false }); });
  it('browser close refusal still permits a saved-success fallback', async () => expect(await persistBeforeExit(async () => true, () => { throw new Error('browser security'); })).toEqual({ saved: true, closeAttempted: true }));
  it('exit persists position/roster/settings and night unchanged, with no battle result or day advance', async () => { const svc = new SaveService(new MemoryStorage()), s = makeDefaultSave(); s.progress.player.x = 800; s.progress.day.phase = 'night'; s.settings.mode = 'strict'; const before = structuredClone(s.progress); const r = await persistBeforeExit(async () => { await svc.save(s); return true; }, () => {}); expect(r.saved).toBe(true); const loaded = (await svc.load()).save; expect(loaded.progress).toEqual(before); expect(loaded.settings.mode).toBe('strict'); expect(loaded.progress.day.day).toBe(1); expect(loaded.progress.totals.battlesLost).toBe(0); });
});
