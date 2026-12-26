import type { SpiritDefinition, SpiritDialogue } from './types';

/**
 * Resolve flavour copy for any wild spirit. A model tweak never touches these strings; a new spirit either inherits
 * these name/pronoun-aware defaults or overrides any line in its content-pack JSON `dialogue` object.
 */
export function spiritCopy(spirit: SpiritDefinition): Required<SpiritDialogue> {
  const name = spirit.name;
  const p = spirit.pronoun ?? '她';
  const d = spirit.dialogue ?? {};
  const fallback: Required<SpiritDialogue> = {
    chooseOpen: `想和我做朋友吗？先来一场星光切磋吧！`,
    chooseMid: `好温暖的阳光！我们继续玩吧！`,
    chooseLow: `再来一次，我就愿意和你做朋友啦！`,
    afterBasicFree: `嫩芽拍拍软软的、痒痒的！${name}的活力星少了一颗。`,
    afterEnhancedFree: `金色的阳光暖洋洋的！${name}的活力星少了两颗，好舒服呀。`,
    feedbackRest: `${name}打了个可爱的小哈欠，软乎乎地趴下来休息啦。${p}愿意和你做朋友哦！`,
    inviteIntro: `“你算得真认真！我的活力星都变成小星星啦，我要打个哈欠休息一下。如果你能答对一道默契题，我就愿意和你做好朋友，一起摇响星愿风铃！”`,
    inviteVoice: `${name}的活力星都变成小星星啦！${p}愿意和你做朋友，答对一道默契题，就可以邀请${p}啦。`,
    invitePrompt: `${name}想和你做朋友！答对这道默契题，一起摇响星愿风铃吧：`,
    inviteSuccessDesc: `${name}愿意和你一起在绒绒草原散步啦。以后想${p}的时候，就来花径找${p}玩吧！`,
    replayDesc: `你们又一起完成了一次温暖的星光切磋。${name}说：和你做朋友真开心！`,
    successNewVoice: `叮铃～星愿风铃响啦！${name}成为你的好朋友啦！`,
    successAgainVoice: `${name}说：和你一起玩真开心！`,
    successNewTitle: `新朋友：${name}！`,
    successAgainTitle: `${name}还是你的好朋友！`,
    friendMood: '想和你做朋友',
  };
  return { ...fallback, ...d };
}
