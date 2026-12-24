// 光影線：UV 海報 → 肖像閉眼 → 鏡後星圖 → 濾片解讀 → 稜鏡導光 → 太陽徽記
// L01／L02／L05 在 3D 空間直接操作；L03／L04 是需要精細對位的近景面板。

import { el } from '../core/util.js';
import { panel } from '../ui/panel.js';
import { ANSWERS, MIRROR_MARKS } from '../config.js';
import { sameArray } from '../core/util.js';

const COVER_LABEL = { left: '左眼閉著', right: '右眼閉著', both: '兩眼都閉著' };
const YEARS = ['一九三七', '一九四一', '一九四四'];

export function registerLight(ctx, reg) {
  const { store, hud, audio, world, controls } = ctx;
  const gallery = world.gallery;

  // ── UV 燈：U 鍵開關。一束真的紫光，照到哪裡才看得到哪裡 ───────
  function applyUV(on) {
    world.uv.setOn(on);
    world.stage.setPoemLit(on || !store.challenge);
    document.body.classList.toggle('uv-on', on);
  }
  function setUV(on) {
    store.setFlag('uvOn', on);
    applyUV(on);
    audio.softClick();
    hud.toast(on ? 'UV 燈：開' : 'UV 燈：關');
  }
  ctx.toggleUV = () => setUV(!store.flag('uvOn', false));
  applyUV(!!store.flag('uvOn', false));

  // 牆上的隱形字跡：不擋主線，五個字連起來是林默的去處
  world.uv.onMark = (ink) => {
    const got = store.flag('uvMarks', []) || [];
    if (got.includes(ink.id)) return;
    const next = [...got, ink.id];
    store.setFlag('uvMarks', next);
    store.addClue('uv-marks');
    audio.whisper();
    hud.say(`牆上浮出一個「${ink.char}」字，底下一行小字：「${ink.line}」`, 5200);
    hud.toast(next.length >= 5 ? '五處字跡都找到了' : `隱形的字跡 ${next.length} / 5`);
  };

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyU' || e.repeat) return;
    if (!store.hasItem('uv-lamp')) { hud.toast('還沒有 UV 燈'); return; }
    ctx.toggleUV();
  });

  // ── L01 UV 海報 ───────────────────────────────────────────
  reg('L01', ({ poster } = {}) => {
    if (!store.hasItem('uv-lamp')) {
      hud.say(store.pick('白光下只是三張舊海報。', '白光下只是三張舊海報。抽屜裡的燈也許看得更多。'), 3600);
      return;
    }
    if (!store.flag('uvOn', false)) {
      if (store.challenge) hud.say('白光下只是三張舊海報，紙面卻有些地方特別亮。', 3600);
      else hud.toast('按 U 打開 UV 燈');
      return;
    }
    const seen = new Set(store.flag('postersSeen', []));
    const fresh = !seen.has(poster);
    if (typeof poster === 'number') seen.add(poster);
    store.setFlag('postersSeen', [...seen]);
    if (fresh) audio.whisper();
    hud.say(`${YEARS[poster]}年的海報底下浮出一雙眼睛${store.challenge ? '。' : `：${COVER_LABEL[ANSWERS.portraitOrder[poster]]}。`}`, 3400);

    if (seen.size >= 3 && !store.isDone('L01')) {
      store.addClue('portrait-order');
      store.complete('L01');
      gallery.showPortraitSpots(true);
      audio.success();
      hud.flash('ok');
      hud.setObjective(store.pick('三個年份，三雙不一樣的眼睛', '照年份，把三幅肖像的眼睛遮成海報的樣子（北牆右側）'));
      setTimeout(() => hud.say(store.pick(
        '三張都看過了。房間裡還有別的東西，也掛著這三個年份。',
        '一九三七閉左眼、一九四一閉右眼、一九四四兩眼都閉。北牆的肖像也掛著這三個年份。'
      ), 5200), 2600);
    }
  });

  // ── L02 肖像閉眼 ──────────────────────────────────────────
  reg('L02', ({ portrait, cover } = {}) => {
    if (store.isDone('L02')) return;
    // 三幅可以任意先後、隨時反悔；三幅都遮了才一起見真章
    const covers = (store.flag('covers') || [null, null, null]).slice();
    covers[portrait] = covers[portrait] === cover ? null : cover;
    store.setFlag('covers', covers);
    gallery.setPortraitCover(portrait, covers[portrait] || 'none');
    audio.tone({ freq: 520 + portrait * 90, dur: 0.3, gain: 0.1, type: 'triangle' });
    if (covers.some((c) => !c)) return;

    if (!sameArray(covers, ANSWERS.portraitOrder)) {
      store.setFlag('covers', [null, null, null]);
      gallery.errorFlash();
      audio.error();
      hud.flash('fail');
      hud.say('三幅肖像同時睜開了眼睛。', 3000);
      setTimeout(() => { if (!store.isDone('L02')) gallery.resetPortraits(); }, 380);
      return;
    }
    {
      gallery.litMirrorBack(true);
      audio.success();
      hud.flash('ok');
      store.complete('L02');
      hud.setObjective(store.pick('鏡子後面有東西亮著', '看看單向鏡後面亮著什麼（北牆右側）'));
      hud.say('鏡子後面亮起來了。', 3400);
      controls.glideTo([5.25, 1.62, -3.9], { hold: 1.1, move: [5.2, -2.3] });   // 站到鐘繩內側，鏡子前面才沒有東西擋著
    }
  });

  // ── L03 鏡後星圖 ──────────────────────────────────────────
  const CHART_A = [[92, 64], [188, 122], [126, 196]];
  const CHART_B = [[236, 78], [176, 168], [268, 202]];

  reg('L03', () => {
    if (!store.isDone('L02')) {
      hud.say('鏡子只照得出你自己。', 3000);
      return;
    }
    if (store.isDone('L03')) { ctx.game.trigger('L04'); return; }

    panel.open({
      id: 'L03',
      kicker: '光影畫廊',
      title: '鏡後星圖',
      subtitle: '星圖分成兩半。把兩片透明片拖到對應的圓環上。',
      wide: true,
      render(body, api) {
        const stage = el('div.chart-stage');
        const base = el('div.chart-base');
        // 底圖：雜訊星點 + 六個目標圓環
        for (let i = 0; i < 60; i++) {
          const x = (i * 97) % 340 + 8;
          const y = (i * 53) % 240 + 8;
          base.appendChild(el('span.chart-dot', { style: { left: `${x}px`, top: `${y}px`, opacity: String(0.18 + (i % 5) * 0.06) } }));
        }
        [...CHART_A, ...CHART_B].forEach(([x, y], i) => {
          base.appendChild(el('span.chart-ring', {
            style: { left: `${x}px`, top: `${y}px` },
            dataset: { group: i < 3 ? 'a' : 'b' }
          }));
        });
        // 挑戰模式多三個不相干的圓環：得看整片星形，不能一顆一顆猜
        if (store.challenge) {
          [[58, 178], [306, 128], [152, 34]].forEach(([x, y]) => base.appendChild(el('span.chart-ring', { style: { left: `${x}px`, top: `${y}px` } })));
        }
        stage.appendChild(base);

        const sheets = [
          { id: 'a', label: '透明片 甲', stars: CHART_A, start: [-74, 46] },
          { id: 'b', label: '透明片 乙', stars: CHART_B, start: [88, -38] }
        ];
        const placed = { a: false, b: false };

        for (const sheet of sheets) {
          const node = el('div.chart-sheet', { dataset: { id: sheet.id } }, [
            el('span.chart-sheet-label', { text: sheet.label })
          ]);
          sheet.stars.forEach(([x, y]) => {
            node.appendChild(el('span.chart-star', { style: { left: `${x}px`, top: `${y}px` } }));
          });
          let pos = { x: sheet.start[0], y: sheet.start[1] };
          const apply = () => { node.style.transform = `translate(${pos.x}px, ${pos.y}px)`; };
          apply();

          let dragging = false;
          let origin = { x: 0, y: 0 };
          node.addEventListener('pointerdown', (e) => {
            if (placed[sheet.id]) return;
            dragging = true;
            origin = { x: e.clientX - pos.x, y: e.clientY - pos.y };
            try { node.setPointerCapture(e.pointerId); } catch { /* 沒有作用中的指標時忽略 */ }
            node.classList.add('is-dragging');
          });
          node.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            pos = { x: e.clientX - origin.x, y: e.clientY - origin.y };
            apply();
          });
          const drop = () => {
            if (!dragging) return;
            dragging = false;
            node.classList.remove('is-dragging');
            if (Math.hypot(pos.x, pos.y) < 18) {
              pos = { x: 0, y: 0 };
              apply();
              placed[sheet.id] = true;
              node.classList.add('is-placed');
              audio.tone({ freq: 720, dur: 0.24, gain: 0.1, type: 'sine' });
              api.status(`${sheet.label} 對上了。`);
              if (placed.a && placed.b) done(api);
            } else {
              api.status('還沒對上，星點要落進圓環。');
            }
          };
          node.addEventListener('pointerup', drop);
          node.addEventListener('pointercancel', drop);
          stage.appendChild(node);
        }

        body.append(stage, panel.note(store.pick('兩片透明片都能拖曳。', '拖曳兩片透明片；對上後只會剩下三顆星與它們的刻度。')));
      }
    });

    function done(api) {
      api.ok('疊合後只剩三顆星，每顆旁邊都有一個刻度——但被紅藍雜訊蓋住了。');
      store.addClue('starmap');
      store.complete('L03');
      hud.setObjective(store.pick('刻度被紅藍雜訊蓋住了', '用紅濾片讀出鏡架刻度'));
      setTimeout(() => { panel.close(); ctx.game.trigger('L04'); }, 1800);
    }
  });

  // ── L04 濾片解讀 ──────────────────────────────────────────
  reg('L04', () => {
    if (!store.isDone('L03')) { ctx.game.trigger('L03'); return; }
    let filterOn = false;
    let rowsEl = null;
    const heldFilter = ctx.items?.held === 'red-filter';
    if (heldFilter) ctx.items.use();
    setTimeout(() => { if (heldFilter && panel.id === 'L04' && !store.isDone('L04')) applyFilter(null); }, 250);

    const opened = panel.open({
      id: 'L04',
      kicker: '光影畫廊',
      title: '刻度上的紅藍雜訊',
      subtitle: store.pick('三顆星旁的刻度，被一團紅藍雜訊蓋住了。', '三顆星旁的刻度互相干擾，需要濾掉一種顏色。'),
      // 挑戰模式：沒有現成的按鈕，要自己從身上拿出對的東西
      onItem(id, api) {
        if (id !== 'red-filter') return false;
        applyFilter(api);
        return true;
      },
      render(body, api) {
        const rows = el('div.filter-rows');
        // 三顆星各帶一個記號；和牆上鏡架旁的記號是同一套，順序刻意打散
        const fakes = ['80', '05', '19'];
        const noise = [2, 0, 1].map((k) => ({ mark: MIRROR_MARKS[k], real: String(ANSWERS.mirrorAngles[k]), fake: fakes[k] }));
        noise.forEach((n) => {
          rows.appendChild(el('div.filter-row', {}, [
            el('span.filter-label.filter-mark', { text: n.mark }),
            el('span.filter-stack', {}, [
              el('span.filter-fake', { text: n.fake }),
              el('span.filter-real', { text: n.real })
            ])
          ]));
        });

        rowsEl = rows;
        if (store.challenge) {
          body.append(rows);
          return;
        }
        const toggle = panel.button(store.hasItem('red-filter') ? '蓋上紅濾片' : '手上沒有紅濾片', () => {
          if (!store.hasItem('red-filter')) { api.fail('抽屜裡那片紅色的東西還沒拿。'); return; }
          filterOn = !filterOn;
          rows.classList.toggle('is-filtered', filterOn);
          toggle.textContent = filterOn ? '移開紅濾片' : '蓋上紅濾片';
          audio.softClick();
          if (filterOn && !store.isDone('L04')) done(api);
        });

        body.append(rows, el('div.panel-actions', {}, [toggle]),
          panel.note('紅色雜訊會被濾片吃掉，剩下的才是刻度。'));
      },
      onClose() {
        if (!store.isDone('L04') || store.flag('opticsSeen', false)) return;
        store.setFlag('opticsSeen', true);
        hud.say('北牆另一頭的光學台亮了。三面鏡架，三個記號。', 4200);
        controls.glideTo([-3.9, 1.5, -3.9], { hold: 1.1 });
      }
    });

    function applyFilter(api) {
      filterOn = true;
      rowsEl?.classList.add('is-filtered');
      audio.softClick();
      if (!store.isDone('L04')) done(api || opened);
    }

    function done(api) {
      api.ok(store.pick('紅色退掉了，剩下三個記號、三個刻度。', `刻度清楚了：${MIRROR_MARKS.map((m, i) => `${m} ${ANSWERS.mirrorAngles[i]}`).join('、')}。`));
      store.addClue('mirror-angles');
      store.complete('L04');
      gallery.setEmitter(true);
      hud.setObjective(store.pick('光學台的發射器亮了', '把三面鏡架轉成 ● 30° / ■ 60° / ▲ 45°（北牆左側光學台）'));
    }
  });

  // ── L05 稜鏡導光 ──────────────────────────────────────────
  reg('L05', ({ mirror } = {}) => {
    if (!store.isDone('L04')) {
      hud.toast('先讀出鏡架該轉幾度');
      return;
    }
    if (store.isDone('L05')) return;

    const angle = gallery.rotateMirror(mirror, 15);
    store.setFlag('mirrorAngles', gallery.angles.slice());
    audio.ratchet();
    audio.tone({ freq: 420 + angle, dur: 0.1, gain: 0.035, type: 'square', filter: { freq: 1600 } });
    hud.toast(`鏡架 ${MIRROR_MARKS[mirror]}：${angle}°`, 1200);

    const reach = gallery.beamReach();
    if (reach > 1) audio.tone({ freq: 900 + reach * 120, dur: 0.2, gain: 0.07, type: 'sine' });

    if (sameArray(gallery.angles, ANSWERS.mirrorAngles)) {
      gallery.openFrame();
      audio.success();
      audio.latch();
      hud.flash('ok');
      store.complete('L05');
      hud.setObjective('取走太陽徽記');
      hud.say('光束打中感光靶，畫框彈開了。', 4000);
      controls.glideTo([-1.95, 1.05, -3.9], { hold: 0.9 });
    }
  });

  reg('L05-take', () => {
    if (store.hasSigil('sun')) return;
    if (!store.isDone('L05')) { hud.toast('畫框還沒彈開'); return; }
    gallery.takeSigil();
    store.addSigil('sun');
    store.addClue('sun-digit');
    audio.chord([0, 2, 4]);
    hud.flash('ok');
    hud.toast('取得太陽徽記（背面刻著 4）');
    hud.setObjective(nextObjective(store));
  });
}

export function nextObjective(store) {
  const held = store.sigilCount();
  if (held >= 3) return '把三枚徽記放進中央自動機';
  const missing = [];
  if (!store.hasSigil('sun')) missing.push('光');
  if (!store.hasSigil('moon')) missing.push('聲');
  if (!store.hasSigil('star')) missing.push('物');
  return `還缺 ${missing.join('、')} 的徽記`;
}
