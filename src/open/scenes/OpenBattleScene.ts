import Phaser from 'phaser';
import { openActor, getSpecies } from '../registry';
import type { ElementId } from '../types';

interface BattleInit { enemySpeciesId: string; partnerSpeciesId: string; reduceMotion?: boolean; }
interface StageActor { sprite: Phaser.GameObjects.Sprite; textures: string[]; altTexture: string; baseX: number; baseY: number; flip: boolean; bobInterval: number; bobAcc: number; onAlt: boolean; }
const ELEMENT_COLORS: Record<ElementId, number> = { leaf: 0x93d56f, dew: 0x7bdbee, ember: 0xffa45c, star: 0xffe38c };

/** Turn-based battle stage: opponent on the left, the chosen partner spirit on the right. Pure presentation + effects. */
export class OpenBattleScene extends Phaser.Scene {
  private enemy!: StageActor; private partner!: StageActor; private heroSprite!: Phaser.GameObjects.Sprite;
  private reduceMotion = false; private timeAcc = 0; private heroBaseY = 196;
  constructor() { super('OpenBattle'); }
  init(data: BattleInit) { this.reduceMotion = data?.reduceMotion === true; this.timeAcc = 0; void data; }

  private makeActor(speciesId: string, x: number, y: number, flip: boolean): StageActor {
    const actor = openActor(getSpecies(speciesId).model); const def = actor.battle; if (!def) throw new Error('缺少战斗模型：' + speciesId);
    const sprite = this.add.sprite(x, y, def.textures[0], def.frame ?? 0).setOrigin(def.origin[0], def.origin[1]).setDepth(def.depth).setFlipX(flip);
    if (def.anim) sprite.play(def.anim);
    if (def.motion?.type === 'float') this.tweens.add({ targets: sprite, y: y + (def.motion.toY - def.y), duration: def.motion.durationMs, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (def.motion?.type === 'scaleY') this.tweens.add({ targets: sprite, scaleY: def.motion.scale, duration: def.motion.durationMs, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return { sprite, textures: [...def.textures], altTexture: def.textures[1] ?? '', baseX: x, baseY: y, flip, bobInterval: def.motion?.type === 'frameSwap' ? def.motion.intervalMs : 0, bobAcc: Math.random() * 0.4, onAlt: false };
  }

  create() {
    this.add.image(0, 0, 'battleBg').setOrigin(0, 0).setDepth(0);
    const data = this.scene.settings.data as BattleInit;
    this.add.particles(0, 0, 'mote', { x: { min: 30, max: 450 }, y: { min: 70, max: 190 }, lifespan: { min: 2000, max: 3400 }, speedX: { min: -4, max: 6 }, speedY: { min: -7, max: -2 }, alpha: { start: 0.7, end: 0 }, frequency: 260, quantity: 1, blendMode: 'ADD' }).setDepth(2);
    // hero watches from the back right; the partner is the one actually battling
    const heroDef = openActor('xuanxuan').battle!; this.heroBaseY = heroDef.y;
    this.heroSprite = this.add.sprite(heroDef.x, heroDef.y, heroDef.textures[0]).setOrigin(heroDef.origin[0], heroDef.origin[1]).setDepth(heroDef.depth).setAlpha(0.96).setScale(0.9);
    if (!this.reduceMotion) this.tweens.add({ targets: this.heroSprite, y: heroDef.y - 3, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.enemy = this.makeActor(data.enemySpeciesId, 150, 190, false);
    this.partner = this.makeActor(data.partnerSpeciesId, 318, 190, true);
  }

  override update(_time: number, delta: number) {
    const dt = Math.min(0.05, delta / 1000); this.timeAcc += dt;
    for (const a of [this.enemy, this.partner]) {
      if (!a || !a.bobInterval || a.textures.length < 2) continue; a.bobAcc += dt;
      if (a.bobAcc >= a.bobInterval / 1000) { a.bobAcc = 0; a.onAlt = !a.onAlt; a.sprite.setTexture(a.onAlt ? a.altTexture : a.textures[0]); }
    }
  }

  private wait(ms: number): Promise<void> { return new Promise(resolve => { this.time.delayedCall(ms, () => resolve()); }); }
  private actorOf(side: 'player' | 'enemy' | 'hero'): StageActor | Phaser.GameObjects.Sprite { if (side === 'enemy') return this.enemy; if (side === 'player') return this.partner; return this.heroSprite; }
  private center(a: StageActor): { x: number; y: number } { return { x: a.baseX, y: a.baseY - (a === this.enemy ? 34 : 38) }; }

  private floatText(x: number, y: number, text: string, color = '#fff4d6', size = 12): void {
    const t = this.add.text(Math.round(x), Math.round(y), text, { fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif', fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#0b1c23', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(60);
    this.tweens.add({ targets: t, y: y - 17, alpha: 0, duration: 880, ease: 'Cubic.out', onComplete: () => t.destroy() });
  }
  private burst(x: number, y: number, count: number, color: number, spread = 46, upBias = 0.4): void {
    for (let i = 0; i < count; i++) {
      const s = this.add.image(x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 12, 'pixelStar').setTint(color).setScale(0.35 + Math.random() * 0.42).setDepth(55).setAlpha(0.95);
      const a = Math.random() * Math.PI * 2, r = spread * (0.4 + Math.random() * 0.6); this.tweens.add({ targets: s, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.72 - 14 * upBias, alpha: 0, scale: 0.15, angle: 90, duration: 560 + Math.random() * 360, ease: 'Cubic.out', onComplete: () => s.destroy() });
    }
  }
  private ring(x: number, y: number, color: number, maxR = 36): void {
    const c = this.add.circle(x, y, 6, color, 0).setStrokeStyle(2, color, 0.9).setDepth(54); this.tweens.add({ targets: c, scale: maxR / 6, alpha: 0, duration: 480, ease: 'Cubic.out', onComplete: () => c.destroy() });
  }

  /** Attacker winds up & lunges toward the foe; small elemental glint for flavor. */
  async playUseSkill(side: 'player' | 'enemy', element: ElementId, category: 'attack' | 'status', effectKind?: string): Promise<void> {
    const a = this.actorOf(side) as StageActor; const color = ELEMENT_COLORS[element]; const dir = side === 'player' ? -1 : 1;
    if (!this.reduceMotion) this.tweens.add({ targets: a.sprite, x: a.baseX + dir * (category === 'attack' ? 30 : 8), y: a.baseY - (category === 'attack' ? 6 : 10), duration: 170, yoyo: true, hold: 80, ease: 'Quad.out', onComplete: () => { a.sprite.x = a.baseX; a.sprite.y = a.baseY; } });
    this.ring(a.baseX, a.baseY - 34, color, 26);
    const e = this.center(a); this.burst(e.x, e.y, category === 'status' ? 5 : 4, color, 24, 0.7);
    if (category === 'status') this.floatText(e.x, e.y - 24, effectKind === 'heal' ? '恢复光芒' : effectKind === 'debuff' ? '星辉笼罩' : '力量涌动', '#d7f7ee', 9);
    await this.wait(260);
  }

  /** Element-flavored projectile flies from source to target, then impact burst, recoil, floating damage & optional camera shake. */
  async playDamage(source: 'player' | 'enemy', target: 'player' | 'enemy', amount: number, element: ElementId, effectiveness: 'strong' | 'normal' | 'weak'): Promise<void> {
    const s = this.actorOf(source) as StageActor, t = this.actorOf(target) as StageActor; const from = this.center(s), to = this.center(t); const color = ELEMENT_COLORS[element];
    const shots: Phaser.GameObjects.GameObject[] = []; const count = element === 'leaf' ? 3 : element === 'ember' ? 4 : element === 'dew' ? 2 : 4;
    for (let i = 0; i < count; i++) {
      const offX = (i - (count - 1) / 2) * 5, offY = (i % 2 ? 1 : -1) * 4;
      let p: Phaser.GameObjects.GameObject & { x: number; y: number; destroy: () => void };
      if (element === 'dew') { const c = this.add.circle(from.x + offX, from.y + offY, i ? 5 : 7, 0x8fe4f2, 0.55).setStrokeStyle(1, 0xe5fdff, 0.95).setDepth(56); p = c as any; }
      else { const img = this.add.image(from.x + offX, from.y + offY, 'pixelStar').setTint(element === 'ember' ? (i % 2 ? 0xff9a4e : 0xffd36b) : element === 'leaf' ? (i % 2 ? 0x8ed56f : 0xd4ee8e) : (i % 2 ? 0xffe084 : 0xd6b9ff)).setScale(element === 'leaf' ? 0.55 : 0.6).setDepth(56); p = img as any; }
      shots.push(p); this.tweens.add({ targets: p, x: to.x + offX * 1.3, y: to.y + offY * 1.2, angle: 180, duration: 190 + i * 28, ease: 'Quad.in', onComplete: () => { p.destroy(); } });
    }
    await this.wait(250);
    // impact
    this.burst(to.x, to.y, effectiveness === 'strong' ? 11 : 7, color, effectiveness === 'strong' ? 52 : 38);
    this.ring(to.x, to.y, color, effectiveness === 'strong' ? 43 : 30);
    const sprite = t.sprite; const baseX = sprite.x;
    if (!this.reduceMotion) { this.tweens.add({ targets: sprite, x: baseX + (target === 'enemy' ? -7 : 7), duration: 55, yoyo: true, repeat: 2, ease: 'Sine.inOut', onComplete: () => { sprite.x = baseX; } }); sprite.setTintFill(effectiveness === 'strong' ? 0xfff1b5 : 0xffd9cf); this.time.delayedCall(120, () => { if (sprite && sprite.active) sprite.clearTint(); }); }
    else { sprite.setAlpha(0.55); this.time.delayedCall(110, () => { if (sprite && sprite.active) sprite.setAlpha(1); }); }
    const dmgColor = effectiveness === 'strong' ? '#ffe27a' : effectiveness === 'weak' ? '#b9d6df' : '#fff6e3';
    this.floatText(to.x, to.y - 24, `-${amount}`, dmgColor, effectiveness === 'strong' ? 16 : 14);
    if (effectiveness === 'strong') this.floatText(to.x, to.y + 26, '克制！', '#ffe27a', 9); else if (effectiveness === 'weak') this.floatText(to.x, to.y + 26, '效果微弱', '#b9d6df', 9);
    if (effectiveness === 'strong' && !this.reduceMotion) this.cameras.main.shake(120, 0.004);
    await this.wait(380);
  }

  async playHeal(target: 'player' | 'enemy', amount: number): Promise<void> {
    const a = this.actorOf(target) as StageActor; const c = this.center(a);
    this.ring(a.baseX, a.baseY - 28, 0x9fe8b6, 36); this.burst(c.x, c.y, 8, 0x9fe8b6, 30, 1.2);
    for (let i = 0; i < 4; i++) { const plus = this.add.text(Math.round(c.x + (i - 1.5) * 13), c.y + 8 - i * 2, '+', { fontFamily: 'Arial, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#c9ffd7', stroke: '#123a2a', strokeThickness: 3 }).setOrigin(0.5).setDepth(60); this.tweens.add({ targets: plus, y: plus.y - 26, alpha: 0, duration: 700 + i * 60, ease: 'Cubic.out', onComplete: () => plus.destroy() }); }
    this.floatText(a.baseX, a.baseY - 66, amount > 0 ? `+${amount}` : '生命满满', '#b7f5c3', 13);
    this.tweens.add({ targets: a.sprite, scaleX: 1.04, scaleY: 0.97, duration: 150, yoyo: true, ease: 'Sine.inOut' });
    await this.wait(460);
  }

  async playStat(target: 'player' | 'enemy', stat: 'atk' | 'def' | 'spd', delta: number, stages: number): Promise<void> {
    const a = this.actorOf(target) as StageActor; const c = this.center(a); const statName = stat === 'atk' ? '攻击' : stat === 'def' ? '防御' : '速度';
    const color = delta > 0 ? '#ffe27a' : '#d5b3ff'; const label = `${statName}${delta >= 0 ? '↑' : '↓'}`;
    this.ring(a.baseX, a.baseY - 28, delta > 0 ? 0xffd86b : 0xb998ed, 34);
    if (delta > 0) this.burst(c.x, c.y + 10, 6, 0xffd86b, 30, 1.5); else { for (let i = 0; i < 4; i++) { const s = this.add.image(c.x + (i - 1.5) * 10, c.y - 20, 'pixelStar').setTint(0xb998ed).setScale(0.4).setDepth(55); this.tweens.add({ targets: s, y: c.y + 34, alpha: 0.1, duration: 520 + i * 50, ease: 'Quad.in', onComplete: () => s.destroy() }); } }
    this.floatText(a.baseX, a.baseY - 66, delta === 0 ? `${statName}已到极限` : `${label}`, color, 11);
    this.tweens.add({ targets: a.sprite, scaleY: 1.05, duration: 150, yoyo: true, ease: 'Sine.inOut' });
    await this.wait(430);
  }

  async playFaint(side: 'player' | 'enemy'): Promise<void> {
    const a = this.actorOf(side) as StageActor; this.burst(this.center(a).x, this.center(a).y, 6, 0xd9d3c1, 32, 0.2);
    this.tweens.add({ targets: a.sprite, y: a.baseY + 8, alpha: 0.35, scaleY: 0.86, angle: side === 'enemy' ? -7 : 7, duration: 420, ease: 'Sine.in' });
    await this.wait(470);
  }

  async playCapture(): Promise<void> {
    const c = this.center(this.enemy); const bell = this.add.image(this.enemy.baseX, this.enemy.baseY - 32, 'pixelStar').setTint(0xffe58c).setScale(0.6).setDepth(58);
    this.tweens.add({ targets: bell, y: bell.y - 28, angle: 360, scale: 1.25, duration: 520, ease: 'Back.out', onComplete: () => bell.destroy() });
    this.ring(this.enemy.baseX, this.enemy.baseY - 28, 0xffe58c, 54); this.burst(c.x, c.y, 14, 0xffe58c, 62, 0.8);
    this.floatText(this.enemy.baseX, this.enemy.baseY - 74, '成为朋友啦！', '#ffe58c', 11);
    this.tweens.add({ targets: this.enemy.sprite, scaleX: 1.04, scaleY: 0.96, duration: 160, yoyo: true, repeat: 1, ease: 'Sine.inOut' });
    await this.wait(620);
  }

  async playDefeat(): Promise<void> {
    if (!this.reduceMotion) this.cameras.main.shake(160, 0.004); const c = this.center(this.partner);
    this.burst(c.x, c.y, 6, 0xc6d3e4, 28, 0.3);
    this.tweens.add({ targets: this.heroSprite, angle: -4, y: this.heroBaseY + 2, duration: 360, yoyo: true, ease: 'Sine.inOut' });
    await this.wait(480);
  }
  debugActors() {
    const rect = (sprite: Phaser.GameObjects.Sprite) => { const b = sprite.getBounds(); return { x: b.x, y: b.y, width: b.width, height: b.height }; };
    return { enemy: rect(this.enemy.sprite), partner: rect(this.partner.sprite), hero: rect(this.heroSprite) };
  }
}
