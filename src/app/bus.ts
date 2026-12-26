/** Tiny typed event bus shared by Phaser scenes and the DOM/UI controller. */
export interface InteractableSnapshot {
  id: string; kind: 'wild' | 'landmark'; spiritId?: string; name: string; bubble: string; nearLabel: string; message?: string;
  x: number; y: number; screenX: number; screenY: number; bubbleLeftPct: number; bubbleTopPct: number; friend?: boolean;
}
export interface ExploreSnapshot {
  heroX: number; heroY: number; offsetY: number; camX: number; regionIndex: number; regionId: string; dir: string; moving: boolean;
  near: InteractableSnapshot | null; friendIds: string[]; wishCount: number; locked: boolean;
}
export type SfxName = 'click' | 'open' | 'close' | 'leaf' | 'correct' | 'wrong' | 'star' | 'reward' | 'bell' | 'step';
export interface BusEvents {
  'game:ready': void;
  'scene:loading-failed': string;
  'explore:state': ExploreSnapshot;
  'explore:interact': InteractableSnapshot;
  'explore:interact-request': void;
  'explore:virtual-dir': { dir: 'left' | 'right' | 'up' | 'down'; pressed: boolean };
  'explore:auto-approach': void;
  'explore:lock': boolean;
  'battle:fx': { effect: 'pat' | 'sunbloom' | 'opponent-bounce' | 'opponent-rest' | 'invite-bell' | 'opponent-happy'; reduceMotion?: boolean; text?: string };
  'ui:toast': { text: string; tone?: 'info' | 'good' | 'warm'; ms?: number };
  'ui:sfx': SfxName;
  'debug:teleport': number;
}
type Handler<T> = (payload: T) => void;
class Bus {
  private map = new Map<keyof BusEvents, Set<Handler<any>>>();
  on<K extends keyof BusEvents>(event: K, handler: Handler<BusEvents[K]>): () => void {
    let set = this.map.get(event); if (!set) { set = new Set(); this.map.set(event, set); }
    set.add(handler); return () => { set!.delete(handler); };
  }
  emit<K extends keyof BusEvents>(event: K, payload: BusEvents[K]): void {
    const set = this.map.get(event); if (!set) return;
    for (const h of [...set]) { try { h(payload); } catch (e) { console.error(`[bus:${String(event)}]`, e); } }
  }
}
export const bus = new Bus();
