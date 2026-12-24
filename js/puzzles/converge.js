// 中央合流：三徽記 → 日誌差異 → 還原布景 → 視角合字 → 腳步序列
// G04 與 G05 完全靠身體：站對位置、看對方向、用走位輸入答案。

import { el, wait } from '../core/util.js';
import { panel } from '../ui/panel.js';
import { ANSWERS } from '../config.js';
import { SCRIPT } from '../state/nodes.js';
import { audio as A } from '../core/audio.js';
import { VIEWPOINT } from '../world/stage.js';
import { artCanvas } from '../ui/art.js';

// 三份排練稿：都像真的，只有一份是最後一場的樣子。
// 半張照片拍到了椅子與傘；照片缺的那一角（立鏡）由對得上的那份稿子補完。
const DRAFTS = [
  { id: 'a', label: '稿 甲', lines: ['椅子朝左。', '傘收著，靠在傘座上。', '立鏡以鏡背對著觀眾。'] },
  { id: 'b', label: '稿 乙', lines: ['椅子朝右。', '傘打開。', '立鏡正對觀眾。'] },
  { id: 'c', label: '稿 丙', lines: ['椅子朝左。', '傘打開。', '立鏡斜對觀眾。'] }
];
const TRUE_DRAFT = 'c';

export function registerConverge(ctx, reg) {
  const { store, hud, world, engine, camera, controls } = ctx;
  const stage = world.stage;
  const automaton = world.automaton;

  // ── G01 三徽記合流 ────────────────────────────────────────
  reg('G01', async () => {
    if (store.isDone('G01')) {
      if (!store.isDone('G02')) automaton.offerJournal();
      return;
    }
    if (store.sigilCount() < 3) {
      A.softClick();
      const n = store.sigilCount();
      hud.say(n ? `三個槽，手上有 ${n} 枚合得進去的東西。它在等全部到齊。` : '胸口有三個空槽：太陽、月亮、星星。形狀各不相同。', 3800);
      return;
    }

    hud.setCinematic(true);
    controls.frozen = true;
    for (const kind of ['sun', 'moon', 'star']) {
      automaton.setSlot(kind, true);
      A.latch();
      A.tone({ freq: { sun: 392, moon: 466, star: 587 }[kind], dur: 0.9, gain: 0.12, type: 'triangle' });
      await wait(700);
    }
    world.room.flicker(1.1);
    automaton.awaken();
    A.chord([0, 2, 4], 0.09);
    await wait(900);
    automaton.nod();
    automaton.offerJournal();
    store.complete('G01');
    controls.frozen = false;
    hud.setCinematic(false);
    hud.flash('ok');
    world.room.setAct(2);              // 光線往房間中央收
    await ctx.cinema.interlude({
      kicker: '第 二 幕',
      title: '重演',
      sub: '把房間恢復成最後一場排練開始前的樣子'
    });
    await hud.sequence(SCRIPT.journalReveal, 3200);
    if (!store.isDone('G02')) hud.setObjective(store.pick('自動機的手上有三份日誌', '比較自動機手上的三份排練日誌'));
  });

  // ── G02 日誌差異 ──────────────────────────────────────────
  reg('G02', () => {
    if (!store.isDone('G01')) { hud.toast('自動機還沒醒'); return; }
    if (store.isDone('G02')) {
      hud.toast('稿丙：椅子朝左、傘打開、立鏡斜對觀眾');
      return;
    }

    let slot = null;
    panel.open({
      id: 'G02',
      kicker: '自動機遞出來的',
      title: '三份排練日誌',
      subtitle: '「第十三幕開始前，台上該是這個樣子。」三份都有他的簽名，寫的卻不一樣。只有一份是真的。',
      wide: true,
      onItem(id, api) {
        if (id !== 'half-photo') return false;
        placePhoto(api);
        return true;
      },
      render(body, api) {
        slot = el('div.photo-slot', {}, [el('p', { text: '（光看字，分不出哪一份是真的）' })]);
        const cols = el('div.journal-cols', {}, DRAFTS.map((d) => el('div.journal-col.draft', { dataset: { draft: d.id } }, [
          el('p.journal-head', { text: d.label }),
          ...d.lines.map((t) => el('p.journal-token.is-static', { text: t })),
          el('p.draft-sign', { text: '——林默' }),
          el('button.btn.btn--ghost.draft-pick', { type: 'button', text: '就是這一份', onclick: () => choose(d.id, api) })
        ])));
        body.append(slot, cols);
        // 引導模式直接把照片擺上來；挑戰模式要自己想到身上有這樣東西
        if (!store.challenge && store.hasItem('half-photo')) placePhoto(null);
      }
    });

    function placePhoto(api) {
      if (store.flag('photoPlaced') && slot.querySelector('canvas')) return;
      store.setFlag('photoPlaced', true);
      slot.replaceChildren(artCanvas('half-photo'), el('p', { text: '半張照片。右邊那一角被撕掉了。' }));
      api?.status('照片放在三份稿子上面。');
      A.softClick();
    }

    function choose(id, api) {
      if (store.isDone('G02')) return;
      if (!slot.querySelector('canvas')) { api.fail('光憑字跡分不出來。得有樣東西可以對照。'); return; }
      if (id !== TRUE_DRAFT) { api.fail('和照片對不上。'); return; }
      document.querySelector(`.draft[data-draft="${id}"]`)?.classList.add('is-true');
      done(api);
    }

    function done(api) {
      api.ok('對上了。照片缺掉的那一角，稿子替它說完。');
      A.success();
      store.addClue('journal-diff');
      store.complete('G02');
      stage.showOutlines(true);
      automaton.takeJournal();
      hud.flash('ok');
      hud.setObjective(store.pick('把台上擺回那一晚的樣子', '台上三件道具：椅子朝左、傘打開、立鏡斜對觀眾（左右從觀眾席看）'));
      setTimeout(() => panel.close(), 2400);
    }
  });

  // ── G03 還原布景 ──────────────────────────────────────────
  // 每件道具一下一格、會循環。全部停在對的姿態約 0.7 秒才算數，
  // 路過對的組合不會誤觸，玩家也來得及看清楚自己擺成了什麼。
  let settleTimer = 0;
  reg('G03', ({ prop } = {}) => {
    if (!store.isDone('G02')) { hud.toast('還不知道該擺成什麼樣'); return; }
    if (store.isDone('G03')) return;

    const value = stage.toggleProp(prop);
    store.setFlag('propState', { ...stage.state });
    A.ratchet();
    A.noiseBurst({ dur: 0.35, gain: 0.05, freq: 420, type: 'lowpass' });
    const wanted = ANSWERS.restore[prop];
    if (value === wanted && !store.challenge) {
      A.tone({ freq: 560, dur: 0.3, gain: 0.1, type: 'triangle' });
      hud.toast(`${{ chair: '椅', umbrella: '傘', mirror: '鏡' }[prop]} 就位`);
    }

    clearTimeout(settleTimer);
    if (!stage.isRestored()) return;
    settleTimer = setTimeout(() => {
      if (!stage.isRestored() || store.isDone('G03')) return;
      world.room.flicker(0.5);
      store.complete('G03');
      world.room.setSpotlight(true);
      stage.showMarker(true);
      stage.showStrokes(true);
      stage.showOutlines(false);
      A.success();
      hud.flash('ok');
      setTimeout(async () => {
        await hud.sequence(SCRIPT.perspectiveHint, 3200);
        if (!store.isDone('G04')) hud.setObjective(store.pick('聚光燈在地上留下一個圓點', '站進聚光燈圓點，面向北牆'));
      }, 600);
    }, 700);
  });

  // ── G04 視角合字 ──────────────────────────────────────────
  let holdAlign = 0;
  const forward = { x: 0, y: 0, z: 0 };

  engine.onUpdate((dt) => {
    if (!store.isDone('G03') || store.isDone('G04')) return;
    const dx = camera.position.x - VIEWPOINT.x;
    const dz = camera.position.z - VIEWPOINT.z;
    const dist = Math.hypot(dx, dz);

    const dir = camera.getWorldDirection ? camera.getWorldDirection(ctx.tmpVec) : null;
    if (dir) { forward.x = dir.x; forward.y = dir.y; forward.z = dir.z; }
    const facing = -forward.z;            // 與 -Z 的一致度
    const posScore = Math.max(0, 1 - dist / 0.75);
    const dirScore = Math.max(0, (facing - 0.9) / 0.1);
    const score = Math.min(1, posScore * dirScore);

    stage.setAlignment(score);

    // 挑戰模式不給量表：筆畫自己會越來越亮
    if (store.challenge) { /* 看筆畫的亮度就好 */ }
    else if (dist < 1.8) {
      hud.showMeter('視角合字', score, score > 0.98 ? '對上了' : (posScore < 0.4 ? '再走進圓點' : '把視線放平、正對北牆'));
    } else {
      hud.hideMeter();
    }

    if (dist < 0.4 && facing > 0.97) {      // 約 14°：「2」在下方，低頭找它時不該被判成沒對準
      holdAlign += dt;
      if (holdAlign > 0.7) {
        holdAlign = 0;
        stage.lockDigits();
        stage.showPlates(true);
        store.addClue('perspective');
        store.complete('G04');
        A.chord([3, 1, 4], 0.07);
        hud.flash('ok');
        hud.hideMeter();
        hud.say(store.pick('散落的線段合成了五個數字。腳邊的地板上，也有東西亮了起來。', `散落的線段合成五個數字：${ANSWERS.perspectiveDigits.split('').join('-')}`), 5200);
        hud.setObjective(store.pick('五個數字，五個腳印', '依 2-5-1-4-3 站上五個腳印，每個停一下'));
      }
    } else {
      holdAlign = Math.max(0, holdAlign - dt * 2);
    }
  });

  // ── G05 腳步序列 ──────────────────────────────────────────
  // 判定是「站上去停一下」而不是「碰到就算」，
  // 否則走去下一個腳印時會刷過旁邊的腳印，被判成踩錯。
  let onPlate = null;
  let dwell = 0;
  let counted = false;

  engine.onUpdate((dt) => {
    if (!store.isDone('G04') || store.isDone('G05')) return;
    const n = stage.plateUnder(camera.position.x, camera.position.z);

    if (n !== onPlate) {
      onPlate = n;
      dwell = 0;
      counted = false;
      return;
    }
    if (n == null || counted) return;

    const seqNow = store.flag('footSeq', []) || [];
    const isWrong = n !== ANSWERS.footsteps[seqNow.length];

    dwell += dt;
    stage.setPlateDwell(n, Math.min(1, dwell / 0.75), isWrong && !store.challenge);
    if (isWrong && !store.challenge && dwell > 0.3 && dwell < 0.32) hud.toast('這不是下一個腳印');
    if (dwell < 0.75) return;      // 站定才算一步；路過不會誤觸
    counted = true;

    const seq = seqNow;
    const expected = ANSWERS.footsteps[seq.length];

    if (n !== expected) {
      store.setFlag('footSeq', []);
      stage.resetPlates();
      stage.plateErrorFlash();
      A.error();
      hud.flash('fail');
      hud.toast(store.pick('地板上的光一起熄了', `踩到 ${n}，序列清除`));
      return;
    }

    const next = seq.concat(n);
    store.setFlag('footSeq', next);
    stage.litPlate(n, true);
    A.drum();
    hud.toast(next.join('-'));

    if (next.length === ANSWERS.footsteps.length) {
      store.setFlag('footSeq', []);
      store.complete('G05');
      stage.openNiche();
      stage.showStrokes(false);          // 數字用完就收，後面放映時不擋銀幕
      A.latch();
      A.success();
      hud.flash('ok');
      world.room.setAct(3);
      setTimeout(async () => {
        // 先看著櫃子從台板下升起來，字卡才進場
        A.noiseBurst({ dur: 1.8, gain: 0.12, freq: 160, type: 'lowpass' });
        await controls.glideTo([0, 1.15, 3.75], { dur: 1.1, hold: 1.3 });
        await ctx.cinema.interlude({
          kicker: '第 三 幕',
          title: '選擇',
          sub: '終幕櫃開了。證據在裡面，林默也在等你們的答案'
        });
        if (!store.isDone('F01')) hud.setObjective(store.pick('幕前升起了一座櫃子', '終幕櫃：先解開三位數，再選一卷影片'));
      }, 700);
    }
  });
}
