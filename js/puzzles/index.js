// 謎題註冊表：把節點 ID 對應到處理函式。
// 世界物件只呼叫 game.trigger('S03', { rope }),不需要知道任何謎題細節。

import { NODE_MAP } from '../state/nodes.js';
import { registerPrologue } from './prologue.js';
import { registerLight } from './light.js';
import { registerSound } from './sound.js';
import { registerPhysical } from './physical.js';
import { registerConverge } from './converge.js';
import { registerFinale } from './finale.js';

// 每個機關在「還不到時候」的反應：講的是它現在看起來怎樣，而不是「未解鎖」。
// 玩家試了不該試的東西，也應該得到一點關於這個房間的資訊。
const LOCKED_NODE = {
  P02: '燈沒亮，燈罩上的刻孔什麼也投不出來。',
  P03: '鍵盤沒有電，螢幕是暗的。',
  L01: '太暗了，只看得出牆上掛著三張海報。',
  L03: '鏡子只照得出你自己。',
  L04: '鏡子只照得出你自己。',
  S01: '太暗了，看不清票根上印了什麼。',
  S02: '唱機旁的架子是空的。也許有人會說該放什麼。',
  S04: '雕塑一動也不動，像在等別的聲音先說完。',
  M01: '太暗了，只摸得到天平冰涼的橫樑。',
  M02: '玻璃櫃鎖著，鎖孔很小。',
  M03: '少了最後一段，接不起來。',
  M04: '節點沒有反應。它認的好像不是手指。',
  M05: '側腹關得很緊，縫隙細細長長的。'
};
// 這些機關隨時都有反應，由它們自己決定說什麼（鐘繩拉了就該響）
const ALWAYS = new Set(['S03', 'G01']);

// 前置未完成時的角色化回應（避免用系統語氣說「未解鎖」）
const LOCKED_LINES = {
  L: '這一側的燈還沒亮。',
  S: '檔案櫃還鎖著。',
  M: '工作檯上的東西還沒輪到。',
  G: '自動機一動也不動。',
  F: '幕還沒有要開的意思。',
  P: '先把桌上的事做完。'
};

export function createPuzzles(ctx) {
  const handlers = new Map();
  const reg = (id, fn) => handlers.set(id, fn);

  registerPrologue(ctx, reg);
  registerLight(ctx, reg);
  registerSound(ctx, reg);
  registerPhysical(ctx, reg);
  registerConverge(ctx, reg);
  registerFinale(ctx, reg);

  // 只有最外層（玩家親手觸發）的那一次要結算「手上的道具有沒有用上」；
  // 機關內部互相呼叫（例如 L03 完成後自動接 L04）不算。
  let depth = 0;

  return {
    has(id) { return handlers.has(id); },

    trigger(id, extra = {}) {
      const handler = handlers.get(id);
      if (!handler) {
        console.warn(`[puzzles] 沒有註冊的節點：${id}`);
        return;
      }
      const items = ctx.items;
      // extra.auto：不是玩家伸手去碰（例如紫光照到海報），手上的道具不參與結算
      const held = depth === 0 && !extra?.auto ? items?.held : null;
      if (depth === 0) items?.beginTurn();
      depth++;
      try {
        const node = NODE_MAP.get(id);
        if (node && !ctx.store.isOpen(id) && !ALWAYS.has(id)) {
          ctx.audio.softClick();
          ctx.hud.say(LOCKED_NODE[id] || LOCKED_LINES[node.line] || '還沒有反應。', 3200);
        } else {
          handler(extra);
        }
      } catch (err) {
        console.error(`[puzzle:${id}]`, err);
        ctx.hud.toast('這個機關卡住了，可以用選單重試');
      } finally {
        depth--;
      }
      if (held && items.held === held && !items.usedThisTurn) {
        ctx.hud.toast(`${items.name(held)}在這裡派不上用場，先收起來了`);
        items.clear();
      }
    },

    ids() { return [...handlers.keys()]; }
  };
}
