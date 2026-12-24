// 聲音線：票根電話 → 聲紋唱片 → 五條鐘繩 → 靜默進度 → 月之留言 → 月亮徽記
// S03／S04 是本作最「空間」的兩個聲音謎題，都在 3D 場景裡直接進行。

import { el, wait } from '../core/util.js';
import { panel } from '../ui/panel.js';
import { orderList, rotaryDial } from '../ui/widgets.js';
import { ANSWERS } from '../config.js';
import { SCRIPT } from '../state/nodes.js';
import { audio as A, VOICE_SPECS } from '../core/audio.js';
import { nextObjective } from './light.js';

const TICKETS = [
  { id: 't1', year: 1944, title: '票根 · 一九四四年 十一月 三日', meta: '座位 2 排 12 號' },
  { id: 't2', year: 1937, title: '票根 · 一九三七年 六月 十二日', meta: '座位 4 排 03 號' },
  { id: 't3', year: 1941, title: '票根 · 一九四一年 二月 八日', meta: '座位 1 排 21 號' },
  { id: 't4', year: 1943, title: '票根 · 一九四三年 九月 廿一日', meta: '座位 7 排 07 號' }
];
const TICKET_ORDER = ['t2', 't3', 't4', 't1'];   // 依日期由早到晚 → 座位 4 1 7 2

// 五張唱片：voice = VOICE_SPECS 索引（0 最年輕），rope = 槽位號
const RECORDS = [
  { id: 'r1', title: '唱片 甲', meta: '片心印著 3', voice: 4, rope: 3 },
  { id: 'r2', title: '唱片 乙', meta: '片心印著 4', voice: 0, rope: 4 },
  { id: 'r3', title: '唱片 丙', meta: '片心印著 1', voice: 3, rope: 1 },
  { id: 'r4', title: '唱片 丁', meta: '片心印著 5', voice: 2, rope: 5 },
  { id: 'r5', title: '唱片 戊', meta: '片心印著 2', voice: 1, rope: 2 }
];

// 挑戰模式的手寫紙條：說清楚規則，但要自己把它翻成動作
const TICKET_NOTE = '要找我，就照我們見面的先後，一排一排撥。';

/** 聲紋：畫出這個聲音的波形。年輕＝又密又整齊，年長＝又疏又毛。聽不清楚的人也能用看的 */
function voicePrint(index) {
  const spec = VOICE_SPECS[index];
  const c = el('canvas.voice-print', { width: 220, height: 44, 'aria-hidden': 'true' });
  const g = c.getContext('2d');
  g.strokeStyle = '#a9c2dc';
  g.lineWidth = 1.6;
  g.beginPath();
  let seed = index * 97 + 13;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  for (let x = 0; x <= 220; x++) {
    const envelope = 0.35 + 0.65 * Math.abs(Math.sin((x / 220) * Math.PI * (spec.rate * 0.9)));
    const y = 22 + Math.sin(x * spec.base * 0.0046) * 15 * envelope + rnd() * spec.rough * 34;
    if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  return c;
}

export function registerSound(ctx, reg) {
  const { store, hud, audio, world, engine, controls, interaction } = ctx;
  const sound = world.sound;
  const at = (id) => A.spot(id, sound.spots[id]);
  const bellAt = (i) => A.spot(`bell-${i}`, sound.spots.bell(i));

  // ── S01 票根電話 ──────────────────────────────────────────
  reg('S01', () => {
    if (store.isDone('S01')) { playMessage(); return; }
    if (store.challenge) { openTicketsPlain(); return; }
    panel.open({
      id: 'S01',
      kicker: '聲音檔案區',
      title: '票根與轉盤電話',
      subtitle: '四張票根、四個座位號。先決定順序，再撥號。',
      wide: true,
      render(body, api) {
        const stage = el('div.two-col');
        const left = el('div');
        const right = el('div');

        const list = orderList({
          items: TICKETS.map((t) => ({ id: t.id, title: t.title, meta: t.meta })),
          submitLabel: '照這個順序排好',
          onSubmit(order, actions) {
            if (order.join() === TICKET_ORDER.join()) {
              const number = order.map((id) => TICKETS.find((t) => t.id === id).meta.match(/座位 (\d)/)[1]).join('');
              api.ok(`票根排好了，座位號連成 ${number}。`);
              right.replaceChildren(dialBlock(api, number));
              A.tone({ freq: 760, dur: 0.3, gain: 0.1, type: 'sine' });
            } else {
              actions.reset();
              api.fail('日期還沒排對，順序已重設。');
            }
          }
        });
        left.append(el('h3.panel-h3', { text: '一、依日期排序' }), list.root);
        right.append(el('h3.panel-h3', { text: '二、撥號' }), panel.note('先把票根排好，號碼才會出現。'));
        stage.append(left, right);
        body.append(stage);

        function dialBlock(api2, number) {
          const wrap = el('div');
          const dial = rotaryDial({
            length: 4,
            onSubmit(value, actions) {
              if (value === number && value === ANSWERS.phoneNumber) {
                api2.ok('電話接通了。');
                setTimeout(() => { panel.close(); playMessage(); }, 900);
              } else {
                actions.clear();
                api2.fail('只有嘟嘟聲。掛掉重撥。');
              }
            }
          });
          wrap.append(el('h3.panel-h3', { text: '二、撥號' }), dial.root);
          return wrap;
        }
      }
    });
  });

  // 挑戰模式：票根與轉盤一起擺在桌上。怎麼從票根變成號碼，要自己想。
  function openTicketsPlain() {
    panel.open({
      id: 'S01',
      kicker: '聲音檔案區',
      title: '票根與轉盤電話',
      subtitle: '桌上散著四張票根，底下壓著一張手寫的紙條。電話還有電。',
      wide: true,
      render(body, api) {
        const stubs = el('div.ticket-grid', {}, TICKETS.map((t) => el('div.ticket', {}, [
          el('p.ticket-title', { text: t.title.replace('票根 · ', '') }),
          el('p.ticket-meta', { text: t.meta })
        ])));
        const dial = rotaryDial({
          length: 4,
          onSubmit(value, actions) {
            if (value === ANSWERS.phoneNumber) {
              api.ok('電話接通了。');
              setTimeout(() => { panel.close(); playMessage(); }, 900);
            } else {
              actions.clear();
              api.fail('只有嘟嘟聲。掛掉重撥。');
            }
          }
        });
        body.append(el('div.two-col', {}, [
          el('div', {}, [stubs, el('p.hand-note', { text: `「${TICKET_NOTE}」` })]),
          dial.root
        ]));
      }
    });
  }

  async function playMessage() {
    store.addClue('phone-order');
    hud.setCinematic(true);
    await A.phoneRing(2, at('phone'));
    for (const line of SCRIPT.phoneMessage) {
      hud.say(line, 3400);
      A.speak(3, 2.4, at('phone'));
      await wait(3200);
    }
    hud.clearSubtitle();
    hud.setCinematic(false);
    store.addClue('voice-ages');
    if (store.complete('S01')) {
      hud.flash('ok');
      hud.setObjective(store.pick('電話裡的人提到了唱片', '把五張唱片依聲音年齡排序（聲紋唱機）'));
    }
  }

  // ── S02 聲紋唱片 ──────────────────────────────────────────
  reg('S02', () => {
    if (!store.isDone('S01')) {
      hud.say('唱機是空的。也許電話裡的人會說該放什麼。', 3400);
      return;
    }
    if (store.isDone('S02')) { hud.toast(`片心的號碼依序是 ${ANSWERS.bellSequence.join('、')}`); return; }

    panel.open({
      id: 'S02',
      kicker: '聲音檔案區',
      title: '聲紋唱片',
      subtitle: store.pick('五張唱片、五個空槽。', '五張唱片、五個年紀，說的是同一句話。從最年輕排到最年長。'),
      wide: true,
      render(body, api) {
        const shuffled = [RECORDS[0], RECORDS[2], RECORDS[3], RECORDS[1], RECORDS[4]];
        const list = orderList({
          items: shuffled.map((r) => ({
            id: r.id,
            title: r.title,
            meta: r.meta,
            media: () => voicePrint(r.voice),
            action: { label: '試聽', onClick: () => A.speak(r.voice, 1.9, at('gram')) }
          })),
          slotLabels: store.challenge ? ['第一槽', '第二槽', '第三槽', '第四槽', '第五槽'] : ['最年輕', '第二', '第三', '第四', '最年長'],
          submitLabel: '放上唱盤',
          onSubmit(order, actions) {
            const correct = RECORDS.slice().sort((a, b) => a.voice - b.voice).map((r) => r.id);
            if (order.join() === correct.join()) {
              const ropes = order.map((id) => RECORDS.find((r) => r.id === id).rope);
              api.ok(store.pick('五個聲音接成了一句話。片心的號碼由上到下亮了一遍。', `每放對一張就亮一格。片心的號碼讀出來是 ${ropes.join('-')}。`));
              A.chord([0, 2, 4]);
              store.addClue('bell-order');
              store.complete('S02');
              hud.flash('ok');
              hud.setObjective(store.pick('「那也是鐘的順序。」', '依 4-2-5-1-3 拉下五條鐘繩'));
              // 挑戰模式不替玩家收面板：號碼就在眼前，看完自己退開
              if (!store.challenge) setTimeout(() => {
                panel.close();
                hud.say('鐘繩就在唱機旁邊，天花板垂下來的那五條。', 4200);
              }, 2200);
            } else {
              actions.reset();
              api.fail('唱針跳了一下，順序已清除。');
            }
          }
        });
        body.append(list.root, panel.note('按「試聽」聽聲音，或看片套上的聲紋；用箭頭調整順序。'));
      }
    });
  });

  // ── S03 五條鐘繩 ──────────────────────────────────────────
  reg('S03-replay', async () => {
    // 挑戰模式：指揮台要用指揮棒敲一下才會重播（抽屜裡那根短棒的用處）
    if (store.challenge) {
      if (ctx.items?.held !== 'baton') {
        hud.say('一座小小的指揮台，台面有五道刻痕，像在等誰打拍子。', 3600);
        return;
      }
      ctx.items.use();
    }
    if (!store.isDone('S02')) { hud.toast('還沒有可播的順序'); return; }
    hud.toast('重播音序');
    sound.showSequenceLights(ANSWERS.bellSequence, 620);
    await A.playBellSequence(ANSWERS.bellSequence, 0.62, bellAt);
  });

  reg('S03', ({ rope } = {}) => {
    sound.pullRope(rope);
    A.bell(rope, { out: bellAt(rope) });
    if (store.isDone('S03')) return;
    if (!store.isDone('S02')) {
      hud.say('鐘響了，又靜下來。單獨一聲，好像沒有意義。', 3000);
      return;
    }

    sound.flashRope(rope, true);
    setTimeout(() => sound.flashRope(rope, false), 380);

    const input = (store.flag('bellInput', []) || []).concat(rope + 1);
    const expected = ANSWERS.bellSequence;
    const ok = input.every((v, i) => v === expected[i]);

    // 挑戰模式：五聲都拉完才評斷，不能一條一條試出來
    if (!ok && store.challenge && input.length < expected.length) {
      store.setFlag('bellInput', input);
      hud.toast('●'.repeat(input.length) + '○'.repeat(expected.length - input.length), 1500);
      return;
    }

    if (!ok) {
      store.setFlag('bellInput', []);
      sound.errorFlash();
      A.error();
      hud.flash('fail');
      hud.toast(store.pick('五聲鐘響各散各的，沒有合在一起', '紅閃一下，輸入清除了'));
      return;
    }

    store.setFlag('bellInput', input);
    hud.toast(store.pick('●'.repeat(input.length) + '○'.repeat(expected.length - input.length), input.join('-')), 1500);

    if (input.length === expected.length) {
      store.setFlag('bellInput', []);
      store.complete('S03');
      store.addClue('silence-hint');
      setTimeout(async () => {
        A.chord([0, 2, 4, 1], 0.05);
        hud.flash('ok');
        await hud.sequence(SCRIPT.bellChord, 3200);
        hud.setObjective(store.pick('「現在，聽見寂靜。」', '讓房間聽見寂靜（耳朵雕塑）'));
      }, 500);
    }
  });

  // ── S04 靜默進度 ──────────────────────────────────────────
  let listening = false;
  let progress = 0;
  let grace = 0;
  let micMode = false;
  let lastTick = 0;

  function enterSilence() {
    if (listening) return;
    listening = true;
    progress = 0;
    grace = 0.9;
    interaction.setEnabled(false);
    world.room.setHush(true);          // 房間屏住呼吸：全場收暗，只剩那一圈燈
    document.body.classList.add('mode-silence');
    A.startDrone({ id: 'silence', freq: 52, gain: 0.05 });
    const touchMode = document.documentElement.classList.contains('touch-mode');
    hud.say(touchMode
      ? '把手指離開螢幕，不要移動。想改用麥克風判定，點下方的「麥克風」。'
      : '不要移動、不要點擊。想改用麥克風判定就按 M；按 Esc 離開。', 5200);
    hud.setModeBar([
      { id: 'mic', label: '麥克風', sub: 'M', onPress: (btn) => enableMic(btn) },
      { id: 'exit', label: '離開', sub: 'Esc', lead: true, onPress: () => exitSilence() }
    ]);
    window.addEventListener('keydown', onKey);
  }

  async function enableMic(btn) {
    if (micMode) return;
    const ok = await A.mic.start();
    micMode = ok;
    btn?.classList.toggle('is-on', ok);
    // 按按鈕本身也算「動作」：重新給一點緩衝，不讓這一下把進度扣掉
    grace = 0.8;
    hud.toast(ok ? '麥克風已啟用：現在真的要安靜' : '沒有麥克風權限，改用「不動」判定');
  }

  function exitSilence(success = false) {
    if (!listening) return;
    listening = false;
    world.room.setHush(false);
    interaction.setEnabled(true);
    document.body.classList.remove('mode-silence');
    A.stopDrone('silence');
    hud.hideMeter();
    hud.setModeBar(null);
    window.removeEventListener('keydown', onKey);
    if (!success) sound.setSilenceProgress(0);
  }

  async function onKey(e) {
    if (!listening) return;
    if (e.code === 'Escape') { exitSilence(); return; }
    if (e.code === 'KeyM' && !micMode) {
      await enableMic(document.querySelector('.mode-key[data-id="mic"]'));
    }
  }

  reg('S04', () => {
    if (store.isDone('S04')) {
      hud.toast('它已經聽夠了');
      return;
    }
    if (!store.isDone('S03')) {
      hud.say('雕塑一動也不動。也許要先讓鐘聲說完。', 3400);
      return;
    }
    enterSilence();
  });

  engine.onUpdate((dt, elapsed) => {
    if (!listening) return;
    if (grace > 0) { grace -= dt; hud.showMeter('靜默感測', 0, '準備'); return; }

    const moved = controls.moving || controls.idleTime < 0.28;
    const loud = micMode && A.mic.level() > 0.075;
    const quiet = !moved && !loud;

    progress += (quiet ? dt / ANSWERS.silenceSeconds : -dt * 0.7 / ANSWERS.silenceSeconds);
    progress = Math.max(0, Math.min(1, progress));
    sound.setSilenceProgress(progress);
    hud.showMeter(
      micMode ? '靜默感測 · 麥克風' : '靜默感測',
      progress,
      quiet ? `${(progress * ANSWERS.silenceSeconds).toFixed(1)} / ${ANSWERS.silenceSeconds} 秒` : '退回中'
    );

    if (quiet && elapsed - lastTick > 0.85) {
      lastTick = elapsed;
      A.silenceTick(progress);
    }

    if (progress >= 1) {
      exitSilence(true);
      sound.openCompartment();
      A.latch();
      A.success();
      hud.flash('ok');
      store.complete('S04');
      hud.setObjective(store.pick('牆腳有東西彈開了', '播放暗格裡的迷你留聲機'));
      hud.say('一整圈燈都亮了。雕塑底下彈開一個暗格。', 4200);
      controls.glideTo([5.7, 0.62, 3.0], { hold: 0.9 });
    }
  });

  // ── S05 月之留言 ──────────────────────────────────────────
  reg('S05', async () => {
    if (store.isDone('S05')) { sound.revealMoonSigil(); return; }
    hud.setCinematic(true);
    controls.frozen = true;
    A.gramophoneHiss(true);
    for (const line of SCRIPT.gramophone) {
      hud.say(line, 3600);
      A.speak(3, 2.9, at('ear'));
      await wait(3400);
    }
    A.gramophoneHiss(false);
    hud.clearSubtitle();
    hud.setCinematic(false);
    controls.frozen = false;
    sound.revealMoonSigil();
    A.latch();
    store.complete('S05');
    hud.flash('ok');
    hud.setObjective('取走月亮徽記');
  });

  reg('S05-take', () => {
    if (store.hasSigil('moon')) return;
    if (!store.isDone('S05')) { hud.toast('留聲機還沒放完'); return; }
    sound.takeMoonSigil();
    store.addSigil('moon');
    store.addClue('moon-digit');
    A.chord([1, 3, 4]);
    hud.flash('ok');
    hud.toast('取得月亮徽記（背面刻著 7）');
    hud.setObjective(nextObjective(store));
  });
}
