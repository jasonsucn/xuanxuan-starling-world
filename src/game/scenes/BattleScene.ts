import Phaser from 'phaser';
import { bus } from '../../app/bus';
import { actorModel, actorModelForSpirit, LULU, SPIRITS_BY_ID } from '../../content/registry';
import type { BattleActorModel, BattleMotion } from '../../content/modelTypes';
import type { SpiritDefinition } from '../../content/types';

interface BattleInit { reduceMotion?: boolean; spiritId?: string; }
interface StageActor { view: Phaser.GameObjects.Sprite; def: BattleActorModel; baseX: number; baseY: number; }

/**
 * Friendly sun-bloom glade stage. All actor looks (textures, frames, animation, origin, position, idle motion) come from
 * model-manifest.json: the opponent is resolved from the opponent spirit's model id, while the party actors are looked
 * up by id. The scene only owns battle effects and never hard-codes a creature's texture/size/coordinates.
 */
export class BattleScene extends Phaser.Scene {
  private hero!: StageActor;
  private yaya!: StageActor;
  private sparrow!: StageActor;
  private opponent!: StageActor;
  private opponentAltTexture = '';
  private disposers: (() => void)[] = [];
  private reduceMotion = false; private timeAcc = 0; private bobAcc = 0; private bobOnAlt = false;
  private spiritId = 'lulu';
  private opponentSpirit: SpiritDefinition = LULU;

  constructor() { super('Battle'); }

  init(data: BattleInit) {
    this.reduceMotion = data?.reduceMotion === true; this.disposers = []; this.timeAcc = 0; this.bobAcc = 0; this.bobOnAlt = false;
    this.spiritId = data?.spiritId ?? 'lulu'; this.opponentSpirit = SPIRITS_BY_ID[this.spiritId] ?? LULU;
  }

  create() {
    this.add.image(0, 0, 'battleBg').setOrigin(0, 0).setDepth(0);
    // soft ambient motes across the glade (generic ambience, not tied to any actor model)
    this.add.particles(0, 0, 'mote', { x: { min: 40, max: 440 }, y: { min: 80, max: 190 }, lifespan: { min: 2200, max: 3800 }, speedX: { min: -4, max: 6 }, speedY: { min: -8, max: -2 }, alpha: { start: 0.7, end: 0 }, frequency: 300, quantity: 1, blendMode: 'ADD' }).setDepth(2);

    this.opponent = this.createActor('opponent', actorModelForSpirit(this.opponentSpirit).id);
    this.yaya = this.createActor('party', 'yaya');
    this.hero = this.createActor('party', 'xuanxuan');
    this.sparrow = this.createActor('party', 'windbell-sparrow');
    this.opponentAltTexture = actorModelForSpirit(this.opponentSpirit).battle?.textures[1] ?? '';
    // make the opponent's party draw above the background & restore deterministic layering
    this.disposers.push(bus.on('battle:fx', p => this.playFx(p.effect, p.reduceMotion ?? this.reduceMotion)));
    this.events.once('shutdown', () => { this.disposers.forEach(d => d()); this.disposers = []; });
  }

  private createActor(role: 'opponent' | 'party', actorId: string): StageActor {
    const actor = actorModel(actorId);
    const def = actor.battle;
    if (!def) throw new Error(`Actor ${actorId} has no battle model`);
    if (!def.textures.length) throw new Error(`Actor ${actorId} battle model has no textures`);
    const sprite = this.add.sprite(def.x, def.y, def.textures[0], def.frame ?? 0).setOrigin(def.origin[0], def.origin[1]).setDepth(def.depth).setFlipX(def.flipX === true);
    if (def.anim) sprite.play(def.anim);
    if (!this.reduceMotion && def.motion) this.applyIdleMotion(sprite, def.motion);
    return { view: sprite, def, baseX: def.x, baseY: def.y };
  }

  private applyIdleMotion(sprite: Phaser.GameObjects.Sprite, motion: BattleMotion) {
    if (motion.type === 'float') this.tweens.add({ targets: sprite, y: motion.toY, duration: motion.durationMs, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    else if (motion.type === 'scaleY') this.tweens.add({ targets: sprite, scaleY: motion.scale, duration: motion.durationMs, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // frameSwap is driven in update() so the sprite keeps one transform target for effect tweens
  }

  private burst(x: number, y: number, count: number, upBias = 1) {
    for (let i = 0; i < count; i++) {
      const star = this.add.image(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 14, 'pixelStar').setScale(0.35 + Math.random() * 0.4).setDepth(12).setAlpha(0.95);
      const a = Math.random() * Math.PI * 2; const r = 15 + Math.random() * 34;
      this.tweens.add({ targets: star, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.7 - 14 * upBias, alpha: 0, scale: 0.2, duration: 620 + Math.random() * 450, ease: 'Cubic.out', onComplete: () => star.destroy() });
    }
  }

  private playFx(effect: 'pat' | 'sunbloom' | 'opponent-bounce' | 'opponent-rest' | 'invite-bell' | 'opponent-happy', reduceMotion = false) {
    const foe = this.opponent, ya = this.yaya, hero = this.hero, bird = this.sparrow;
    if (effect === 'pat') {
      this.tweens.add({ targets: ya.view, x: ya.baseX + 12, duration: 130, yoyo: true, ease: 'Quad.out' });
      this.burst(foe.baseX + 14, foe.baseY - 26, 3);
      this.tweens.add({ targets: foe.view, y: foe.baseY - 5, duration: 130, yoyo: true, ease: 'Quad.out' });
    } else if (effect === 'sunbloom') {
      if (!reduceMotion) this.cameras.main.flash(190, 255, 238, 170);
      this.burst(ya.baseX - 26, ya.baseY - 22, 10, 1.2); this.burst(foe.baseX + 16, foe.baseY - 40, 6, 1);
      this.tweens.add({ targets: ya.view, scaleX: 1.16, scaleY: 1.22, duration: 190, yoyo: true, ease: 'Back.out' });
      this.tweens.add({ targets: foe.view, scaleX: 0.93, scaleY: 0.92, duration: 160, yoyo: true, ease: 'Quad.out' });
      this.tweens.add({ targets: foe.view, y: foe.baseY - 7, duration: 190, yoyo: true, delay: 120, ease: 'Quad.out' });
      this.tweens.add({ targets: hero.view, y: hero.baseY + 2, duration: 150, yoyo: true, delay: 160, ease: 'Quad.out' });
    } else if (effect === 'opponent-bounce') {
      this.tweens.add({ targets: foe.view, y: foe.baseY - 8, duration: 170, yoyo: true, ease: 'Quad.out' });
    } else if (effect === 'opponent-rest') {
      this.tweens.add({ targets: foe.view, y: foe.baseY + 2, angle: 4, alpha: 0.94, duration: 420, ease: 'Sine.out' });
      this.tweens.add({ targets: ya.view, scaleY: 0.96, duration: 500, yoyo: true, ease: 'Sine.inOut' });
    } else if (effect === 'invite-bell') {
      if (!reduceMotion) this.cameras.main.flash(150, 255, 245, 200);
      this.burst(bird.baseX + 16, bird.baseY + 4, 8, 1.1); this.burst(hero.baseX + 2, hero.baseY - 35, 6, 1);
      this.tweens.add({ targets: bird.view, y: bird.baseY - 10, duration: 160, yoyo: true, repeat: 1, ease: 'Quad.out' });
      this.tweens.add({ targets: hero.view, scaleX: 1.03, scaleY: 1.03, duration: 180, yoyo: true, ease: 'Quad.out' });
      this.tweens.add({ targets: ya.view, y: ya.baseY - 7, duration: 180, yoyo: true, repeat: 1, delay: 60, ease: 'Quad.out' });
    } else if (effect === 'opponent-happy') {
      this.tweens.add({ targets: foe.view, y: foe.baseY - 12, duration: 220, yoyo: true, repeat: 1, ease: 'Quad.out' });
      this.tweens.add({ targets: foe.view, angle: { from: -4, to: 4 }, duration: 260, yoyo: true, repeat: 1, ease: 'Sine.inOut' });
      this.burst(foe.baseX + 12, foe.baseY - 32, 6);
    }
  }

  override update(_time: number, delta: number) {
    const dt = Math.min(0.05, delta / 1000); this.timeAcc += dt; this.bobAcc += dt;
    const motion = this.opponent.def.motion;
    if (motion?.type === 'frameSwap' && this.opponent.def.textures.length > 1) {
      if (this.bobAcc > motion.intervalMs / 1000) {
        this.bobAcc = 0; this.bobOnAlt = !this.bobOnAlt;
        const key = this.bobOnAlt ? this.opponentAltTexture : this.opponent.def.textures[0];
        if (key) this.opponent.view.setTexture(key);
      }
    }
  }
}
