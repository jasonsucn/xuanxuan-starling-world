import type { ParentQuestionState, RosterEntry, SaveFileExport, SaveState, SaveProgress, QuestionRecord, OpenDayState, SpawnWeightConfig } from '../content/types';
import { SAVE_BACKUP_KEY, SAVE_KEY, SAVE_SCHEMA_VERSION, OPEN_START, STARTER_SPECIES_ID, isSaveLike, makeDefaultSave, normalizeSettings, resetProgressOnly, starterRosterEntry } from '../content/defaults';
import type { StorageAdapter } from './storage';
import { SPECIES_BY_ID } from '../open/registry';
import { xpToNext } from '../open/rules';
import { SPAWN_ZONE_BY_ID } from '../open/worldData';

export interface LoadResult { save: SaveState; source: 'main' | 'backup' | 'new'; recovered: boolean; notice?: string; }

function clampNum(v: unknown, fallback: number, min: number, max: number): number { const n = v == null || typeof v === 'boolean' || v === '' ? NaN : Number(v); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback; }
function cleanRosterEntry(raw: any, fallbackIso: string): RosterEntry {
  const level = Math.round(clampNum(raw?.level, 1, 1, 20));
  return {
    level,
    xp: Math.round(clampNum(raw?.xp, 0, 0, xpToNext(level) - 1)),
    captures: Math.round(clampNum(raw?.captures, 1, 1, 9999)),
    capturedAt: typeof raw?.capturedAt === 'string' && raw.capturedAt.length <= 40 && Number.isFinite(Date.parse(raw.capturedAt)) ? raw.capturedAt : fallbackIso,
  };
}

/** Migrate v1/v2 milestone saves (friendship `spirits` / `lulu`) into the open-world captured roster. */
function migrateLegacyProgress(p: any, now: Date): SaveProgress {
  const iso = now.toISOString(); const progress = { ...makeDefaultSave(now).progress };
  const legacy: Record<string, any> = {};
  if (p?.spirits && typeof p.spirits === 'object') { for (const [id, val] of Object.entries(p.spirits)) if (val && typeof val === 'object') legacy[id] = val; }
  if (!legacy.lulu && p?.lulu && typeof p.lulu === 'object') legacy.lulu = p.lulu;
  let partner = STARTER_SPECIES_ID;
  for (const [id, val] of Object.entries(legacy)) {
    const rec = val as any; if (rec.friend !== true || !Object.hasOwn(SPECIES_BY_ID, id) || id === STARTER_SPECIES_ID) continue;
    progress.roster[id] = { level: 2, xp: 0, captures: Math.max(1, Math.round(clampNum(rec.wins, 0, 0, 9)) + 1), capturedAt: iso };
    if (id === 'lulu') partner = 'lulu';
  }
  progress.partnerId = partner;
  progress.totals.battlesWon = 0; progress.totals.battlesLost = 0; progress.totals.captures = Object.keys(progress.roster).length - 1;
  return progress;
}

/** Coerce any older/partial save (v1, v2 or v3) into the current open-world schema. Keeps parent edits and settings. */
export function normalizeSave(raw: unknown, now: Date = new Date()): SaveState {
  const base = makeDefaultSave(now);
  if (!isSaveLike(raw)) return base;
  const src = raw as any; const p = src.progress ?? {};
  const iso = now.toISOString();
  let progress: SaveProgress;
  if (p && p.roster && typeof p.roster === 'object' && p.player && typeof p.player === 'object') {
    // v3 open-world save
    const roster: Record<string, RosterEntry> = {};
    for (const [id, val] of Object.entries(p.roster)) { if (Object.hasOwn(SPECIES_BY_ID, id) && val && typeof val === 'object' && !Array.isArray(val)) roster[id] = cleanRosterEntry(val, iso); }
    if (!roster[STARTER_SPECIES_ID]) roster[STARTER_SPECIES_ID] = starterRosterEntry(now);
    const partnerId = typeof p.partnerId === 'string' && Object.hasOwn(roster, p.partnerId) ? p.partnerId : STARTER_SPECIES_ID;
    const dayRaw = p.day ?? {}; const phase: OpenDayState['phase'] = dayRaw.phase === 'night' || dayRaw.phase === 'rested' ? dayRaw.phase : 'day';
    const day: OpenDayState = {
      day: Math.round(clampNum(dayRaw.day, 1, 1, 9999)), phase,
      startedAt: phase === 'day' && dayRaw.startedAt != null && Number.isFinite(Number(dayRaw.startedAt)) && Number(dayRaw.startedAt) >= 0 ? Number(dayRaw.startedAt) : null,
      endsAt: phase === 'day' && dayRaw.endsAt != null && Number.isFinite(Number(dayRaw.endsAt)) && Number(dayRaw.endsAt) >= 0 ? Number(dayRaw.endsAt) : null,
    };
    if (day.startedAt == null || day.endsAt == null || day.endsAt < day.startedAt) { day.startedAt = null; day.endsAt = null; }
    const dir = p.player.dir === 'up' || p.player.dir === 'left' || p.player.dir === 'right' ? p.player.dir : 'down';
    progress = {
      player: { x: clampNum(p.player.x, OPEN_START.x, 24, 1576), y: clampNum(p.player.y, OPEN_START.y, 40, 930), dir },
      partnerId, roster, day,
      flags: { introSeen: p.flags?.introSeen === true },
      totals: { battlesWon: Math.round(clampNum(p.totals?.battlesWon, 0, 0, 1e7)), battlesLost: Math.round(clampNum(p.totals?.battlesLost, 0, 0, 1e7)), captures: Math.round(clampNum(p.totals?.captures, 0, 0, 1e7)) },
    };
  } else {
    progress = migrateLegacyProgress(p, now);
  }
  const par = src.parent ?? {};
  const cleanQuestion = (q: any): QuestionRecord | null => (q && typeof q === 'object' && typeof q.id === 'string' && Array.isArray(q.options)) ? q as QuestionRecord : null;
  const sw = par.spawnWeights ?? {};
  const cleanWeights = (raw: unknown, max: number, validKeys: (k: string) => boolean): Record<string, number> => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!validKeys(k)) continue;
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0 && n <= max) out[k] = Math.round(n * 100) / 100;
    }
    return out;
  };
  const spawnWeights: SpawnWeightConfig = {
    species: cleanWeights(sw.species, 100, k => Object.hasOwn(SPECIES_BY_ID, k) && !!SPECIES_BY_ID[k].spawn),
    zones: cleanWeights(sw.zones, 1, k => Object.hasOwn(SPAWN_ZONE_BY_ID, k)),
  };
  const parent: ParentQuestionState = {
    customQuestions: Array.isArray(par.customQuestions) ? par.customQuestions.map(cleanQuestion).filter(Boolean) as QuestionRecord[] : [],
    overrides: par.overrides && typeof par.overrides === 'object' ? { ...par.overrides } : {},
    deletedBuiltinIds: Array.isArray(par.deletedBuiltinIds) ? [...new Set(par.deletedBuiltinIds.filter((x: unknown) => typeof x === 'string'))] as string[] : [],
  };
  if (Object.keys(spawnWeights.species).length || Object.keys(spawnWeights.zones).length) parent.spawnWeights = spawnWeights;
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    createdAt: typeof src.createdAt === 'string' ? src.createdAt : base.createdAt,
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : base.updatedAt,
    progress, settings: normalizeSettings(src.settings), parent,
  };
}

export function backupFileName(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `萱萱的星灵世界-存档-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}

export class SaveService {
  constructor(private store: StorageAdapter, private now: () => Date = () => new Date()) {}
  get storageKind() { return this.store.kind; }

  private parse(raw: string | null): SaveState | null {
    if (!raw) return null;
    try { const obj = JSON.parse(raw); if (!isSaveLike(obj)) return null; return normalizeSave(obj, this.now()); } catch { return null; }
  }

  async load(): Promise<LoadResult> {
    const mainRaw = await this.store.getItem(SAVE_KEY);
    const main = this.parse(mainRaw);
    if (main) return { save: main, source: 'main', recovered: false };
    const bakRaw = await this.store.getItem(SAVE_BACKUP_KEY);
    const bak = this.parse(bakRaw);
    if (bak) return { save: bak, source: 'backup', recovered: true, notice: mainRaw ? '主存档损坏，已从最近一次备份恢复。' : '已恢复最近一次备份存档。' };
    return { save: makeDefaultSave(this.now()), source: 'new', recovered: false };
  }

  private clone(state: SaveState): SaveState { return JSON.parse(JSON.stringify(state)) as SaveState; }

  /** Write the complete new state first, keeping the previous valid main save as the backup. */
  async save(next: SaveState, opts: { backup?: boolean } = {}): Promise<SaveState> {
    const now = this.now(); const state = this.clone(normalizeSave(next, now)); state.updatedAt = now.toISOString(); state.schemaVersion = SAVE_SCHEMA_VERSION;
    const previous = this.parse(await this.store.getItem(SAVE_KEY));
    if (opts.backup !== false) await this.store.setItem(SAVE_BACKUP_KEY, JSON.stringify(previous ?? state));
    await this.store.setItem(SAVE_KEY, JSON.stringify(state));
    return state;
  }

  async restoreBackupIntoMain(): Promise<LoadResult> {
    const result = await this.loadBackupExplicit();
    if (!result.ok) return this.load();
    const save = await this.save(result.save, { backup: false });
    return { save, source: 'backup', recovered: true, notice: '已恢复最近一次备份存档。' };
  }

  /** Read the most recent backup explicitly (for the "恢复最近一次备份" button). */
  async loadBackupExplicit(): Promise<{ ok: true; save: SaveState } | { ok: false; error: string }> {
    const raw = await this.store.getItem(SAVE_BACKUP_KEY); const bak = this.parse(raw);
    return bak ? { ok: true, save: bak } : { ok: false, error: '还没有可用的备份存档。' };
  }

  async clearAll(): Promise<void> { await this.store.removeItem(SAVE_KEY); await this.store.removeItem(SAVE_BACKUP_KEY); }

  exportSave(state: SaveState): SaveFileExport { return { schemaVersion: SAVE_SCHEMA_VERSION, exportedAt: this.now().toISOString(), game: '萱萱的星灵世界', save: this.clone(normalizeSave(state, this.now())) }; }

  importSave(raw: unknown): { ok: true; save: SaveState } | { ok: false; error: string } {
    let candidate: unknown = raw;
    if (candidate && typeof candidate === 'object' && 'save' in (candidate as any)) candidate = (candidate as any).save;
    if (!isSaveLike(candidate)) return { ok: false, error: '这不是有效的《萱萱的星灵世界》存档：缺少 schemaVersion 或 progress。' };
    try { return { ok: true, save: normalizeSave(candidate, this.now()) }; } catch { return { ok: false, error: '存档内容无法解析。' }; }
  }
}

/** Start a new adventure: keep parent question bank and settings, reset exploration / roster / day. */
export function beginNewJourney(prev: SaveState, now: Date = new Date()): SaveState { return resetProgressOnly(prev, now); }
export function makeCleanSave(now: Date = new Date()): SaveState { return makeDefaultSave(now); }
export { SAVE_KEY, SAVE_BACKUP_KEY };
