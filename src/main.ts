import Phaser from 'phaser';
import './style.css';
import './open.css';
import './open-layout.css';
import { OpenBootScene } from './open/scenes/OpenBootScene';
import { OpenWorldScene } from './open/scenes/OpenWorldScene';
import { OpenBattleScene } from './open/scenes/OpenBattleScene';
import { detectStorage, type StorageAdapter } from './app/storage';
import { SaveService, backupFileName, beginNewJourney } from './app/save';
import { AudioManager, TRACKS, type TrackDef } from './app/audio';
import { QuestionRepository, hashSeed, mulberry32 } from './app/questions';
import { mountParentCenter } from './ui/parentCenter';
import { persistBeforeExit } from './app/exit';
import { BattleQuizGate, makeParentGateQuestion, MODE_LABELS, needsLearningQuiz, type ParentGateQuestion } from './open/learning';
import { SPECIES, SPECIES_BY_ID, STARTER_SPECIES, getSpecies, speciesPortrait } from './open/registry';
import { ELEMENTS, RARITIES, SKILL_TYPES, STAT_KEYS, STAT_LABELS, skillType, statsAtLevel, xpToNext } from './open/rules';
import { BattleEngine, grantVictoryXp, type BattleEvent, type BattleSide, type CombatSkill } from './open/battleEngine';
import { dayDurationMs, prepareDayOnLaunch, applyDayDurationChange, tickDay, restAtHome, remainingMs, formatRemaining } from './open/daytime';
import { OPEN_WORLD, OPEN_START_POS, BUILDINGS, TOWN_SERVICES, regionAt } from './open/worldData';
import type { OpenSpiritDef, RarityId, SkillDef, WildSpawn, WorldNear, WorldPublicState, ElementId } from './open/types';
import { GAME_NAME, makeDefaultSave, normalizeSettings, STARTER_SPECIES_ID } from './content/defaults';
import type { SaveState, Settings } from './content/types';

type Screen = 'title' | 'explore' | 'battle';
interface BattleState {
  engine: BattleEngine; partner: OpenSpiritDef; enemy: OpenSpiritDef; spawn: WildSpawn;
  partnerEntryId: string; busy: boolean; token: number; log: string[];
  displayHp: Record<BattleSide, number>;
  quiz: BattleQuizGate; inviteReady: boolean;
  outcome: null | { type: 'won'; isNew: boolean; xpGained: number; levelsGained: number; entryLevel: number } | { type: 'lost' };
}

const $id = <T extends HTMLElement = HTMLElement>(id: string): T => { const el = document.getElementById(id); if (!el) throw new Error(`Missing #${id}`); return el as T; };
const sleep = (ms: number) => new Promise<void>(r => window.setTimeout(r, ms));
function esc(v: unknown): string { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }
function downloadText(name: string, text: string) { const blob = new Blob([text], { type: 'application/json;charset=utf-8' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1200); }
function elementBadge(id: ElementId, size: 'sm' | 'lg' = 'sm'): string { const e = ELEMENTS[id]; return `<span class="element-badge ${size === 'lg' ? 'lg' : ''}" style="background:${e.softColor};color:#17323a;border-color:${e.color}" title="${esc(e.blurb)}">${e.name}</span>`; }
function rarityChip(r: RarityId): string { const d = RARITIES[r]; return `<span class="rarity-chip" style="color:${d.color};border-color:${d.color}" title="${esc(d.blurb)}">${d.name} ${'★'.repeat(d.stars)}</span>`; }
function skillBadge(skill: SkillDef): string { const t = skillType(skill); return `<span class="skill-type-badge" data-skill-type="${t}">${SKILL_TYPES[t].label}</span>`; }
function skillKindLabel(skill: SkillDef): string {
  if (skill.category === 'attack') return `攻击 · 威力 ${skill.power}`;
  if (skill.effect?.kind === 'heal') return `恢复 · ${Math.round((skill.effect.healRatio ?? 0) * 100)}%`;
  if (skill.effect?.kind === 'debuff') return `削弱 · 对手${STAT_LABELS[skill.effect.stat ?? 'atk']}↓`;
  return `辅助 · 自己${STAT_LABELS[skill.effect?.stat ?? 'atk']}↑`;
}

class GameApp {
  private save!: SaveState; private saveService!: SaveService; private readonly repo = new QuestionRepository();
  private audio!: AudioManager; private game!: Phaser.Game;
  private screen: Screen = 'title'; private booted = false; private pendingStart: (() => void) | null = null;
  private modalOpen = false; private resting = false; private storageLabel = 'local';
  private lastTrack: TrackDef | null = null;
  private worldState: WorldPublicState | null = null; private battleState: BattleState | null = null;
  private saveChain: Promise<void> = Promise.resolve();
  private parentGate: ParentGateQuestion | undefined; private exiting = false;
  private dayInterval = 0; private lastClockKey = ''; private lastRegionId = ''; private lastPartnerSignature = '';
  private restButtonTimer = 0; private audioUnlockedOnce = false;

  async init(): Promise<void> {
    const store: StorageAdapter = await detectStorage();
    this.storageLabel = store.kind === 'indexeddb' ? 'IndexedDB（优先）' : store.kind === 'localstorage' ? 'localStorage（回退）' : '内存（当前浏览器禁用了本地存储）';
    this.saveService = new SaveService(store); const loaded = await this.saveService.load(); this.save = loaded.save;
    // On launch: a rested save wakes into a brand-new morning; a night save stays night until the child goes home & rests.
    const prep = prepareDayOnLaunch(this.save.progress, dayDurationMs(this.save.settings.dayMinutes), Date.now());
    this.audio = new AudioManager({ onTrackChange: t => { this.lastTrack = t; const el = document.getElementById('nowPlaying'); if (el && t) el.textContent = `正在播放：${t.title} · ${t.description}`; } });
    this.audio.configure(this.save.settings); this.audio.bindVisibility();
    this.setupTitleBg();
    this.createGame(); this.bindGameEvents(); this.bindUi(); this.bindGlobal();
    this.applyLayout(); this.setScreen('title'); this.refreshTitle(); this.updatePartnerHud(); this.updateClockUi();
    if (loaded.recovered) this.toast(loaded.notice ?? '已恢复最近一次备份存档。', 'warm', 5200);
    else if (prep.wokeNewDay) this.toast(`早上好！今天是第 ${this.save.progress.day.day} 天，白天到啦～`, 'good', 4200);
    if (prep.changed) void this.saveNow({ silent: true, backup: false });
    this.dayInterval = window.setInterval(() => this.tickDayTimer(), 250);
    document.addEventListener('visibilitychange', () => { if (document.hidden) void this.saveNow({ silent: true, backup: true }); });
    window.addEventListener('pagehide', () => { void this.saveNow({ silent: true, backup: true }); });
    const unlock = () => { this.audio.unlock(); this.audio.setTheme(this.themeForScreen()); window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true); };
    window.addEventListener('pointerdown', unlock, true); window.addEventListener('keydown', unlock, true);
    // QA / automated-test hooks (not exposed as normal UI). Only in-game actions are accessible; no answer/cheat UI.
    (window as any).__XX__ = {
      getState: () => ({
        screen: this.screen, modalOpen: this.modalOpen, booted: this.booted, resting: this.resting, exiting: this.exiting, hasProgress: this.hasProgress(),
        day: { ...this.save.progress.day }, partnerId: this.save.progress.partnerId, rosterCount: Object.keys(this.save.progress.roster).length, spawnWeights: this.save.parent.spawnWeights,
        world: this.worldState ? JSON.parse(JSON.stringify(this.worldState)) : null,
        battle: this.battleState ? { phase: this.battleState.engine.phase, uiPhase: this.battleState.quiz.pending ? (this.battleState.quiz.pending.accepted ? 'quiz-feedback' : this.battleState.quiz.pending.action.kind === 'invite' ? 'invite-quiz' : 'skill-quiz') : this.battleState.inviteReady ? 'invite-intro' : this.battleState.outcome ? 'result' : 'command', round: this.battleState.engine.round, busy: this.battleState.busy, cooldowns: this.battleState.engine.player.skills.map(s => s.cooldownRemaining), playerHp: this.battleState.engine.player.hp, playerMax: this.battleState.engine.player.maxHp, enemyHp: this.battleState.engine.enemy.hp, enemyMax: this.battleState.engine.enemy.maxHp, enemySpeciesId: this.battleState.enemy.id, partnerSpeciesId: this.battleState.partner.id, outcome: this.battleState.outcome, quiz: this.battleState.quiz.pending ? { prompt: this.battleState.quiz.pending.question.prompt, options: [...this.battleState.quiz.pending.question.options], answer: this.battleState.quiz.pending.question.answer, category: this.battleState.quiz.pending.question.category, source: this.battleState.quiz.pending.question.source, quizSource: this.battleState.quiz.pending.question.meta?.quizSource ?? 'generated', operator: this.battleState.quiz.pending.question.meta?.operator } : null, quizHistory: this.battleState.quiz.history.map(h => ({ ...h })) } : null,
      }),
      getSave: () => JSON.parse(JSON.stringify(this.save)),
      getCatalog: () => SPECIES.map(s => ({ id: s.id, no: s.no, name: s.name, rarity: s.rarity, element: s.element, skills: s.skills.map(k => k.name), starter: !!s.starter })),
      debug: {
        teleport: (x: number, y: number) => this.isExploreReady() ? this.worldScene().debugTeleport(x, y) : false,
        spawn: (speciesId: string, level?: number, zoneId?: 'meadow' | 'lakeside' | 'forest') => { if (!this.isExploreReady()) return null; const sp = this.worldScene().debugForceSpawn(speciesId, level, zoneId); return sp ? { ...sp } : null; },
        goToSpawn: (spawnId: string) => this.isExploreReady() ? this.worldScene().debugGoToSpawn(spawnId) : false,
        listSpawns: () => this.isExploreReady() ? this.worldScene().debugListSpawns() : [],
        setDayRemaining: (ms: number) => { if (this.save.progress.day.phase === 'day') { this.save.progress.day.startedAt = Date.now(); this.save.progress.day.endsAt = Date.now() + Math.max(0, ms); this.updateClockUi(); return true; } return false; },
        clearSpawns: () => { if (this.isExploreReady()) { const w = this.worldScene(); for (const s of w.debugListSpawns()) w.removeWild(s.id); return true; } return false; },
        nearestOpen: () => this.worldScene().getPlayerPosition(),
        worldDiagnostics: () => this.booted && (this.game.scene.isActive('OpenWorld') || this.game.scene.isPaused('OpenWorld')) ? this.worldScene().debugDiagnostics() : null,
        battleDiagnostics: () => this.battleStageActive() ? this.battleScene().debugActors() : null,
        setQuizRngSeed: (seed: string | number) => { if (this.battleState) { this.battleState.quiz.rng = mulberry32(hashSeed(seed)); return true; } return false; },
        quizHistory: () => this.battleState ? this.battleState.quiz.history.map(h => ({ ...h })) : [],
        pickZone: () => this.isExploreReady() ? this.worldScene().getSpawner().pickZone().id : null,
        pickSpecies: (zoneId: 'meadow' | 'lakeside' | 'forest') => this.isExploreReady() ? this.worldScene().getSpawner().pickSpecies(zoneId).id : null,
      },
      tracks: TRACKS.map(t => t.id),
    };
  }

  // ============================== setup ==============================
  private setupTitleBg() { const el = document.querySelector('.title-bg') as HTMLElement | null; if (el) el.style.backgroundImage = `url("${new URL('assets/pixel/world-panorama-1440x270.png', document.baseURI).href}")`; }
  private createGame() {
    this.game = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game-host', width: 480, height: 270, backgroundColor: '#0b2026', transparent: false,
      pixelArt: true, roundPixels: true, scale: { mode: Phaser.Scale.NONE, width: 480, height: 270 }, render: { pixelArt: true, antialias: false, roundPixels: true }, audio: { noAudio: true }, banner: false,
      scene: [OpenBootScene, OpenWorldScene, OpenBattleScene],
    });
  }
  private bindGameEvents() {
    this.game.events.on('open:booted', () => { this.booted = true; this.refreshTitle(); if (this.pendingStart) { const f = this.pendingStart; this.pendingStart = null; f(); } });
    this.game.events.on('open:state', (state: WorldPublicState) => { if (this.screen === 'explore') this.onWorldState(state); });
  }
  private worldScene(): OpenWorldScene { return this.game.scene.getScene('OpenWorld') as OpenWorldScene; }
  private battleScene(): OpenBattleScene { return this.game.scene.getScene('OpenBattle') as OpenBattleScene; }
  private isExploreReady(): boolean { return this.booted && this.screen === 'explore' && this.game.scene.isActive('OpenWorld'); }
  private applyLayout() {
    const app = $id('app'); const w = window.innerWidth, h = window.innerHeight; const portrait = h > w * 1.05; const compact = !portrait && h < 560;
    app.dataset.layout = portrait ? 'portrait' : 'landscape'; app.dataset.compact = compact ? 'true' : 'false';
    const stage = $id('stage'); stage.style.setProperty('--u', `${stage.clientWidth / 480}px`);
    // Portrait exploration uses the spare vertical space as real world view, not a stretched 16:9 image.
    // Battles retain their authored 480x270 stage; scene cameras resize with Phaser's scale manager.
    const viewport = $id('viewport');
    const host = $id('game-host');
    if (this.screen === 'battle') { const width = Math.min(viewport.clientWidth, viewport.clientHeight * 16 / 9); host.style.width = `${width}px`; host.style.height = `${width * 9 / 16}px`; }
    else { host.style.width = '100%'; host.style.height = '100%'; }
    const canvasHeight = this.screen === 'explore' ? Math.round(480 * viewport.clientHeight / Math.max(1, viewport.clientWidth)) : 270;
    if (this.game && (this.game.scale.width !== 480 || this.game.scale.height !== canvasHeight)) this.game.scale.resize(480, canvasHeight);
    this.audio?.configure(this.save.settings);
  }
  private setScreen(screen: Screen) {
    this.screen = screen; $id('app').dataset.screen = screen; document.body.dataset.screen = screen;
    $id('title-screen').hidden = screen !== 'title';
    $id('hud-explore').hidden = screen !== 'explore'; $id('explore-deck').hidden = screen !== 'explore';
    $id('hud-battle').hidden = screen !== 'battle'; $id('battle-panel').hidden = screen !== 'battle';
    $id('night-overlay').hidden = !(screen === 'explore' && this.save?.progress.day.phase === 'night');
    this.applyLayout();
  }
  private themeForScreen(): string { if (this.screen === 'battle') return 'friendship'; if (this.screen === 'explore') return this.themeForRegion(regionAt(this.save.progress.player.x, this.save.progress.player.y).id); return 'journey'; }
  private themeForRegion(regionId: string): string { return regionId === 'forest' ? 'startower' : 'meadow'; }

  // ============================== title ==============================
  private hasProgress(): boolean { const p = this.save.progress; return p.flags.introSeen || p.day.phase !== 'day' || Object.keys(p.roster).length > 1 || p.totals.battlesWon > 0 || p.totals.captures > 0 || p.day.day > 1 || p.player.x !== OPEN_START_POS.x || p.player.y !== OPEN_START_POS.y || p.partnerId !== STARTER_SPECIES_ID; }
  private refreshTitle() {
    const has = this.hasProgress(); const primary = $id<HTMLButtonElement>('btnTitlePrimary'); const restart = $id<HTMLButtonElement>('btnTitleRestart');
    primary.textContent = !this.booted ? '正在准备星芽原野…' : has ? '继续冒险' : '开始冒险'; primary.disabled = !this.booted; restart.hidden = !has;
    const p = this.save.progress; const region = regionAt(p.player.x, p.player.y);
    $id('titleSaveNote').textContent = has ? `上次在：${region.name} · 第 ${p.day.day} 天 · 已捕获 ${Object.keys(p.roster).length} / ${SPECIES.length} 种星灵` : '新的开放世界冒险正在等你 · 和芽芽一起出发吧';
  }
  private bindUi() {
    let goingHome = false;
    $id('btnTitlePrimary').addEventListener('click', () => { this.audio.unlock(); this.audio.sfx('click'); const act = () => { if (this.hasProgress()) void this.enterExplore(false); else void this.enterExplore(true); }; if (!this.booted) this.pendingStart = act; else act(); });
    $id('btnTitleRestart').addEventListener('click', () => { this.audio.unlock(); this.audio.sfx('click'); this.openConfirmRestart(); });
    $id('btnTitleParent').addEventListener('click', () => { this.audio.unlock(); this.audio.sfx('click'); this.openParentGate(); });
    $id('btnHudPause').addEventListener('click', () => { this.audio.clickSound('click'); this.openPauseMenu(); });
    $id('btnHudSound').addEventListener('click', () => this.toggleMusic());
    $id('btnBattlePause').addEventListener('click', () => this.openBattlePause());
    $id('exploreCta').addEventListener('click', () => { this.onExploreAction(); });
    $id('btnCodex').addEventListener('click', () => { this.audio.clickSound('open'); this.openCodex(); });
    $id('btnSpirit').addEventListener('click', () => { this.audio.clickSound('open'); this.openPartnerModal(); });
    $id('btnGoHome').addEventListener('click', () => {
      if (goingHome || !this.isExploreReady() || this.modalOpen || this.resting || this.exiting) return;
      goingHome = true;
      try {
        const arrival = this.worldScene().goHome();
        this.save.progress.player.x = arrival.x; this.save.progress.player.y = arrival.y;
        void this.saveNow({ silent: true }).finally(() => { goingHome = false; });
        if (this.save.progress.day.phase === 'night') this.openRestConfirm();
        else this.toast('到家啦～这是我们的家。', 'info', 2800);
      } catch (error) { goingHome = false; console.error(error); }
    });
    $id('btnRestReopen').addEventListener('click', () => { window.location.reload(); });
    window.addEventListener('blur', () => { if (this.isExploreReady()) this.worldScene().stopNavigation(); });
  }
  private bindGlobal() {
    window.addEventListener('resize', () => this.applyLayout()); window.addEventListener('orientationchange', () => window.setTimeout(() => this.applyLayout(), 120));
    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase(); const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && this.modalOpen) { const title = this.modalPanel().querySelector('h2')?.textContent ?? ''; if (/暂停|声音与音乐|家长中心|重新开始|休息/.test(title) && !this.modalPanel().querySelector('#pc-root') && !this.modalPanel().querySelector('.codex-grid') && !this.modalPanel().querySelector('.partner-list')) this.closeModal(); return; }
      if (this.screen === 'explore' && !this.modalOpen && !this.resting && !this.exiting && [' ', 'e', 'enter'].includes(k)) { e.preventDefault(); this.onExploreAction(); }
    });
  }
  private openConfirmRestart() {
    this.openModal(`<div class="modal-head"><div><h2>重新开始新的冒险？</h2><p class="modal-sub">会回到晨风镇，只带着初始伙伴芽芽重新出发。</p></div><button class="modal-close" data-action="close" type="button" aria-label="关闭">×</button></div>
      <p>已捕获的星灵、图鉴与白天记录会重新开始；家长设置、题库与备份都会保留。</p><div class="modal-actions"><button class="px-btn" type="button" data-action="confirm-restart">重新开始</button><button class="px-btn cool" type="button" data-action="close">取消</button></div>`);
    this.modalPanel().querySelector('[data-action="confirm-restart"]')?.addEventListener('click', async () => { this.closeModal(); await this.enterExplore(true); });
  }

  // ============================== explore ==============================
  private async enterExplore(fresh: boolean) {
    if (!this.booted) { this.pendingStart = () => { void this.enterExplore(fresh); }; return; }
    if (fresh) { this.save = beginNewJourney(this.save, new Date()); await this.saveNow({ silent: true }); }
    this.audio.unlock(); this.closeModal(); this.resting = false; $id('rest-overlay').hidden = true;
    const now = Date.now(); const p = this.save.progress;
    if (p.day.phase === 'rested') prepareDayOnLaunch(p, dayDurationMs(this.save.settings.dayMinutes), now);
    else if (p.day.phase === 'day') { p.day.startedAt = now; p.day.endsAt = now + dayDurationMs(this.save.settings.dayMinutes); }
    // Ensure a valid partner in the roster (starter always exists)
    if (!p.roster[p.partnerId]) p.partnerId = STARTER_SPECIES_ID;
    this.setScreen('explore'); this.worldState = null; this.battleState = null; this.lastRegionId = ''; this.lastClockKey = '';
    this.game.scene.stop('OpenBattle'); this.game.scene.stop('OpenWorld');
    this.game.scene.start('OpenWorld', { x: p.player.x, y: p.player.y, dir: p.player.dir, partnerId: p.partnerId, dayPhase: p.day.phase === 'night' ? 'night' : 'day', spawnWeights: this.save.parent.spawnWeights });
    this.updatePartnerHud(); this.updateClockUi(); this.updateExploreHudFromSaved();
    this.audio.setTheme(p.day.phase === 'night' ? 'startower' : this.themeForRegion(regionAt(p.player.x, p.player.y).id));
    if (p.day.phase === 'night') { this.toast('夜深了，星灵们都回家了。回晨风镇的家休息吧。', 'info', 4200); }
    else if (!p.flags.introSeen) {
      p.flags.introSeen = true; void this.saveNow({ silent: true });
      const line = '白天到啦！点击地图或轻触地面，萱萱就会自动走过去。星灵们会随机出现在原野和森林里，去认识新朋友吧！'; this.toast(line, 'info', 4800); this.audio.speak(line);
    }
    void this.saveNow({ silent: true });
  }
  private updateExploreHudFromSaved() {
    const p = this.save.progress; const region = regionAt(p.player.x, p.player.y); const r = regionAt(p.player.x, p.player.y);
    $id('locKicker').textContent = region.kicker; $id('locName').textContent = region.name; $id('worldSub').textContent = region.subtitle; $id('portraitLocName').textContent = region.name; $id('portraitObjective').textContent = p.day.phase === 'night' ? '夜晚了，星灵都回家啦。回晨风镇的家休息吧。' : '自由探索 · 星灵会随机出现在原野和森林里';
    $id('bubble').hidden = true; $id('exploreCtaLabel').textContent = p.day.phase === 'night' ? '快回家休息吧' : '四处探索'; $id('exploreHint').textContent = p.day.phase === 'night' ? '夜晚：星灵们回家了，走回晨风镇的家吧' : '点击地图 / 轻触地面，自动走过去'; $id('exploreCta').classList.add('cta-idle'); void r;
  }
  private onWorldState(state: WorldPublicState) {
    this.worldState = state; const p = this.save.progress;
    p.player.x = state.x; p.player.y = state.y; p.player.dir = state.dir as any;
    const region = regionAt(state.x, state.y);
    $id('locKicker').textContent = region.kicker; $id('locName').textContent = region.name; $id('worldSub').textContent = region.subtitle; $id('portraitLocName').textContent = region.name;
    if (state.regionId !== this.lastRegionId) { this.lastRegionId = state.regionId; if (!this.resting && p.day.phase === 'day') this.audio.setTheme(this.themeForRegion(state.regionId)); }
    const night = p.day.phase === 'night'; const bubble = $id('bubble'); const cta = $id('exploreCta'); const near = state.near;
    if (near) {
      cta.classList.remove('cta-idle');
      bubble.hidden = false; if (state.bubble) { bubble.style.left = `${state.bubble.leftPct}%`; bubble.style.top = `${state.bubble.topPct}%`; }
      if (near.kind === 'wild' && near.rarity) {
        $id('bubbleSpeaker').textContent = near.name; const r = RARITIES[near.rarity]; $id('bubbleTag').textContent = `${r.name} ${'★'.repeat(r.stars)} · Lv.${near.level}`; $id('bubbleTag').style.color = r.color;
        $id('bubbleText').textContent = '想和你切磋一场！'; $id('exploreCtaLabel').textContent = `和${near.name}切磋`; $id('exploreHint').textContent = '按空格 / E，或点上面的按钮';
      } else if (near.kind === 'home') {
        const b = BUILDINGS[0]; $id('bubbleSpeaker').textContent = '我们的家'; $id('bubbleTag').textContent = night ? '夜晚 · 该休息啦' : '温暖的小屋'; $id('bubbleTag').style.color = night ? '#ffe58c' : '#bfe7e0'; $id('bubbleText').textContent = night ? '夜深了，回家休息吧。' : '白天可以随时回来看看，晚上要回家休息哦。'; $id('exploreCtaLabel').textContent = night ? '回家休息' : '看看我们的家'; $id('exploreHint').textContent = '按空格 / E 或点大按钮'; void b;
      } else if (near.kind === 'building' && near.buildingId) {
        const svc = TOWN_SERVICES[near.buildingId as 'shop' | 'clinic']; $id('bubbleSpeaker').textContent = svc.name; $id('bubbleTag').textContent = '以后会开放哦'; $id('bubbleTag').style.color = '#ffe58c'; $id('bubbleText').textContent = svc.exterior; $id('exploreCtaLabel').textContent = `看看${near.name}`; $id('exploreHint').textContent = '按空格 / E，或点上面的按钮';
      }
    } else {
      bubble.hidden = true; cta.classList.add('cta-idle');
      $id('exploreCtaLabel').textContent = night ? '快回家休息吧' : '四处探索';
      $id('exploreHint').textContent = night ? '夜晚：星灵们都回家了，回晨风镇的家休息吧' : '点击地图 / 轻触地面，自动走过去';
    }
    $id('portraitObjective').textContent = night ? '夜晚了，星灵都回家啦。回晨风镇的家休息吧。' : (near?.kind === 'wild' ? `发现野生的${near.name}！点大按钮和它切磋吧` : '自由探索 · 星灵会随机出现在原野和森林里');
    $id('portraitLocName').textContent = region.name;
    this.positionToasts();
    this.updateClockUi();
  }
  private onExploreAction() {
    if (!this.isExploreReady() || this.modalOpen || this.resting) return; this.audio.unlock();
    const near = this.worldScene().getNear(); const night = this.save.progress.day.phase === 'night';
    if (!near) { this.audio.sfx('click'); this.toast(night ? '先回晨风镇的家休息吧～' : '走近星灵朋友或房子，再按大按钮吧～', 'info', 1900); return; }
    if (near.kind === 'wild') { this.startBattle(near.spawn); return; }
    if (near.kind === 'home') {
      if (night) { this.openRestConfirm(); return; }
      this.audio.sfx('leaf'); const line = '这是我们的家。白天先出去探索，晚上再回家休息吧～'; this.toast(line, 'info', 2800); this.audio.speak(line); return;
    }
    this.audio.sfx('open'); this.openTownService(near.buildingId as 'shop' | 'clinic');
  }
  /** Extension hook for future town services. This round only the exteriors exist; clicking shows a gentle "coming soon" message. */
  private openTownService(serviceId: 'shop' | 'clinic') {
    const svc = TOWN_SERVICES[serviceId]; if (!svc) return;
    if (!svc.available) { this.toast(svc.placeholder, 'info', 3400); this.audio.speak(svc.exterior + ' ' + svc.placeholder); return; }
    // future: open shop / clinic UI here
  }
  private openRestConfirm() {
    if (this.modalOpen) return; this.audio.clickSound('open');
    this.openModal(`<div class="modal-head"><div><h2>要回家休息了吗？</h2><p class="modal-sub">夜深了，星灵们都回家睡觉啦。</p></div><button class="modal-close" data-action="close" type="button" aria-label="关闭">×</button></div>
      <p>晚安以后，今天的冒险就结束啦。下次打开游戏，会是一个阳光暖暖的新白天，还有新的星灵等着你。</p><div class="modal-actions"><button class="px-btn primary" type="button" data-action="confirm-rest">晚安，去睡觉啦</button><button class="px-btn cool" type="button" data-action="close">再待一会儿</button></div>`);
    this.modalPanel().querySelector('[data-action="confirm-rest"]')?.addEventListener('click', () => { this.closeModal(); void this.goToSleep(); });
  }
  private async goToSleep() {
    if (this.save.progress.day.phase !== 'night') return;
    const endedDay = this.save.progress.day.day; restAtHome(this.save.progress.day); this.resting = true;
    this.updateWorldLock(); this.audio.endSession();
    const overlay = $id('rest-overlay'); overlay.hidden = false; $id('restTitle').textContent = '晚安，萱萱。'; $id('restText').innerHTML = `第 ${endedDay} 天结束啦。今天捕获了 <b>${Object.keys(this.save.progress.roster).length}</b> 种星灵朋友。<br>好好睡一觉，明天太阳升起时，又是一个新的白天。`;
    $id('restSub').textContent = '正在关闭游戏…如果页面没有自动关闭，请手动关闭标签页或浏览器。'; const reopen = $id<HTMLButtonElement>('btnRestReopen'); reopen.hidden = true;
    window.clearTimeout(this.restButtonTimer);
    // Persist rested BEFORE attempting to close the page, including on slow IndexedDB devices.
    await this.saveNow({ silent: true, backup: true });
    // Best effort auto-exit: browsers only allow closing script-opened tabs / installed PWA windows; otherwise show a gentle fallback.
    window.setTimeout(() => { try { window.close(); } catch { /* ignore */ } }, 500);
    this.restButtonTimer = window.setTimeout(() => { if (this.resting) { $id('restSub').textContent = '页面没有自动关闭（浏览器安全限制）。可以手动关闭标签页；下次打开时就是新的一天。'; reopen.hidden = false; } }, 1500);
  }
  private openBattlePause() {
    if (!this.battleState) return; const bs = this.battleState; if (bs.busy) { this.toast('等这一回合结束，就可以暂停啦～', 'info', 1500); return; }
    this.openPauseMenu();
  }

  // ============================== day / night clock ==============================
  private tickDayTimer() {
    if (this.resting || this.exiting) return; if (this.screen === 'title') return; const p = this.save.progress; const now = Date.now();
    if (p.day.phase === 'day') { const res = tickDay(p.day, now); if (res === 'nightfall') { this.onNightfall(); } }
    this.updateClockUi();
  }
  private onNightfall() {
    this.worldState = null;
    try { this.worldScene().setDayPhase('night'); } catch { /* scene may not exist yet */ }
    this.setScreen(this.screen); // refresh night overlay
    const line = '夜幕降临啦，星灵们都回家休息了。我们回晨风镇的家吧！';
    if (this.screen === 'explore') { this.toast(line, 'info', 5200); this.audio.speak(line); }
    this.audio.sfx('bell'); void this.saveNow({ silent: true });
    this.updateClockUi(); if (this.screen === 'explore') this.updateExploreHudFromSaved();
  }
  private updateClockUi() {
    const d = this.save.progress.day; const phase = d.phase === 'night' ? 'night' : d.phase; const night = d.phase === 'night';
    const duration = dayDurationMs(this.save.settings.dayMinutes); const rem = remainingMs(d, Date.now());
    const clock = night ? '00:00' : formatRemaining(rem);
    const key = `${d.day}|${d.phase}|${clock}|${this.screen}`; if (key === this.lastClockKey) return; this.lastClockKey = key;
    $id('app').dataset.phase = night ? 'night' : 'day';
    $id('dayPhaseText').textContent = night ? '夜晚' : '白天'; $id('dayIcon').textContent = night ? '🌙' : '☀'; $id('dayNumber').textContent = `第 ${d.day} 天`; $id('dayTimer').textContent = clock;
    $id('dayBarFill').style.width = `${night ? 0 : Math.max(0, Math.min(100, (rem / duration) * 100))}%`;
    $id('portraitClock').textContent = `${night ? '🌙 夜晚' : '☀ 白天'} · 第 ${d.day} 天 · ${clock}`;
    const overlay = $id('night-overlay'); overlay.hidden = !(this.screen === 'explore' && night && !this.resting);
  }

  // ============================== partner & HUD ==============================
  private partnerEntry() { const p = this.save.progress; return p.roster[p.partnerId] ?? p.roster[STARTER_SPECIES_ID]; }
  private updatePartnerHud() {
    const p = this.save.progress; const species = SPECIES_BY_ID[p.partnerId] ?? STARTER_SPECIES; const entry = this.partnerEntry(); const level = entry?.level ?? 1;
    const sig = `${species.id}|${level}|${p.partnerId}`; if (sig === this.lastPartnerSignature) return; this.lastPartnerSignature = sig;
    const portrait = speciesPortrait(species); const avatar = $id<HTMLImageElement>('partnerAvatar'); if (avatar) { avatar.src = portrait; avatar.alt = species.name; } const pico = $id<HTMLImageElement>('portraitPartnerIcon'); if (pico) { pico.src = portrait; pico.alt = species.name; }
    $id('partnerName').textContent = species.name; $id('partnerMeta').textContent = `${ELEMENTS[species.element].name} · ${RARITIES[species.rarity].name} · Lv.${level}`; $id('partnerChip').dataset.element = species.element;
    const c = $id('partnerChip'); c.style.setProperty('--el', ELEMENTS[species.element].color); c.style.setProperty('--el-soft', ELEMENTS[species.element].softColor);
  }
  setPartner(speciesId: string): boolean {
    const p = this.save.progress; if (!p.roster[speciesId] || !SPECIES_BY_ID[speciesId]) return false;
    if (p.partnerId === speciesId) return true; p.partnerId = speciesId;
    if (this.booted && (this.game.scene.isActive('OpenWorld') || this.game.scene.isPaused('OpenWorld'))) { this.worldScene().setPartner(speciesId); }
    this.updatePartnerHud(); void this.saveNow({ silent: true }); this.audio.sfx('star'); this.toast(`${SPECIES_BY_ID[speciesId].name}成为你的跟随伙伴啦！`, 'good', 2400); return true;
  }
  private toggleMusic() { this.audio.unlock(); const s = this.save.settings; s.musicOn = !s.musicOn; if (s.musicOn && s.bgmMode === 'off') s.bgmMode = 'random'; this.audio.configure(s); void this.saveNow({ silent: true }); this.toast(s.musicOn ? '音乐已打开。' : '音乐已静音。', 'info', 1500); }

  // ============================== battle ==============================
  private startBattle(spawn: WildSpawn) {
    if (this.screen !== 'explore' || this.modalOpen) return; const p = this.save.progress; const partner = SPECIES_BY_ID[p.partnerId] ?? STARTER_SPECIES; const entry = p.roster[partner.id] ?? p.roster[STARTER_SPECIES_ID]; const enemy = SPECIES_BY_ID[spawn.speciesId]; if (!enemy) return;
    if (!this.worldState) return; p.player.x = this.worldState.x; p.player.y = this.worldState.y; p.player.dir = this.worldState.dir as any;
    this.audio.unlock(); this.audio.sfx('open'); try { this.audio.stopSpeaking(); } catch { /* ignore */ }
    if (this.game.scene.isActive('OpenWorld')) this.game.scene.pause('OpenWorld');
    const engine = new BattleEngine(partner, entry.level, enemy, spawn.level, { seed: `${Date.now()}-${spawn.id}-${Math.random()}` });
    this.battleState = { engine, partner, enemy, spawn: { ...spawn }, partnerEntryId: partner.id, busy: false, token: 0, quiz: new BattleQuizGate(this.repo, () => this.save.parent), inviteReady: false, displayHp: { player: engine.player.hp, enemy: engine.enemy.hp }, log: [`野生的${enemy.name}（Lv.${spawn.level}）出现了！`, `${partner.name}，准备好和它交朋友了吗？`], outcome: null };
    this.setScreen('battle'); $id('toast-root').innerHTML = ''; this.audio.setTheme('friendship');
    this.game.scene.stop('OpenBattle'); this.game.scene.start('OpenBattle', { enemySpeciesId: enemy.id, partnerSpeciesId: partner.id, reduceMotion: this.save.settings.reduceMotion });
    this.updateBattleHud(); this.renderBattleCommand(); void this.saveNow({ silent: true });
    const intro = enemy.intro ?? `${enemy.name}好奇地看着你。`; const token = ++this.battleState.token;
    window.setTimeout(() => { if (this.battleState && this.battleState.token === token && this.screen === 'battle' && !this.modalOpen) this.audio.speak(`${enemy.name}出现了。${intro}`, { rate: 0.9 }); }, 420);
  }
  private updateBattleHud() {
    const bs = this.battleState; if (!bs) return; const e = bs.engine; const setCard = (prefix: 'enemy' | 'partner', c: typeof e.player) => {
      const nameEl = $id(prefix === 'enemy' ? 'enemyName' : 'partnerNameBattle'); if (nameEl) nameEl.textContent = c.name;
      const rar = RARITIES[c.rarity]; const rarityEl = $id(prefix === 'enemy' ? 'enemyRarity' : 'partnerRarity'); rarityEl.textContent = `${rar.name} ${'★'.repeat(rar.stars)}`; rarityEl.style.color = rar.color; rarityEl.style.borderColor = rar.color;
      $id(prefix === 'enemy' ? 'enemyLevel' : 'partnerLevel').textContent = `Lv.${c.level}`;
      const el = ELEMENTS[c.element]; const badge = $id(prefix === 'enemy' ? 'enemyElement' : 'partnerElement'); badge.textContent = el.name; badge.style.background = el.softColor; badge.style.color = '#16313a'; badge.style.borderColor = el.color;
      const hp = bs.displayHp[c.side];
      const fill = $id(prefix === 'enemy' ? 'enemyHpFill' : 'partnerHpFill'); const pct = Math.max(0, Math.min(100, (hp / c.maxHp) * 100)); fill.style.width = `${pct}%`; fill.classList.toggle('low', pct <= 28); fill.classList.toggle('mid', pct > 28 && pct <= 55);
      $id(prefix === 'enemy' ? 'enemyHpText' : 'partnerHpText').textContent = `${hp} / ${c.maxHp}`;
      const chips: string[] = []; const statLabels: Record<string, string> = { atk: '攻击', def: '防御', spd: '速度' };
      for (const st of ['atk', 'def', 'spd'] as const) { const m = c.mods[st]; if (m.turns > 0 && m.stages !== 0) chips.push(`<span class="status-chip ${m.stages > 0 ? 'up' : 'down'}">${statLabels[st]}${m.stages > 0 ? '↑' : '↓'} ${m.turns}</span>`); }
      const box = $id(prefix === 'enemy' ? 'enemyStatus' : 'partnerStatus'); if (box) { box.innerHTML = chips.join(''); box.hidden = chips.length === 0; }
    };
    setCard('enemy', e.enemy); setCard('partner', e.player);
    $id('battleRoundChip').textContent = `第 ${e.round} 回合`;
    const entry = bs.partnerEntryId === this.save.progress.partnerId ? this.partnerEntry() : this.save.progress.roster[bs.partnerEntryId]; if (entry) $id('partnerXpText').textContent = `XP ${entry.xp}/${xpToNext(entry.level)}`;
    const pb = $id('btnBattlePause') as HTMLButtonElement | null; if (pb) pb.disabled = false;
  }
  private renderBattleCommand() {
    const bs = this.battleState; if (!bs) return; const e = bs.engine; const round = e.round;
    const buttons = e.player.skills.map((skill, index) => {
      const ready = skill.cooldownRemaining <= 0; const el = ELEMENTS[skill.element]; const t = skillType(skill);
      return `<button class="skill-btn ${ready ? '' : 'cooling'} ${skill.category === 'attack' ? 'is-attack' : 'is-status'}" type="button" data-bs-skill="${index}" data-skill-type="${t}" ${ready ? '' : 'disabled'}>
        <div class="skill-head">${skillBadge(skill)}<span class="element-badge" style="background:${el.softColor};color:#17323a;border-color:${el.color}">${el.name}</span><span class="skill-name">${esc(skill.name)}</span>${ready ? '' : `<span class="skill-cd">冷却 ${skill.cooldownRemaining} 回合</span>`}</div>
        <div class="skill-meta">${esc(skillKindLabel(skill))}${skill.cooldown > 0 ? ` · 冷却 ${skill.cooldown} 回合` : ' · 随时可用'}</div>
        <div class="skill-desc">${esc(skill.description)}</div><div class="skill-learning">${needsLearningQuiz(this.save.settings.mode, skill) ? '✦ 先答一道星能题' : '直接出招 · 免答题'}</div>
      </button>`;
    }).join('');
    const log = bs.log.slice(-3).map((l, i, arr) => `<span class="${i === arr.length - 1 ? 'latest' : ''}">${esc(l)}</span>`).join('');
    $id('battle-panel').innerHTML = `<div class="battle-topline"><span class="bt-round">第 ${round} 回合</span><span class="bt-mode">${MODE_LABELS[this.save.settings.mode]}</span><span class="bt-hint">轮到${esc(bs.partner.name)}啦！选择一个技能</span><span class="bt-type-hint">叶 → 露 → 焰 → 叶 · 星中性</span></div>
      <div class="battle-log" id="battleLog" aria-live="polite">${log}</div>
      <div class="skill-grid">${buttons}</div>`;
    this.bindBattleSkillButtons();
    $id('battle-panel').scrollTop = 0;
  }
  private bindBattleSkillButtons() { $id('battle-panel').querySelectorAll<HTMLButtonElement>('[data-bs-skill]').forEach(btn => btn.addEventListener('click', () => { this.onBattleSkillClick(Number(btn.dataset.bsSkill)); })); }
  private onBattleSkillClick(index: number) {
    const bs = this.battleState; if (!bs || this.screen !== 'battle' || this.modalOpen || bs.busy || bs.outcome || bs.quiz.pending) return; const e = bs.engine; if (e.phase !== 'command') return;
    const s = e.player.skills[index]; if (!s) return; if (s.cooldownRemaining > 0) { this.audio.sfx('wrong'); this.toast(`「${s.name}」还要休息 ${s.cooldownRemaining} 回合哦`, 'info', 1700); return; }
    this.audio.unlock(); this.audio.sfx('click');
    if (bs.quiz.requestSkill(s, index, this.save.settings, `${Date.now()}:${Math.random()}:${e.round}:${index}`)) this.renderBattleQuiz(bs);
    else void this.playBattleRound(index);
  }
  private renderBattleQuiz(bs: BattleState) {
    const pending = bs.quiz.pending; if (!pending) return; const q = pending.question;
    const invite = pending.action.kind === 'invite';
    const label = invite ? `邀请${bs.enemy.name} · 默契问答` : `为「${bs.engine.player.skills[(pending.action as { index: number }).index].name}」补充星能`;
    $id('battle-panel').innerHTML = `<div class="learning-quiz" data-quiz-kind="${pending.action.kind}"><div class="quiz-heading"><div><span class="bt-mode">${MODE_LABELS[this.save.settings.mode]}</span><h2>${esc(label)}</h2></div><button class="px-btn cool" id="quizRead" type="button" aria-label="读题">🔊 读题</button></div>
      <p class="quiz-rule">${invite ? '切磋成功啦！答对一道默契题，就能成为朋友。' : '答错也没关系，不扣血、不消耗回合。'}</p>
      <div class="quiz-equation" id="quizPrompt">${esc(q.prompt)}</div>
      <div class="quiz-options">${q.options.map((o, i) => `<button class="quiz-option" type="button" data-quiz-option="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="quiz-feedback" id="quizFeedback" aria-live="polite">数一数，点选你想到的答案吧～</div>
      ${invite ? '' : '<button class="px-btn small cool" type="button" id="quizCancel">返回选技能</button>'}</div>`;
    $id('quizRead').addEventListener('click', () => { this.audio.unlock(); this.audio.speak(q.readAloud || q.prompt); });
    document.getElementById('quizCancel')?.addEventListener('click', () => { if (bs.busy || this.modalOpen) return; bs.quiz.pending = null; this.audio.stopSpeaking(); this.renderBattleCommand(); });
    $id('battle-panel').querySelectorAll<HTMLButtonElement>('[data-quiz-option]').forEach(btn => btn.addEventListener('click', () => { void this.answerBattleQuiz(bs, Number(btn.dataset.quizOption)); }));
    this.audio.speak(q.readAloud || q.prompt);
    $id('battle-panel').scrollTop = 0;
  }
  private async answerBattleQuiz(bs: BattleState, index: number) {
    if (this.battleState !== bs || this.modalOpen || bs.busy || this.screen !== 'battle') return;
    const q = bs.quiz.pending?.question; if (!q) return; const result = bs.quiz.answer(index);
    if (result === 'ignored') return;
    const feedback = $id('quizFeedback'); this.audio.unlock();
    if (result === 'wrong') { feedback.textContent = `再想一想～没关系，我们一起数一数。${q.hint}`; feedback.className = 'quiz-feedback gentle'; this.audio.sfx('wrong'); this.audio.speak(`再想一想，没关系。${q.hint}`); return; }
    bs.busy = true; feedback.textContent = `✦ 真棒！星能充满啦！${q.explain}`; feedback.className = 'quiz-feedback correct';
    $id('battle-panel').querySelectorAll<HTMLButtonElement>('button').forEach(b => { b.disabled = true; });
    this.audio.sfx('correct'); this.audio.speak('真棒！星能充满啦！');
    await sleep(this.save.settings.reduceMotion ? 350 : 650);
    if (this.battleState !== bs || this.screen !== 'battle') return;
    const action = bs.quiz.takeAccepted(); bs.busy = false;
    if (action?.kind === 'skill') { this.renderBattleCommand(); await this.playBattleRound(action.index); }
    else if (action?.kind === 'invite') { bs.inviteReady = false; await this.completeVictory(bs); }
  }
  private renderInvite(bs: BattleState) {
    bs.inviteReady = true;
    $id('battle-panel').innerHTML = `<div class="invite-prompt"><span class="result-kicker">✦ 切磋成功 ✦</span><h2>${esc(bs.enemy.name)}想和你做朋友！</h2><p>一起答一道温柔的默契题，就能邀请它成为星灵伙伴。答错可以继续试，不会丢失这场胜利。</p><button class="px-btn primary" type="button" id="btnInvite">邀请${esc(bs.enemy.name)} · 默契问答</button></div>`;
    $id('btnInvite').addEventListener('click', () => { if (this.modalOpen || bs.busy || bs.quiz.pending) return; bs.quiz.requestInvite(this.save.settings, `invite:${bs.spawn.id}:${Date.now()}`); this.renderBattleQuiz(bs); });
    $id('battle-panel').scrollTop = 0;
  }
  private async playBattleRound(index: number) {
    const bs = this.battleState; if (!bs || bs.busy) return; const e = bs.engine; const token = ++bs.token; bs.busy = true;
    $id('battle-panel').querySelectorAll<HTMLButtonElement>('[data-bs-skill]').forEach(b => { b.disabled = true; });
    $id('battle-panel').classList.add('resolving');
    let events: BattleEvent[]; try { events = e.playerUseSkill(index); } catch (err) { console.warn(err); bs.busy = false; $id('battle-panel').classList.remove('resolving'); if (e.phase === 'command') this.renderBattleCommand(); return; }
    await sleep(120); // let the battle stage finish launching if the child tapped very quickly
    for (const ev of events) {
      if (this.battleState !== bs || token !== bs.token || this.screen !== 'battle') return;
      await this.playBattleEventVisual(ev, bs);
    }
    if (this.battleState !== bs || token !== bs.token) return;
    bs.busy = false; $id('battle-panel').classList.remove('resolving'); this.updateBattleHud();
    if (e.phase === 'command') { this.renderBattleCommand(); return; }
    await this.finishBattle(bs);
  }
  private actorName(bs: BattleState, side: BattleSide): string { return side === 'player' ? bs.engine.player.name : bs.engine.enemy.name; }
  private pushBattleLog(bs: BattleState, text: string) { bs.log.push(text); if (bs.log.length > 40) bs.log.shift(); const box = document.getElementById('battleLog'); if (box) { const span = document.createElement('span'); span.className = 'latest'; box.querySelectorAll('span').forEach(s => s.classList.remove('latest')); span.textContent = text; box.appendChild(span); while (box.children.length > 3) box.firstElementChild?.remove(); } }
  private battleStageActive(): boolean { return this.screen === 'battle' && this.game.scene.isActive('OpenBattle'); }
  private async playBattleEventVisual(ev: BattleEvent, bs: BattleState): Promise<void> {
    const e = bs.engine; const sceneOk = () => this.battleStageActive() && this.battleState === bs;
    if (ev.type === 'use-skill') {
      const nm = this.actorName(bs, ev.side); this.pushBattleLog(bs, `✦ ${nm}使出了「${ev.skillName}」！`); this.updateBattleHud();
      if (sceneOk()) await this.battleScene().playUseSkill(ev.side, ev.element, ev.category, ev.effectKind); else await sleep(230);
    } else if (ev.type === 'damage') {
      bs.displayHp[ev.target] = ev.hpAfter;
      const target = this.actorName(bs, ev.target); const extra = ev.effectivenessLabel ? `，${ev.effectivenessLabel}` : ''; this.pushBattleLog(bs, `${target}受到了 ${ev.amount} 点伤害${extra}。（生命 ${ev.hpAfter}/${ev.maxHp}）`); this.updateBattleHud();
      if (sceneOk()) await this.battleScene().playDamage(ev.source, ev.target, ev.amount, ev.element, ev.effectiveness); else await sleep(560);
    } else if (ev.type === 'heal') {
      bs.displayHp[ev.target] = ev.hpAfter;
      const target = this.actorName(bs, ev.target); this.pushBattleLog(bs, ev.amount > 0 ? `${target}恢复了 ${ev.amount} 点生命，好舒服呀～` : `${target}的生命已经满满的啦。`); this.updateBattleHud();
      if (sceneOk()) await this.battleScene().playHeal(ev.target, ev.amount); else await sleep(380);
    } else if (ev.type === 'stat') {
      const target = this.actorName(bs, ev.target); const statName = ev.stat === 'atk' ? '攻击' : ev.stat === 'def' ? '防御' : '速度';
      const verb = ev.delta > 0 ? `提高了 ${ev.delta} 级` : ev.delta < 0 ? `降低了 ${Math.abs(ev.delta)} 级` : '已经到极限啦'; this.pushBattleLog(bs, `${target}的${statName}${verb}！`); this.updateBattleHud();
      if (sceneOk()) await this.battleScene().playStat(ev.target, ev.stat, ev.delta, ev.stages); else await sleep(350);
    } else if (ev.type === 'faint') {
      this.pushBattleLog(bs, `${this.actorName(bs, ev.side)}累得倒下了…`); this.updateBattleHud();
      if (sceneOk()) await this.battleScene().playFaint(ev.side); else await sleep(400);
    } else if (ev.type === 'round-end') {
      this.updateBattleHud(); await sleep(140);
    }
    void e;
  }
  private async finishBattle(bs: BattleState) {
    if (this.battleState !== bs) return; const e = bs.engine; const p = this.save.progress; const token = ++bs.token; const sceneOk = () => this.battleStageActive() && this.battleState === bs;
    if (e.phase === 'won') { this.renderInvite(bs); return; }
    if (e.phase === 'lost') {
      bs.busy = true;
      p.totals.battlesLost += 1; bs.outcome = { type: 'lost' };
      try { this.worldScene().removeWild(bs.spawn.id); } catch { /* ignore */ }
      if (sceneOk()) await this.battleScene().playDefeat(); else await sleep(420);
      bs.busy = false; this.audio.sfx('wrong'); this.audio.stopSpeaking();
      if (this.battleState === bs) { this.renderBattleResult(bs); this.updateBattleHud(); }
      await this.saveNow({ silent: true });
      this.audio.speak(`${bs.enemy.name}悄悄地回到了原野。${bs.partner.name}有点累了，我们先歇一会儿吧。`, { rate: 0.9 });
    }
    void token;
  }
  private async completeVictory(bs: BattleState) {
    if (this.battleState !== bs || bs.outcome || bs.engine.phase !== 'won') return;
    bs.busy = true; const p = this.save.progress; const sceneOk = () => this.battleStageActive() && this.battleState === bs;
      const entry = p.roster[bs.partnerEntryId] ?? (p.roster[bs.partnerEntryId] = { level: 1, xp: 0, captures: 1, capturedAt: new Date().toISOString() });
      const reward = grantVictoryXp(entry, bs.enemy, bs.spawn.level); p.totals.battlesWon += 1;
      const existing = p.roster[bs.enemy.id]; let isNew = false; if (!existing) { p.roster[bs.enemy.id] = { level: 1, xp: 0, captures: 1, capturedAt: new Date().toISOString() }; isNew = true; } else existing.captures += 1; p.totals.captures += isNew ? 1 : 0;
      bs.outcome = { type: 'won', isNew, xpGained: reward.gained, levelsGained: reward.levelsGained, entryLevel: entry.level };
      try { const w = this.worldScene(); w.removeWild(bs.spawn.id); } catch { /* ignore */ }
      if (sceneOk()) await this.battleScene().playCapture(); else await sleep(450);
      this.audio.sfx('reward'); this.audio.sfx('bell'); this.audio.stopSpeaking(); const line = isNew ? `太棒啦！${bs.enemy.name}愿意和你做朋友了，图鉴解锁啦！` : `又和${bs.enemy.name}玩了一次，它开心地转了个圈！`; const voice = bs.enemy.captureLine ? `${bs.enemy.name}：${bs.enemy.captureLine}` : line;
      bs.busy = false; if (this.battleState === bs) { this.renderBattleResult(bs); this.updateBattleHud(); this.updatePartnerHud(); }
      await this.saveNow({ silent: true }); window.setTimeout(() => { if (this.battleState === bs && this.screen === 'battle' && !this.modalOpen) this.audio.speak(voice, { rate: 0.88 }); }, 220);
  }
  private renderBattleResult(bs: BattleState) {
    const out = bs.outcome; if (!out) return; const enemy = bs.enemy; const p = this.save.progress; const panel = $id('battle-panel');
    if (out.type === 'won') {
      const isPartner = p.partnerId === enemy.id; const portrait = speciesPortrait(enemy);
      panel.innerHTML = `<div class="battle-result won">
        <div class="result-art"><img src="${esc(portrait)}" alt="${esc(enemy.name)}"></div>
        <div class="result-body"><div class="result-kicker">${out.isNew ? '✦ 图鉴解锁 · 捕获成功 ✦' : '✦ 又一次温暖的切磋 ✦'}</div>
          <h2 class="result-title">${out.isNew ? `新朋友：${esc(enemy.name)}！` : `${esc(enemy.name)}又来找你玩啦！`}</h2>
          <p class="result-desc">${out.isNew ? `战胜了野生的${esc(enemy.name)}，它愿意成为你的星灵伙伴！` : `你已经拥有${esc(enemy.name)}了，这次又多了一次一起玩的回忆。`} ${out.levelsGained > 0 ? `<b>${esc(bs.partner.name)}升到了 Lv.${out.entryLevel}！</b>` : `${esc(bs.partner.name)}获得了 <b>${out.xpGained}</b> 点经验。`}</p>
          <div class="result-actions">${isPartner ? '' : `<button class="px-btn primary" type="button" data-br-action="set-partner" data-species="${esc(enemy.id)}">${out.isNew ? `让${esc(enemy.name)}跟随` : `换成${esc(enemy.name)}跟随`}</button>`}<button class="px-btn ${isPartner ? 'primary' : 'cool'}" type="button" data-br-action="back-explore">回星芽原野</button></div>
        </div></div>`;
    } else {
      panel.innerHTML = `<div class="battle-result lost">
        <div class="result-art soft"><img src="${esc(speciesPortrait(bs.partner))}" alt="${esc(bs.partner.name)}"></div>
        <div class="result-body"><div class="result-kicker">☁ 休息一下，再出发 ☁</div><h2 class="result-title">${esc(bs.partner.name)}有点累了…</h2>
          <p class="result-desc">${esc(bs.enemy.name)}悄悄地回到了原野，等待下一次随机出现。${esc(bs.partner.name)}休息一会儿就会恢复精神，下一次我们一定能做得更好！</p>
          <div class="result-actions"><button class="px-btn primary" type="button" data-br-action="back-explore">回原野歇一会儿</button></div></div></div>`;
    }
    panel.querySelectorAll<HTMLButtonElement>('[data-br-action]').forEach(btn => btn.addEventListener('click', () => {
      const act = btn.dataset.brAction; if (act === 'set-partner') { const id = btn.dataset.species!; this.setPartner(id); this.renderBattleResult(bs); }
      else if (act === 'back-explore') { this.exitBattleToExplore(); }
    }));
    panel.scrollTop = 0;
  }
  private exitBattleToExplore() {
    const bs = this.battleState; if (!bs) return; if (bs.busy) return; bs.token++; this.audio.stopSpeaking(); this.battleState = null; this.closeModal();
    try { this.game.scene.stop('OpenBattle'); } catch { /* ignore */ }
    try { if (this.game.scene.isPaused('OpenWorld')) this.game.scene.resume('OpenWorld'); } catch { /* ignore */ }
    this.setScreen('explore'); this.audio.sfx('close'); const p = this.save.progress; this.audio.setTheme(p.day.phase === 'night' ? 'startower' : this.themeForRegion(regionAt(p.player.x, p.player.y).id));
    this.updatePartnerHud(); this.updateClockUi(); this.worldState = null; this.refreshAfterBattleSoon();
  }
  private refreshAfterBattleSoon() { window.setTimeout(() => { if (this.isExploreReady()) { try { this.worldScene().refreshState(); } catch { /* ignore */ } } }, 80); }
  private leaveBattleVoluntarily() {
    const bs = this.battleState; if (!bs || bs.busy) return; bs.token++; this.audio.stopSpeaking(); this.battleState = null; this.closeModal();
    try { this.game.scene.stop('OpenBattle'); } catch { /* ignore */ }
    try { if (this.game.scene.isPaused('OpenWorld')) this.game.scene.resume('OpenWorld'); } catch { /* ignore */ }
    this.setScreen('explore'); this.audio.sfx('close'); const p = this.save.progress; this.audio.setTheme(p.day.phase === 'night' ? 'startower' : this.themeForRegion(regionAt(p.player.x, p.player.y).id));
    this.updatePartnerHud(); this.updateClockUi(); this.worldState = null; this.toast('先回原野歇一歇，星灵朋友还在原地等你哦。', 'info', 2600); this.refreshAfterBattleSoon();
  }

  // ============================== codex & partner modals ==============================
  private codexCardHtml(species: OpenSpiritDef, captured: boolean): string {
    const p = this.save.progress; const roster = p.roster[species.id];
    if (!captured) return `<article class="codex-card locked" data-species="${esc(species.id)}" aria-label="未发现的星灵">
      <div class="codex-art silk"><img src="${esc(speciesPortrait(species))}" alt="" aria-hidden="true"></div>
      <div class="codex-info"><div class="codex-title-row"><span class="codex-no">No.${String(species.no).padStart(2, '0')}</span><span class="rarity-chip locked">？？？</span></div>
        <h3 class="codex-name">？？？</h3><div class="codex-title">未发现的星灵</div>
        <div class="codex-tags"><span class="unknown-chip">属性 ？</span><span class="unknown-chip">稀有度 ？</span></div>
        <p class="codex-desc">星芽原野的某个角落，也许正藏着一位新朋友。等你在白天遇见它、并和它成为朋友，这里就会亮起来。</p>
        <div class="codex-stats locked-stats"><span>生命 ？</span><span>攻击 ？</span><span>防御 ？</span><span>速度 ？</span></div><div class="codex-skills locked-skills">技能 ？？？</div></div></article>`;
    const stats = species.baseStats; const isPartner = p.partnerId === species.id; const lv = roster?.level ?? 1; const xp = roster?.xp ?? 0;
    const skills = species.skills.map(k => `<div class="codex-skill" data-skill-type="${skillType(k)}"><div class="cs-head">${skillBadge(k)}<span class="element-dot" style="background:${ELEMENTS[k.element].color}"></span><b>${esc(k.name)}</b><span class="cs-meta">${esc(skillKindLabel(k))}${k.cooldown > 0 ? ` · 冷却 ${k.cooldown} 回合` : ''}</span></div><p>${esc(k.description)}</p></div>`).join('');
    return `<article class="codex-card captured" data-species="${esc(species.id)}">
      <div class="codex-art"><img src="${esc(speciesPortrait(species))}" alt="${esc(species.name)}"></div>
      <div class="codex-info"><div class="codex-title-row"><span class="codex-no">No.${String(species.no).padStart(2, '0')}</span>${rarityChip(species.rarity)}${isPartner ? '<span class="current-partner-badge">正在跟随</span>' : ''}</div>
        <h3 class="codex-name">${esc(species.name)} <span class="codex-title-inline">${esc(species.title)}</span></h3>
        <div class="codex-tags">${elementBadge(species.element)}<span class="codex-level">Lv.${lv} · 经验 ${xp}/${xpToNext(lv)} · 捕获 ${roster?.captures ?? 1} 次</span></div>
        <p class="codex-desc">${esc(species.description)}</p>
        <div class="codex-stats">${STAT_KEYS.map(k => `<span><i>${STAT_LABELS[k]}</i><b>${stats[k]}</b></span>`).join('')}<small>（基础数值 · Lv.1 种族值）</small></div>
        <div class="codex-skills">${skills}</div>
        <div class="codex-actions">${isPartner ? '<span class="partner-now">★ 当前跟随伙伴</span>' : `<button class="px-btn small cool" type="button" data-set-partner="${esc(species.id)}">设为跟随伙伴</button>`}</div>
      </div></article>`;
  }
  private openCodex() {
    if (this.modalOpen && !this.modalPanel().querySelector('.codex-grid')) return; if (this.battleState?.busy) return; const roster = this.save.progress.roster; const caught = SPECIES.filter(s => !!roster[s.id]).length;
    const cards = SPECIES.map(s => this.codexCardHtml(s, !!roster[s.id])).join('');
    this.openModal(`<div class="modal-head"><div><h2>星灵图鉴</h2><p class="modal-sub">已捕获 <b>${caught}</b> / ${SPECIES.length} 种星灵 · 未捕获的星灵只显示影子与问号，捕获后才会亮起完整信息</p></div><button class="modal-close" data-action="close" type="button" aria-label="关闭">×</button></div>
      <div class="codex-progress"><div class="codex-progress-fill" style="width:${Math.round((caught / SPECIES.length) * 100)}%"></div></div>
      <div class="codex-grid" id="codexGrid">${cards}</div><p class="small codex-foot">图鉴会随新星灵内容包自动扩展 · 点击已捕获星灵的按钮可以让它成为跟随伙伴与战斗伙伴。</p>`, { wide: true });
    this.bindModalPartnerButtons(); this.updateWorldLock();
  }
  private openPartnerModal() {
    if (this.modalOpen && !this.modalPanel().querySelector('.partner-list')) return; if (this.battleState?.busy) return; const p = this.save.progress; const ids = SPECIES.filter(s => !!p.roster[s.id]);
    const rows = ids.map(s => { const entry = p.roster[s.id]; const stats = statsAtLevel(s, entry.level); const isPartner = p.partnerId === s.id; const el = ELEMENTS[s.element];
      return `<article class="partner-row ${isPartner ? 'current' : ''}" data-species="${esc(s.id)}"><div class="partner-art"><img src="${esc(speciesPortrait(s))}" alt="${esc(s.name)}"></div><div class="partner-row-info"><div class="partner-row-head"><span class="element-badge" style="background:${el.softColor};color:#17323a;border-color:${el.color}">${el.name}</span><strong>${esc(s.name)}</strong><span class="partner-lv">Lv.${entry.level}</span>${rarityChip(s.rarity)}</div><div class="partner-row-stats">生命 ${stats.hp} · 攻击 ${stats.atk} · 防御 ${stats.def} · 速度 ${stats.spd} · 经验 ${entry.xp}/${xpToNext(entry.level)}</div><div class="partner-row-skills">${s.skills.map(k => `<span class="partner-skill" data-skill-type="${skillType(k)}">${skillBadge(k)} ${esc(k.name)}</span>`).join(' ')}</div></div>${isPartner ? '<span class="partner-now">★ 正在跟随</span>' : `<button class="px-btn small" type="button" data-set-partner="${esc(s.id)}">让它跟随</button>`}</article>`;
    }).join('');
    this.openModal(`<div class="modal-head"><div><h2>星灵伙伴</h2><p class="modal-sub">从已捕获的星灵中选一只跟随你；它也会在回合制切磋中出战。</p></div><button class="modal-close" data-action="close" type="button" aria-label="关闭">×</button></div><div class="partner-list">${rows}</div><p class="small partner-foot">想认识更多伙伴？白天去星芽原野、镜月湖畔和星露林自由探索，野生的星灵会随机出现哦。</p>`, { wide: true });
    this.bindModalPartnerButtons(); this.updateWorldLock();
  }
  private bindModalPartnerButtons() {
    this.modalPanel().querySelectorAll<HTMLButtonElement>('[data-set-partner]').forEach(btn => btn.addEventListener('click', () => { const id = btn.dataset.setPartner!; if (this.setPartner(id)) { if (this.modalPanel().querySelector('.codex-grid')) this.openCodex(); else if (this.modalPanel().querySelector('.partner-list')) this.openPartnerModal(); } }));
  }
  private updateWorldLock() { if (this.booted) this.game.events.emit('open:lock', this.screen === 'explore' && (this.modalOpen || this.resting || this.exiting)); }

  // ============================== modal base & menus ==============================
  private modalRoot() { return $id('modal-root'); }
  private modalPanel() { return $id('modal-panel'); }
  private openModal(html: string, opts: { wide?: boolean; noAudio?: boolean } = {}) {
    const root = this.modalRoot(); const panel = this.modalPanel(); panel.classList.toggle('wide', !!opts.wide); panel.innerHTML = html; root.hidden = false; this.modalOpen = true; panel.scrollTop = 0;
    if (!opts.noAudio) this.audio.sfx('open');
    panel.querySelectorAll<HTMLElement>('[data-action="close"]').forEach(el => el.addEventListener('click', () => this.closeModal()));
    panel.querySelectorAll<HTMLElement>('[data-pause]').forEach(el => el.addEventListener('click', () => { this.audio.clickSound('open'); const act = el.dataset.pause; if (act === 'resume') this.closeModal(); else if (act === 'settings') this.openSettings(); else if (act === 'parent') this.openParentGate(); else if (act === 'title') this.returnToTitle(); else if (act === 'leave-battle') this.leaveBattleVoluntarily(); else if (act === 'exit') void this.saveAndExit(); }));
    this.updateWorldLock();
  }
  private closeModal() {
    if (!this.modalOpen) return; const root = this.modalRoot(); root.hidden = true; this.modalPanel().innerHTML = ''; this.modalPanel().classList.remove('wide'); this.modalOpen = false; this.updateWorldLock(); this.audio.sfx('close');
  }
  private openPauseMenu() {
    if (this.modalOpen) return; const inBattle = this.screen === 'battle'; const region = regionAt(this.save.progress.player.x, this.save.progress.player.y);
    this.openModal(`<div class="modal-head"><div><h2>暂停一下</h2><p class="modal-sub">${esc(GAME_NAME)} · ${inBattle ? `和${esc(this.battleState?.enemy.name ?? '星灵')}切磋中` : esc(region.name)}</p></div><button class="modal-close" data-action="close" type="button" aria-label="关闭">×</button></div>
      <div class="menu-list"><button class="px-btn primary" type="button" data-pause="resume">继续游戏</button><button class="px-btn cool" type="button" data-pause="settings">声音与音乐设置</button><button class="px-btn cool" type="button" data-pause="parent">家长中心</button>${inBattle ? '<button class="px-btn cool" type="button" data-pause="leave-battle">暂时离开切磋（星灵留在原地）</button>' : ''}<button class="px-btn dark" type="button" data-pause="title">保存并回到标题</button><button class="px-btn dark" type="button" data-pause="exit">保存并退出游戏</button></div>
      <p class="small" style="margin-top:10px">当前音乐：${esc(this.lastTrack?.title ?? '未播放')} · 进度会自动保存。</p>`);
  }
  private async saveAndExit() {
    if (this.exiting || this.battleState?.busy) return;
    this.exiting = true; this.updateWorldLock(); this.audio.pauseAll();
    this.openModal('<h2>正在保存进度…</h2><p>等星星收好今天的回忆，就可以放心关闭啦。</p>', { noAudio: true });
    const result = await persistBeforeExit(() => this.saveNow({ silent: true, backup: true }), () => window.close());
    if (!result.saved) {
      this.exiting = false; this.openModal('<h2>这次还没有保存成功</h2><p>浏览器的本地存储可能暂时不可用。请先不要关闭页面，继续游戏或稍后再试一次。</p><div class="modal-actions"><button class="px-btn" id="exitRetry" type="button">再试一次</button><button class="px-btn cool" id="exitResume" type="button">继续游戏</button></div>');
      $id('exitRetry').addEventListener('click', () => { void this.saveAndExit(); });
    } else {
      this.openModal('<h2>进度已保存，可以放心关闭页面啦～</h2><p>如果页面没有自动关闭，是浏览器在保护你。可以手动关闭这个标签页；下次打开，伙伴和设置都还在。</p><div class="modal-actions"><button class="px-btn" id="exitTitle" type="button">回到标题</button><button class="px-btn cool" id="exitResume" type="button">继续游戏</button></div>', { noAudio: true });
      $id('exitTitle').addEventListener('click', () => { this.exiting = false; this.returnToTitle(); this.audio.resumeAll(); });
    }
    $id('exitResume').addEventListener('click', () => { this.exiting = false; this.closeModal(); this.updateWorldLock(); this.audio.resumeAll(); });
  }
  private openSettings() {
    const s = this.save.settings;
    this.openModal(`<div class="modal-head"><div><h2>声音与音乐</h2><p class="modal-sub">音乐、音效、语音各自独立，可随时静音。</p></div><button class="modal-close" data-action="close" type="button" aria-label="关闭">×</button></div>
      <div class="field-row"><label><input type="checkbox" id="setMusicOn" ${s.musicOn ? 'checked' : ''}> 背景音乐</label><div class="field-inline"><select id="setBgmMode"><option value="random" ${s.bgmMode === 'random' ? 'selected' : ''}>随机播放</option><option value="sequential" ${s.bgmMode === 'sequential' ? 'selected' : ''}>顺序播放</option><option value="off" ${s.bgmMode === 'off' ? 'selected' : ''}>关闭</option></select><select id="setBgmTheme"><option value="auto" ${s.bgmTheme === 'auto' ? 'selected' : ''}>场景主题</option><option value="all" ${s.bgmTheme === 'all' ? 'selected' : ''}>全部 10 首</option></select></div></div>
      <div class="field-row"><label for="setMusicVol">音乐音量</label><input type="range" id="setMusicVol" min="0" max="1" step="0.05" value="${s.musicVolume}"></div>
      <div class="field-row"><label><input type="checkbox" id="setSfxOn" ${s.sfxOn ? 'checked' : ''}> 音效</label><input type="range" id="setSfxVol" min="0" max="1" step="0.05" value="${s.sfxVolume}"></div>
      <div class="field-row"><label><input type="checkbox" id="setVoiceOn" ${s.voiceOn ? 'checked' : ''}> 语音朗读</label><input type="range" id="setVoiceVol" min="0" max="1" step="0.05" value="${s.voiceVolume}"></div>
      <div class="field-row"><label><input type="checkbox" id="setReduce" ${s.reduceMotion ? 'checked' : ''}> 减少动效与闪光</label><span class="small">轻柔模式：减少镜头晃动与弹跳</span></div>
      <p class="small" id="nowPlaying" style="margin:6px 0 0">共 ${TRACKS.length} 首本地原创音乐${this.lastTrack ? ` · 正在播放：${esc(this.lastTrack.title)}` : ''}</p>
      <div class="modal-actions"><button class="px-btn" type="button" id="setSave">保存设置</button><button class="px-btn cool" type="button" id="setNext">下一首</button><button class="px-btn dark" type="button" id="setBack">返回</button></div>`);
    const panel = this.modalPanel();
    panel.querySelector('#setNext')?.addEventListener('click', () => { this.audio.unlock(); this.audio.nextTrack(); this.toast('换一首音乐～', 'info', 1500); });
    panel.querySelector('#setBack')?.addEventListener('click', () => this.closeModal());
    panel.querySelector('#setSave')?.addEventListener('click', async () => {
      const g = <T extends HTMLElement = HTMLInputElement>(id: string) => panel.querySelector(`#${id}`) as T;
      const next: Settings = normalizeSettings({ ...this.save.settings, musicOn: g('setMusicOn').checked, bgmMode: g<HTMLSelectElement>('setBgmMode').value as Settings['bgmMode'], bgmTheme: g<HTMLSelectElement>('setBgmTheme').value as Settings['bgmTheme'], musicVolume: Number(g('setMusicVol').value), sfxOn: g('setSfxOn').checked, sfxVolume: Number(g('setSfxVol').value), voiceOn: g('setVoiceOn').checked, voiceVolume: Number(g('setVoiceVol').value), reduceMotion: g('setReduce').checked });
      this.save.settings = next; this.audio.configure(next); if (next.bgmMode !== 'off' && next.musicOn) this.audio.setTheme(this.themeForScreen()); await this.saveNow({ silent: true }); this.audio.sfx('correct'); this.toast('设置已保存。', 'good'); this.closeModal();
    });
  }
  private openParentGate() {
    this.parentGate = makeParentGateQuestion(Math.random, this.parentGate); const question = this.parentGate;
    this.openModal(`<div class="modal-head"><div><h2>家长中心</h2><p class="modal-sub">这里是家长专属区域，请家长来回答一个小问题。</p></div><button class="modal-close" data-action="close" type="button" aria-label="关闭">×</button></div>
      <p>请家长算一算：<b id="gateQuestion" style="font-size:22px;color:var(--gold-light)">${question.prompt}</b></p><div class="field-inline"><input type="text" inputmode="numeric" id="gateAnswer" placeholder="输入答案" aria-label="家长验证答案" autocomplete="off" style="width:120px"><button class="px-btn" type="button" id="gateGo">进入家长中心</button><button class="px-btn cool" type="button" data-action="close">取消</button></div>
      <div class="form-note error" id="gateError"></div><p class="small">验证只为避免孩子误入设置；不保存任何身份信息。</p>`);
    const panel = this.modalPanel(); const input = panel.querySelector('#gateAnswer') as HTMLInputElement | null;
    const go = () => { const v = (input?.value ?? '').trim(); if (v && Number(v) === question.answer) this.openParentCenter(); else { const e = panel.querySelector('#gateError'); if (e) e.textContent = '答案不对，请家长再试一次。'; input?.focus(); } };
    panel.querySelector('#gateGo')?.addEventListener('click', go); input?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }); window.setTimeout(() => input?.focus(), 60);
  }
  private openParentCenter() {
    this.openModal('<div id="pc-root"></div>', { wide: true, noAudio: true });
    mountParentCenter(this.modalPanel(), {
      getSave: () => this.save, repo: this.repo, storageLabel: this.storageLabel,
      saveNow: async opts => { if (opts?.timeChanged) applyDayDurationChange(this.save.progress, dayDurationMs(this.save.settings.dayMinutes), Date.now()); if (opts?.spawnWeightsChanged) { try { this.worldScene().setSpawnWeights(this.save.parent.spawnWeights); } catch { /* scene may not be active */ } } this.audio.configure(this.save.settings); await this.saveNow({ silent: true }); this.updateClockUi(); this.updatePartnerHud(); if (this.battleState && !this.battleState.quiz.pending && !this.battleState.outcome && this.battleState.engine.phase === 'command') this.renderBattleCommand(); },
      toast: (text, tone) => this.toast(text, tone ?? 'info'),
      close: () => this.closeModal(),
      exportSaveFile: () => downloadText(backupFileName(), JSON.stringify(this.saveService.exportSave(this.save), null, 2)),
      importSaveText: async (text) => { try { const parsed = JSON.parse(text); const res = this.saveService.importSave(parsed); if (!res.ok) return false; await this.applyExternalSave(res.save, '存档已导入并保存。'); return true; } catch { return false; } },
      restoreBackup: async () => { const res = await this.saveService.loadBackupExplicit(); if (!res.ok) return false; await this.applyExternalSave(res.save, '已恢复最近一次备份存档。'); return true; },
      clearEverything: async () => { await this.saveService.clearAll(); this.save = makeDefaultSave(); await this.saveService.save(this.save); this.audio.configure(this.save.settings); this.closeModal(); this.resting = false; $id('rest-overlay').hidden = true; this.battleState = null; try { this.game.scene.stop('OpenBattle'); this.game.scene.stop('OpenWorld'); } catch { /* ignore */ } this.setScreen('title'); this.refreshTitle(); this.updatePartnerHud(); this.updateClockUi(); this.audio.setTheme('journey'); this.toast('已清除全部本机数据，重新开始新的冒险吧。', 'warm', 4200); },
    });
  }
  private async applyExternalSave(next: SaveState, message: string) {
    this.save = next; const prep = prepareDayOnLaunch(this.save.progress, dayDurationMs(this.save.settings.dayMinutes), Date.now()); const wasBattle = this.screen === 'battle';
    this.audio.configure(this.save.settings); await this.saveNow({ silent: true, backup: false }); this.closeModal(); this.battleState = null; try { this.game.scene.stop('OpenBattle'); } catch { /* ignore */ }
    if (wasBattle) { try { this.game.scene.resume('OpenWorld'); } catch { /* ignore */ } }
    this.setScreen('title'); try { this.game.scene.stop('OpenWorld'); this.game.scene.stop('OpenBattle'); } catch { /* ignore */ }
    this.refreshTitle(); this.updatePartnerHud(); this.updateClockUi(); this.audio.setTheme('journey'); this.toast(message + (prep.wokeNewDay ? ` 新的一天开始啦（第 ${this.save.progress.day.day} 天）。` : ''), 'good', 3600);
  }
  private returnToTitle() { this.audio.stopSpeaking(); void this.saveNow({ silent: true }); this.closeModal(); this.battleState = null; this.resting = false; try { this.game.scene.stop('OpenBattle'); this.game.scene.stop('OpenWorld'); } catch { /* ignore */ } this.setScreen('title'); this.refreshTitle(); this.audio.setTheme('journey'); this.audio.sfx('close'); }

  // ============================== save & utilities ==============================
  private async saveNow(opts: { silent?: boolean; backup?: boolean; backendNoBackup?: boolean } = {}): Promise<boolean> {
    const snapshot = JSON.parse(JSON.stringify(this.save)) as SaveState;
    let saved = false;
    this.saveChain = this.saveChain.then(async () => {
      try { const written = await this.saveService.save(snapshot, { backup: opts.backup !== false && opts.backendNoBackup !== true }); this.save.updatedAt = written.updatedAt; saved = true; if (!opts.silent) this.toast('进度已保存。', 'info', 1400); }
      catch (e) { console.error('save failed', e); if (!opts.silent) this.toast('保存失败：浏览器可能禁用了本地存储，当前进度仍在本次游戏中。', 'warm', 4200); }
    });
    await this.saveChain;
    return saved;
  }
  private toast(text: string, tone: 'info' | 'good' | 'warm' = 'info', ms = 2400) {
    const root = $id('toast-root'); const el = document.createElement('div'); el.className = `toast ${tone}`; el.textContent = text; root.appendChild(el); while (root.children.length > 3) root.firstElementChild?.remove(); this.positionToasts(); window.setTimeout(() => { el.remove(); this.positionToasts(); }, ms);
  }
  /** Transient messages must not cover the new footer controls or either exploration sprite. */
  private positionToasts() {
    const root = $id('toast-root'); if (!root.children.length) return;
    const stage = $id('stage').getBoundingClientRect();
    root.style.bottom = 'auto'; root.style.left = '50%'; root.style.width = 'min(620px, 90%)';
    if (this.screen === 'battle') {
      const p = $id('battle-panel').getBoundingClientRect(); root.style.width = `${p.width - 20}px`; root.style.left = `${p.left - stage.left + p.width / 2}px`; root.style.top = `${p.top - stage.top + 8}px`; return;
    }
    const v = $id('viewport').getBoundingClientRect(); root.style.top = `${this.screen === 'title' ? 16 : v.top - stage.top + 6}px`;
    if (!this.isExploreReady()) return;
    try {
      const metrics = this.worldScene().debugDiagnostics(); const canvas = this.game.canvas, c = canvas.getBoundingClientRect();
      const actors = Object.values(metrics.actors).map(b => ({ top: c.top + b.y * c.height / canvas.height, bottom: c.top + (b.y + b.height) * c.height / canvas.height }));
      const h = root.offsetHeight, top = v.top + 6;
      const fitsTop = actors.every(a => top + h + 6 <= a.top || top >= a.bottom + 6);
      if (!fitsTop) root.style.top = `${v.bottom - stage.top - h - 6}px`;
    } catch { /* scene may still be starting; reserved header/footer stay clear */ }
  }
}

const app = new GameApp();
void app.init().catch(err => { console.error(err); document.body.innerHTML = `<pre style="color:#fff;padding:24px;white-space:pre-wrap">启动失败：${String(err?.stack || err)}</pre>`; });
