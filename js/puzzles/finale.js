// 最終抉擇：徽記總謎題 → 揭幕或落幕 → 集體謝幕
// 兩個結局都完成逃出，差別只在影片與尾聲；不把任一選擇判成失敗。

import { panel } from '../ui/panel.js';
import { keypad } from '../ui/widgets.js';
import { ANSWERS } from '../config.js';
import { SCRIPT } from '../state/nodes.js';
import { audio as A } from '../core/audio.js';
import { el, wait, formatClock } from '../core/util.js';
import { INKS } from '../world/uv.js';

export function registerFinale(ctx, reg) {
  const { store, hud, world, controls, menu } = ctx;
  const stage = world.stage;

  // ── F01 徽記總謎題 ────────────────────────────────────────
  reg('F01', () => {
    if (store.isDone('F01')) { hud.toast('櫃子已經開了，選一卷影片'); return; }
    store.addClue('finale-poem');

    panel.open({
      id: 'F01',
      kicker: '終幕櫃',
      title: '三位數的鎖',
      subtitle: store.pick('櫃門上刻著一句詩，三個主詞的位置是空的。', '「星先指路，日啟舞台，月最後落幕。」'),
      onItem(id) {
        if (id !== 'uv-lamp') return false;
        ctx.toggleUV?.();
        paintPoem();
        return true;
      },
      render(body, api) {
        poem = el('p.poem');
        paintPoem();
        const marks = el('div.sigil-recap');
        [['☀ 太陽', 4], ['☾ 月亮', 7], ['✦ 星星', 2]].forEach(([name, digit]) => {
          marks.appendChild(el('div.sigil-recap-item', {}, [
            el('span.sigil-recap-name', { text: name }),
            el('span.sigil-recap-digit', { text: String(digit) })
          ]));
        });
        const pad = keypad({
          length: 3,
          hint: store.pick('', '詩句給的是排列順序。'),
          onSubmit(value, actions) {
            if (value === ANSWERS.finaleCode) {
              api.ok('投影機與兩卷影片同時通電。');
              A.latch();
              store.complete('F01');
              hud.flash('ok');
              hud.setObjective('選一卷影片放進投影機：公開，或保護');
              setTimeout(() => panel.close(), 1600);
            } else {
              actions.clear();
              api.fail(store.pick('沒有反應。', '沒有反應。三枚徽記的數字都還在，順序再看一次詩句。'));
            }
          }
        });
        body.append(poem, marks, pad.root);
      },
      onClose() { poem = null; }
    });
  });

  // 詩句的三個記號只在紫光下看得到（引導模式直接寫出來）
  let poem = null;
  function paintPoem() {
    if (!poem) return;
    const lit = !store.challenge || !!store.flag('uvOn', false);
    const blank = (mark) => el('span.poem-mark', { class: `poem-mark${lit ? ' is-lit' : ''}`, text: lit ? mark : '＿' });
    poem.replaceChildren(blank('✦'), '先指路，', blank('☀'), '啟舞台，', blank('☾'), '最後落幕。');
  }
  store.on('flag', ({ key }) => { if (key === 'uvOn') paintPoem(); });

  // ── F02 揭幕或落幕 ────────────────────────────────────────
  reg('F02', async ({ reel } = {}) => {
    if (!store.isDone('F01') || store.isDone('F02')) return;

    store.setFlag('ending', reel);
    store.complete('F02');
    hud.setCinematic(true);
    controls.frozen = true;

    if (store.flag('uvOn', false)) ctx.toggleUV?.();
    stage.playFilm(reel);
    world.room.setHush(true);          // 放映時全場收暗
    // 站到人偶旁邊，銀幕前面沒有東西擋著
    controls.glideTo([0, 1.68, -3.9], { dur: 1.7, hold: 0, move: [-1.5, -1.5] });
    A.startDrone({ id: 'projector', freq: 2200, gain: 0.02, type: 'bandpass', noise: true });
    const script = SCRIPT.finale[reel === 'reveal' ? 'reveal' : 'protect'];
    hud.say(`影片「${reel === 'reveal' ? '公開' : '保護'}」裝上了投影機。北牆亮了起來。`, 3600);
    await wait(3400);
    for (const [i, line] of script.film.entries()) {
      stage.filmScene(i);
      hud.say(line, 4400);
      await wait(4200);
    }
    hud.clearSubtitle();
    A.stopDrone('projector');
    stage.stopFilm();
    world.room.setHush(false);
    controls.frozen = false;
    hud.setCinematic(false);
    stage.showBowMarks(true);
    hud.setObjective('站到弧線上，拉下兩側的幕繩');
    hud.say('出口的謝幕標記亮了。兩條幕繩要同時受力。', 4600);
  });

  // ── F03 集體謝幕 ──────────────────────────────────────────
  const pulled = [0, 0];

  reg('F03', async ({ rope } = {}) => {
    if (!store.isDone('F02') || store.isDone('F03')) return;
    pulled[rope] = performance.now();
    stage.pullCurtainRope(rope);
    A.tone({ freq: 180, dur: 0.4, gain: 0.12, type: 'triangle' });

    const other = rope === 0 ? 1 : 0;
    const gap = Math.abs(pulled[rope] - pulled[other]);
    const WINDOW = 3000;               // 一個人也拉得完的時間窗
    if (!pulled[other] || gap > WINDOW) {
      hud.toast(`${rope === 0 ? '左' : '右'}繩受力中 —— 三秒內拉下另一條`);
      hud.setObjective('趁左右兩條幕繩都還受力時拉下另一條');
      return;
    }

    store.complete('F03');
    hud.setCinematic(true);
    controls.frozen = true;
    // 幕拉開，台下是空的觀眾席——第一排正中間，放著一頂帽子
    await controls.glideTo([0, 1.3, 3.98], { dur: 1.2, hold: 0, move: [0, 1.9] });
    A.curtain();
    stage.openCurtain();
    world.room.setSpotlight(true);
    hud.flash('ok');
    await wait(3400);
    const found = (store.flag('uvMarks', []) || []).length;
    if (found >= INKS.length) hud.say('「我在觀眾席。」第一排正中間，那頂帽子還是溫的。', 4600);
    else hud.say('台下一個人也沒有。第一排正中間的座位上，放著一頂帽子。', 4200);
    await wait(3600);
    hud.clearSubtitle();
    A.applause(3.6);
    await hud.banner('謝幕', '第十三幕，完成');
    await wait(500);

    const ending = store.flag('ending', 'reveal');
    const script = SCRIPT.finale[ending] || SCRIPT.finale.reveal;
    store.setEnding(ending);
    hud.setCinematic(false);
    await ctx.cinema.ending({
      title: script.title,
      sub: script.sub,
      lines: found >= INKS.length ? [...script.lines, SCRIPT.finale.seat] : script.lines,
      stats: { time: formatClock(store.state.elapsed), hints: store.hintsUsed() }
    });
    controls.frozen = false;
    menu.showEnding(ending);
  });
}
