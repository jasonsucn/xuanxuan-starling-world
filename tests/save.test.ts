import { describe, expect, it } from 'vitest';
import { SaveService, beginNewJourney, normalizeSave, backupFileName } from '../src/app/save';
import { MemoryStorage } from '../src/app/storage';
import { DAY_MINUTES_OPTIONS, SAVE_BACKUP_KEY, SAVE_KEY, OPEN_START, makeDefaultSave, normalizeSettings, starterRosterEntry } from '../src/content/defaults';
import { xpToNext } from '../src/open/rules';

const now = new Date('2026-12-25T08:00:00.000Z');
const entry = { level: 2, xp: 4, captures: 2, capturedAt: now.toISOString() };
const makeService = (store = new MemoryStorage()) => new SaveService(store, () => now);

describe('open-world settings', () => {
  it('defaults to five minutes with child-friendly independent audio controls', () => {
    const s = normalizeSettings(); expect(s.dayMinutes).toBe(5); expect(s.musicOn && s.sfxOn && s.voiceOn).toBe(true);
    expect(s.mathMax).toBe(10); expect(s.ops).toEqual({ add: true, sub: true, mul: false, div: false });
  });
  it.each(DAY_MINUTES_OPTIONS)('accepts parent day duration %s', dayMinutes => expect(normalizeSettings({ dayMinutes }).dayMinutes).toBe(dayMinutes));
  it('cleans invalid durations, old math settings and volume values', () => {
    const s = normalizeSettings({ dayMinutes: 0, mathMax: 7, ops: { add: false, sub: false, mul: false, div: false }, musicVolume: 9, voiceVolume: -2, bgmMode: 'weird' } as any);
    expect(s.dayMinutes).toBe(5); expect(s.mathMax).toBe(10); expect(s.ops.add).toBe(true); expect(s.musicVolume).toBe(1); expect(s.voiceVolume).toBe(0); expect(s.bgmMode).toBe('random');
  });
});

describe('v3 save normalization and migration', () => {
  it('new save always has only starter yaya, town position and day one', async () => {
    const { save: s, source } = await makeService().load(); expect(source).toBe('new'); expect(s.schemaVersion).toBe(3);
    expect(s.progress.player).toEqual(OPEN_START); expect(Object.keys(s.progress.roster)).toEqual(['yaya']); expect(s.progress.partnerId).toBe('yaya');
    expect(s.progress.roster.yaya).toEqual({ level: 1, xp: 0, captures: 1, capturedAt: now.toISOString() });
    expect(s.progress.day).toEqual({ day: 1, phase: 'day', startedAt: null, endsAt: null }); expect(s.progress.totals).toEqual({ battlesWon: 0, battlesLost: 0, captures: 0 });
  });
  it('cleans roster, position, partner, timestamps, totals and prototype keys', () => {
    const raw = makeDefaultSave(now) as any;
    raw.progress.player = { x: 99999, y: -9, dir: 'diagonal' };
    raw.progress.roster = JSON.parse('{"lulu":{"level":99,"xp":100000,"captures":-1,"capturedAt":"wrong"},"unknown":{"level":2},"__proto__":{"level":3},"starfox":[]}');
    raw.progress.partnerId = '__proto__'; raw.progress.day = { day: -3, phase: 'wrong', startedAt: 20, endsAt: 2 };
    raw.progress.totals = { battlesWon: -4, battlesLost: '3', captures: NaN };
    const s = normalizeSave(raw, now); expect(Object.keys(s.progress.roster).sort()).toEqual(['lulu', 'yaya']);
    expect(s.progress.roster.lulu).toEqual({ level: 20, xp: xpToNext(20) - 1, captures: 1, capturedAt: now.toISOString() });
    expect(s.progress.partnerId).toBe('yaya'); expect(s.progress.player).toEqual({ x: 1576, y: 40, dir: 'down' });
    expect(s.progress.day).toEqual({ day: 1, phase: 'day', startedAt: null, endsAt: null }); expect(s.progress.totals).toEqual({ battlesWon: 0, battlesLost: 3, captures: 0 });
    expect(({} as any).level).toBeUndefined();
  });
  it.each(['night', 'rested'] as const)('preserves %s but drops inactive day timestamps', phase => {
    const raw = makeDefaultSave(now); raw.progress.roster.lulu = { ...entry }; raw.progress.partnerId = 'lulu'; raw.progress.day = { day: 3, phase, startedAt: 1, endsAt: 9 };
    const s = normalizeSave(raw, now); expect(s.progress.partnerId).toBe('lulu'); expect(s.progress.day).toEqual({ day: 3, phase, startedAt: null, endsAt: null });
  });
  it('keeps valid day timers and normalization is idempotent', () => {
    const a = makeDefaultSave(now); a.progress.day = { day: 4, phase: 'day', startedAt: 1000, endsAt: 300000 }; a.progress.roster.lulu = { ...entry }; a.progress.partnerId = 'lulu';
    const b = normalizeSave(a, now); expect(b).toEqual(normalizeSave(b, now)); expect(b.progress.day).toEqual(a.progress.day);
  });
  it('v1 lulu friendship becomes captured level 2 partner and old coordinates reset', () => {
    const s = normalizeSave({ schemaVersion: 1, createdAt: '2026-12-01', progress: { heroX: 550, lulu: { friend: true, wins: 2 } }, settings: { dayMinutes: 10, mathMax: 20 } }, now);
    expect(s.schemaVersion).toBe(3); expect(s.createdAt).toBe('2026-12-01'); expect(s.progress.player).toEqual(OPEN_START); expect(s.progress.partnerId).toBe('lulu');
    expect(s.progress.roster.lulu.level).toBe(2); expect(s.progress.roster.lulu.captures).toBe(3); expect(s.progress.totals.captures).toBe(1); expect(s.settings.dayMinutes).toBe(10); expect(s.settings.mathMax).toBe(20);
  });
  it('v2 migrates lulu/rabbit/owl friends only and keeps parent edits', () => {
    const s = normalizeSave({ schemaVersion: 2, progress: { spirits: { lulu: { friend: true }, 'lingling-rabbit': { friend: true }, 'starlamp-owl': { friend: true }, starfox: { friend: false }, unknown: { friend: true } } }, parent: { customQuestions: [{ id: 'parent.1', options: ['a', 'b', 'c'] }], overrides: { q: { enabled: false } }, deletedBuiltinIds: ['q', 'q', 7] } }, now);
    expect(Object.keys(s.progress.roster).sort()).toEqual(['lingling-rabbit', 'lulu', 'starlamp-owl', 'yaya']); expect(s.progress.totals.captures).toBe(3);
    expect(s.parent.customQuestions).toHaveLength(1); expect(s.parent.overrides.q).toEqual({ enabled: false }); expect(s.parent.deletedBuiltinIds).toEqual(['q']);
    expect(normalizeSave(s, now)).toEqual(s);
  });
  it('legacy non-friend saves retain only starter', () => expect(Object.keys(normalizeSave({ schemaVersion: 1, progress: { lulu: { friend: false } } }, now).progress.roster)).toEqual(['yaya']));
  it('parent spawn weight overrides are sanitized and preserved', () => {
    const s = normalizeSave({ schemaVersion: 3, progress: { player: { x: 1232, y: 844, dir: 'down' }, roster: { yaya: starterRosterEntry(now) }, partnerId: 'yaya', day: { day: 1, phase: 'day', startedAt: null, endsAt: null }, flags: {}, totals: {} }, parent: { customQuestions: [], overrides: {}, deletedBuiltinIds: [], spawnWeights: { species: { lulu: 0, starfox: 12.345, unknown: 50, yaya: 5 }, zones: { meadow: 0.42, forest: -1, bogus: 0.5 } } } }, now);
    expect(s.parent.spawnWeights).toEqual({ species: { lulu: 0, starfox: 12.35 }, zones: { meadow: 0.42 } });
    expect(normalizeSave(s, now)).toEqual(s);
  });
});

describe('SaveService v3 persistence', () => {
  it('roundtrips and retains previous main in backup without aliasing', async () => {
    const store = new MemoryStorage(), svc = makeService(store), s = makeDefaultSave(now);
    s.progress.player.x = 500; s.progress.roster.lulu = { ...entry }; s.progress.partnerId = 'lulu'; await svc.save(s);
    s.progress.player.x = 700; await svc.save(s);
    expect((await svc.load()).save.progress.player.x).toBe(700); const b = await svc.loadBackupExplicit(); expect(b.ok).toBe(true); if (b.ok) expect(b.save.progress.player.x).toBe(500);
    const p = await svc.load(); p.save.progress.player.x = 900; expect((await svc.load()).save.progress.player.x).toBe(700);
  });
  it('recovers corrupt main from valid backup', async () => {
    const store = new MemoryStorage(), svc = makeService(store), s = makeDefaultSave(now); s.progress.player.x = 640; await svc.save(s);
    await store.setItem(SAVE_KEY, '{broken'); const res = await svc.load(); expect(res.source).toBe('backup'); expect(res.recovered).toBe(true); expect(res.save.progress.player.x).toBe(640); expect(res.notice).toContain('恢复');
  });
  it('returns a new valid state if both stores are corrupt', async () => {
    const store = new MemoryStorage(); await store.setItem(SAVE_KEY, 'null'); await store.setItem(SAVE_BACKUP_KEY, '[]'); expect((await makeService(store).load()).source).toBe('new');
  });
  it('explicit restore replaces even a valid main without overwriting the backup', async () => {
    const store = new MemoryStorage(), svc = makeService(store), a = makeDefaultSave(now); a.progress.player.x = 400; await svc.save(a); a.progress.player.x = 700; await svc.save(a);
    const restored = await svc.restoreBackupIntoMain(); expect(restored.recovered).toBe(true); expect(restored.source).toBe('backup'); expect(restored.save.progress.player.x).toBe(400); expect((await svc.load()).save.progress.player.x).toBe(400);
    const b = await svc.loadBackupExplicit(); if (b.ok) expect(b.save.progress.player.x).toBe(400); else throw new Error(b.error);
  });
  it('export/import wraps schema 3 and preserves roster/settings/parent', () => {
    const svc = makeService(), s = makeDefaultSave(now); s.progress.roster.lulu = { ...entry }; s.progress.partnerId = 'lulu'; s.settings.dayMinutes = 15;
    s.parent.customQuestions = [{ id: 'parent.1', options: ['1', '2', '3'] } as any];
    const out = svc.exportSave(s); expect(out.schemaVersion).toBe(3); expect(out.game).toBe('萱萱的星灵世界');
    const result = svc.importSave(JSON.parse(JSON.stringify(out))); expect(result.ok).toBe(true); if (result.ok) expect(result.save).toEqual(s);
    expect(backupFileName(now)).toContain('萱萱的星灵世界-存档-');
  });
  it.each([null, {}, { schemaVersion: 3, progress: null }, { schemaVersion: 99, progress: {} }, { schemaVersion: 3, progress: [] }])('rejects invalid or future import %j', raw => expect(makeService().importSave(raw).ok).toBe(false));
  it('new journey keeps settings, question bank and existing backup but resets roster/day/player', async () => {
    const store = new MemoryStorage(), svc = makeService(store), a = makeDefaultSave(now); a.progress.roster.lulu = { ...entry }; a.progress.partnerId = 'lulu'; a.progress.player.x = 400; a.progress.day = { day: 6, phase: 'rested', startedAt: null, endsAt: null };
    a.settings.dayMinutes = 20; a.parent.customQuestions.push({ id: 'parent.test', options: ['a', 'b', 'c'] } as any); await svc.save(a);
    const b = beginNewJourney(a, now); expect(Object.keys(b.progress.roster)).toEqual(['yaya']); expect(b.progress.partnerId).toBe('yaya'); expect(b.progress.player).toEqual(OPEN_START); expect(b.progress.day.day).toBe(1); expect(b.progress.day.phase).toBe('day'); expect(b.settings).toEqual(a.settings); expect(b.parent).toEqual(a.parent);
    await svc.save(b); const backup = await svc.loadBackupExplicit(); if (backup.ok) expect(backup.save.progress.roster.lulu).toBeTruthy(); else throw new Error(backup.error);
  });
  it('explicit missing backup and clear all work with memory fallback', async () => {
    const svc = makeService(); expect(svc.storageKind).toBe('memory'); expect((await svc.loadBackupExplicit()).ok).toBe(false); await svc.save(makeDefaultSave(now)); await svc.clearAll(); expect((await svc.load()).source).toBe('new');
  });
});
