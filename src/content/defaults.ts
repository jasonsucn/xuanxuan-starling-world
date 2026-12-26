import type { OpsSettings, SaveProgress, SaveState, Settings, ParentQuestionState, RosterEntry, SpawnWeightConfig } from './types';

export const GAME_NAME = '萱萱的星灵世界';
export const GAME_NAME_EN = "XUANXUAN'S STARLING WORLD";
/** v3: open-world progress (roster / partner / day-night / open-map position). v1/v2 saves are migrated by normalizeSave. */
export const SAVE_SCHEMA_VERSION = 3;
/** Storage keys intentionally keep the historical suffix so existing players' saves are found and migrated in place. */
export const SAVE_KEY = 'xuanxuan-starling-world.save.v1';
export const SAVE_BACKUP_KEY = 'xuanxuan-starling-world.save.backup.v1';
/** Legacy M0 constants kept only for archived modules; the open world uses src/open/worldData.ts. */
export const WORLD = { width: 1440, height: 270, viewW: 480, viewH: 270, heroMinX: 44, heroMaxX: 1392, offsetMin: -13, offsetMax: 15 } as const;

export const DEFAULT_OPS: OpsSettings = { add: true, sub: true, mul: false, div: false };
export const DAY_MINUTES_OPTIONS = [1, 2, 3, 5, 10, 15, 20, 30] as const;
export const DEFAULT_DAY_MINUTES = 5;
export const OPEN_START = { x: 1232, y: 844, dir: 'down' as const };
export const STARTER_SPECIES_ID = 'yaya';

export const DEFAULT_SETTINGS: Settings = {
  mathMax: 10,
  ops: { ...DEFAULT_OPS },
  mode: 'energy',
  dayMinutes: DEFAULT_DAY_MINUTES,
  bgmMode: 'random',
  bgmTheme: 'auto',
  musicOn: true,
  sfxOn: true,
  voiceOn: true,
  musicVolume: 0.45,
  sfxVolume: 0.65,
  voiceVolume: 0.85,
  reduceMotion: false,
};

export const EMPTY_PARENT_STATE: ParentQuestionState = { customQuestions: [], overrides: {}, deletedBuiltinIds: [] };
export const EMPTY_SPAWN_WEIGHTS: SpawnWeightConfig = { species: {}, zones: {} };

export function clampVolume(v: unknown, fallback = 0.5): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(0, Math.min(1, n));
}

export function normalizeSettings(input?: Partial<Settings> | null): Settings {
  const s = input ?? {};
  const max = [5, 10, 20, 50, 100].includes(Number(s.mathMax)) ? (Number(s.mathMax) as Settings['mathMax']) : DEFAULT_SETTINGS.mathMax;
  const ops = s.ops ?? DEFAULT_OPS;
  const dm = Number(s.dayMinutes);
  const dayMinutes = (DAY_MINUTES_OPTIONS as readonly number[]).includes(dm) ? dm : DEFAULT_DAY_MINUTES;
  const out: Settings = {
    mathMax: max,
    ops: { add: ops.add !== false, sub: ops.sub !== false, mul: ops.mul === true, div: ops.div === true },
    mode: s.mode === 'strict' || s.mode === 'relaxed' ? s.mode : 'energy',
    dayMinutes,
    bgmMode: s.bgmMode === 'sequential' || s.bgmMode === 'off' ? s.bgmMode : 'random',
    bgmTheme: s.bgmTheme === 'all' ? 'all' : 'auto',
    musicOn: s.musicOn !== false,
    sfxOn: s.sfxOn !== false,
    voiceOn: s.voiceOn !== false,
    musicVolume: clampVolume(s.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampVolume(s.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    voiceVolume: clampVolume(s.voiceVolume, DEFAULT_SETTINGS.voiceVolume),
    reduceMotion: s.reduceMotion === true,
  };
  if (!out.ops.add && !out.ops.sub && !out.ops.mul && !out.ops.div) out.ops = { ...DEFAULT_OPS };
  return out;
}

export function starterRosterEntry(now: Date | string = new Date()): RosterEntry {
  const iso = typeof now === 'string' ? now : now.toISOString();
  return { level: 1, xp: 0, captures: 1, capturedAt: iso };
}

export function makeNewProgress(now: Date = new Date()): SaveProgress {
  return {
    player: { ...OPEN_START },
    partnerId: STARTER_SPECIES_ID,
    roster: { [STARTER_SPECIES_ID]: starterRosterEntry(now) },
    day: { day: 1, phase: 'day', startedAt: null, endsAt: null },
    flags: { introSeen: false },
    totals: { battlesWon: 0, battlesLost: 0, captures: 0 },
  };
}

export function makeDefaultSave(now: Date = new Date()): SaveState {
  const iso = now.toISOString();
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    createdAt: iso,
    updatedAt: iso,
    progress: makeNewProgress(now),
    settings: normalizeSettings(DEFAULT_SETTINGS),
    parent: { customQuestions: [], overrides: {}, deletedBuiltinIds: [] },
  };
}

/** Basic runtime shape check for a save object loaded from storage or a backup file. */
export function isSaveLike(value: unknown): value is Partial<SaveState> {
  return !!value && typeof value === 'object' && [1, 2, SAVE_SCHEMA_VERSION].includes((value as any).schemaVersion) && !!(value as any).progress && typeof (value as any).progress === 'object' && !Array.isArray((value as any).progress);
}

/** Start a fresh adventure while keeping the parent's question bank and the player's settings. */
export function resetProgressOnly(prev: SaveState, now: Date = new Date()): SaveState {
  return { ...prev, updatedAt: now.toISOString(), progress: makeNewProgress(now) };
}
