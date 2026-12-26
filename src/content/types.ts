/** Shared data contracts for 《萱萱的星灵世界》 M0. */
export type QuestionCategory = 'math' | 'language' | 'life';
export type QuestionSource = 'builtin' | 'parent' | 'imported' | 'generated';
export type PlayMode = 'energy' | 'strict' | 'relaxed';
export type BgmMode = 'random' | 'sequential' | 'off';
export type Operator = 'add' | 'sub' | 'mul' | 'div';

export interface QuestionVisual {
  kind: 'dots' | 'groups';
  a: number;
  b: number;
  op: '+' | '−';
}

/** QuestionRecord fields follow docs/decisions-v0.2.md §6.2. M0 uses multiple-choice records. */
export interface QuestionRecord {
  id: string;
  type: 'choice';
  category: QuestionCategory;
  skill: string;
  difficulty: 1 | 2 | 3;
  prompt: string;
  readAloud: string;
  options: string[];
  /** index into options */
  answer: number;
  hint: string;
  explain: string;
  media?: { visual?: QuestionVisual };
  constraints?: Record<string, unknown>;
  tags: string[];
  enabled: boolean;
  source: QuestionSource;
}

export interface QuestionPackFile {
  schemaVersion: 1;
  id: string;
  name: string;
  version: string;
  exportedAt?: string;
  questions: QuestionRecord[];
}

export interface ParentQuestionState {
  customQuestions: QuestionRecord[];
  /** local edits to builtin questions, keyed by builtin id */
  overrides: Record<string, Partial<QuestionRecord>>;
  deletedBuiltinIds: string[];
  /** Optional parent overrides for wild spirit & region spawn weights (0 = never appear). */
  spawnWeights?: SpawnWeightConfig;
}

export interface SpawnWeightConfig {
  /** Per-species wild spawn weight overrides, keyed by species id (0..100). */
  species: Record<string, number>;
  /** Per-zone spawn weight overrides, keyed by SpawnZoneId (0..1). */
  zones: Record<string, number>;
}

export interface OpsSettings {
  add: boolean;
  sub: boolean;
  mul: boolean;
  div: boolean;
}

export interface Settings {
  mathMax: 5 | 10 | 20 | 50 | 100;
  ops: OpsSettings;
  mode: PlayMode;
  /** Parent-set length of a daytime exploration session in minutes (default 5). */
  dayMinutes: number;
  bgmMode: BgmMode;
  /** auto = scene-themed pools; all = shuffle through every installed track (all 10 in M0) */
  bgmTheme: 'auto' | 'all';
  musicOn: boolean;
  sfxOn: boolean;
  voiceOn: boolean;
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  reduceMotion: boolean;
}

/** Legacy v1/v2 per-spirit friendship record (kept for migration and archived legacy modules). */
export interface SpiritProgress {
  met: boolean;
  friend: boolean;
  plays: number;
  wins: number;
  friendship: number;
}

export interface SaveProgress {
  /** Player avatar position on the open-world map (logical pixels) and facing. */
  player: { x: number; y: number; dir: 'down' | 'up' | 'left' | 'right' };
  /** Currently following & battling partner species id. Must exist in roster. */
  partnerId: string;
  /** Captured species roster: presence means "codex unlocked". Starter 芽芽 is always included. */
  roster: Record<string, RosterEntry>;
  /** Real-time day/night cycle. `rested` is persisted when the child goes to bed; next launch wakes into a new day. */
  day: OpenDayState;
  flags: { introSeen: boolean };
  totals: { battlesWon: number; battlesLost: number; captures: number };
}

export interface RosterEntry {
  level: number;
  xp: number;
  captures: number;
  capturedAt: string;
}

export interface OpenDayState {
  day: number;
  phase: 'day' | 'night' | 'rested';
  startedAt: number | null;
  endsAt: number | null;
}

export interface SaveState {
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  progress: SaveProgress;
  settings: Settings;
  parent: ParentQuestionState;
}

export interface SpiritDefinition {
  id: string;
  name: string;
  title: string;
  category: string;
  description: string;
  voiceIntro: string;
  /** Actor id in model-manifest.json. Defaults to the spirit id when omitted. */
  model?: string;
  pronoun?: string;
  dialogue?: Partial<SpiritDialogue>;
  vitality: number;
  basicSkill: { id: string; name: string; description: string };
  enhancedSkill: { id: string; name: string; description: string; damage: number };
  invite?: { prompt?: string; wishSlot?: number; reward?: string };
}

/** Per-spirit flavour lines. Visual/model tuning never needs these; adding a new wild spirit can override them in its JSON. */
export interface SpiritDialogue {
  chooseOpen: string;
  chooseMid: string;
  chooseLow: string;
  afterBasicFree: string;
  afterEnhancedFree: string;
  feedbackRest: string;
  inviteIntro: string;
  inviteVoice: string;
  invitePrompt: string;
  inviteSuccessDesc: string;
  replayDesc: string;
  successNewVoice: string;
  successAgainVoice: string;
  successNewTitle: string;
  successAgainTitle: string;
  friendMood: string;
}

export interface SaveFileExport {
  schemaVersion: number;
  exportedAt: string;
  game: string;
  save: SaveState;
}
