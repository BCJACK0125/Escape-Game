// 抬頭顯示：倒數、三枚徽記、互動提示、字幕、進度環（靜默／合字用）。
// 所有回饋都走這裡，讓「即時回饋」在整個遊戲裡表現一致。

import { el, formatClock, wait } from '../core/util.js';
import { SIGILS } from '../config.js';
import { store } from '../state/store.js';
import { actOf } from '../state/nodes.js';

export function createHUD({ onJournal, onHint, onMenu }) {
  const timerValue = el('span.hud-timer-value', { text: '60:00' });
  const timerNote = el('span.hud-timer-note', { text: '清場倒數' });
  const timer = el('div.hud-timer', {}, [timerNote, timerValue]);

  const sigilEls = {};
  // 排列順序刻意和自動機胸前的槽一致（日、月、星），不要剛好排成終幕的答案
  const sigilRow = el('div.hud-sigils', {}, ['sun', 'moon', 'star'].map((k) => SIGILS[k]).map((s) => {
    const node = el('div.hud-sigil', { dataset: { kind: s.id }, title: s.name }, [
      el('span.hud-sigil-mark', { text: { sun: '☀', moon: '☾', star: '✦' }[s.id] }),
      el('span.hud-sigil-digit', { text: '—' })
    ]);
    sigilEls[s.id] = node;
    return node;
  }));

  const objective = el('p.hud-objective');
  const progress = el('p.hud-progress');

  const promptLabel = el('span.prompt-label');
  const promptHint = el('span.prompt-hint');
  const prompt = el('div.hud-prompt', { hidden: true }, [promptLabel, promptHint]);

  const subtitle = el('div.hud-subtitle', { hidden: true });
  const toasts = el('div.hud-toasts');
  const banner = el('div.hud-banner', { hidden: true });

  const meterFill = el('div.meter-fill');
  const meterLabel = el('span.meter-label');
  const meterValue = el('span.meter-value');
  const meter = el('div.hud-meter', { hidden: true }, [
    el('div.meter-head', {}, [meterLabel, meterValue]),
    el('div.meter-track', {}, [meterFill])
  ]);

  const reticle = el('div.hud-reticle');

  const hintBtn = el('button.hud-btn', { type: 'button', text: '排練備忘', title: '提示 (H)', dataset: { role: 'hint' }, onclick: () => onHint?.() });
  const buttons = el('div.hud-buttons', {}, [
    el('button.hud-btn', { type: 'button', text: '線索本', title: '線索本 (I)', dataset: { role: 'journal' }, onclick: () => onJournal?.() }),
    hintBtn,
    el('button.hud-btn', { type: 'button', text: '選單', title: '選單 (Esc)', dataset: { role: 'menu' }, onclick: () => onMenu?.() })
  ]);

  // 機關操作列：燈罩微調、靜默感測等「接管輸入」的模式，一定要有看得見的出口
  const modebar = el('div.hud-modebar', { hidden: true });

  // 直立手機的提醒：橫放體驗較好，但不強迫
  const orient = el('div.hud-orient', { hidden: true }, [
    el('span', { text: '橫放手機，房間看得更完整' }),
    el('button', { type: 'button', text: '知道了', onclick: () => { orient.hidden = true; orientDismissed = true; } })
  ]);
  let orientDismissed = false;

  const root = el('div.hud', { id: 'hud' }, [
    el('div.hud-topleft', {}, [timer, sigilRow]),
    el('div.hud-topright', {}, [buttons]),
    el('div.hud-bottomleft', {}, [objective, progress]),
    reticle, prompt, meter, subtitle, toasts, banner, modebar, orient
  ]);
  document.body.appendChild(root);

  let subtitleToken = 0;
  let heldLabel = null;    // 手上拿著的道具（道具列設定）

  const hud = {
    root,

    setPrompt(info) {
      if (!info || !info.label) {
        prompt.hidden = true;
        reticle.classList.remove('is-active');
        return;
      }
      prompt.hidden = false;
      promptLabel.textContent = info.label;
      promptHint.textContent = info.tooFar ? '走近一點' : (heldLabel ? `用${heldLabel}試試` : (info.hint || '點擊或按 E'));
      prompt.classList.toggle('is-far', !!info.tooFar);
      reticle.classList.toggle('is-active', !info.tooFar);
    },

    setObjective(text) { objective.textContent = text || ''; },

    refreshProgress() {
      const used = store.hintsUsed();
      progress.textContent = `${actOf((id) => store.isDone(id)).name}${used ? `　備忘 ${used}` : ''}`;
    },

    refreshSigils() {
      Object.values(SIGILS).forEach((s) => {
        const has = store.hasSigil(s.id);
        sigilEls[s.id].classList.toggle('is-held', has);
        sigilEls[s.id].querySelector('.hud-sigil-digit').textContent = has ? s.digit : '—';
      });
    },

    setTimer(seconds, { limitless = false } = {}) {
      if (limitless) {
        timerValue.textContent = formatClock(seconds);
        timerNote.textContent = '排練模式';
        timer.classList.remove('is-urgent', 'is-critical');
        return;
      }
      timerValue.textContent = formatClock(seconds);
      timer.classList.toggle('is-urgent', seconds <= 600);
      timer.classList.toggle('is-critical', seconds <= 120);
    },

    toast(text, ms = 2600) {
      const node = el('div.toast', { text });
      toasts.appendChild(node);
      while (toasts.children.length > 3) toasts.firstChild.remove();   // 連點鏡架時不要疊成一長串
      requestAnimationFrame(() => node.classList.add('is-in'));
      setTimeout(() => {
        node.classList.remove('is-in');
        setTimeout(() => node.remove(), 400);
      }, ms);
    },

    /** 單句字幕 */
    say(text, ms = 3200) {
      subtitleToken++;
      const token = subtitleToken;
      subtitle.hidden = false;
      subtitle.textContent = text;
      subtitle.classList.add('is-in');
      if (ms > 0) {
        setTimeout(() => {
          if (token !== subtitleToken) return;
          subtitle.classList.remove('is-in');
          setTimeout(() => { if (token === subtitleToken) subtitle.hidden = true; }, 400);
        }, ms);
      }
    },

    /** 連續台詞，回傳 Promise（過場用） */
    async sequence(lines, per = 3000) {
      for (const line of [].concat(lines)) {
        this.say(line, per + 400);
        await wait(per);
      }
      this.clearSubtitle();
    },

    clearSubtitle() {
      const token = ++subtitleToken;
      subtitle.classList.remove('is-in');
      // 只收掉「這一次」的字幕；300ms 內若又有新台詞，不能把它藏起來
      setTimeout(() => { if (token === subtitleToken) subtitle.hidden = true; }, 300);
    },

    /** 幕次橫幅 */
    async banner(title, sub = '', ms = 2600) {
      banner.replaceChildren(
        el('p.banner-title', { text: title }),
        sub ? el('p.banner-sub', { text: sub }) : el('span')
      );
      banner.hidden = false;
      requestAnimationFrame(() => banner.classList.add('is-in'));
      await wait(ms);
      banner.classList.remove('is-in');
      await wait(500);
      banner.hidden = true;
    },

    /** 進度環／條：靜默感測與視角合字的即時回饋 */
    /** value 給 null：只顯示讀數，不顯示進度條 */
    showMeter(label, value = 0, text = '') {
      meter.hidden = false;
      meter.classList.toggle('is-readout', value === null);
      if (value === null) {
        meterLabel.textContent = label;
        meterValue.textContent = text;
        meter.classList.remove('is-full');
        return;
      }
      meterLabel.textContent = label;
      meterValue.textContent = text || `${Math.round(value * 100)}%`;
      meterFill.style.width = `${Math.max(0, Math.min(1, value)) * 100}%`;
      meter.classList.toggle('is-full', value >= 0.999);
    },
    hideMeter() { meter.hidden = true; meter.classList.remove('is-full'); },

    flash(kind = 'ok') {
      document.body.classList.remove('flash-ok', 'flash-fail');
      void document.body.offsetWidth;
      document.body.classList.add(kind === 'ok' ? 'flash-ok' : 'flash-fail');
      setTimeout(() => document.body.classList.remove('flash-ok', 'flash-fail'), 620);
      // 觸控裝置：成功輕震一下、失敗短震兩下
      try { navigator.vibrate?.(kind === 'ok' ? 18 : [28, 50, 28]); } catch { /* 不支援就略過 */ }
    },

    /**
     * 顯示機關操作列。keys: [{ label, sub, lead, onPress, onHold, id }]
     * onHold：按住時每 90ms 觸發一次（觸控微調用）
     */
    setModeBar(keys) {
      if (!keys || !keys.length) {
        modebar.hidden = true;
        modebar.replaceChildren();
        return;
      }
      modebar.replaceChildren(...keys.map((k) => {
        const btn = el('button.mode-key', {
          type: 'button',
          class: `mode-key${k.lead ? ' mode-key--lead' : ''}`,
          dataset: { id: k.id || '' }
        }, [k.label, k.sub ? el('small', { text: k.sub }) : null]);
        let timer = 0;
        const stopHold = () => { clearInterval(timer); timer = 0; };
        btn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (k.onHold) {
            e.preventDefault();
            k.onHold();
            stopHold();
            timer = setInterval(k.onHold, 90);
            try { btn.setPointerCapture(e.pointerId); } catch { /* 忽略 */ }
          }
        });
        btn.addEventListener('pointerup', stopHold);
        btn.addEventListener('pointercancel', stopHold);
        btn.addEventListener('lostpointercapture', stopHold);
        btn.addEventListener('click', (e) => { e.stopPropagation(); k.onPress?.(btn); });
        return btn;
      }));
      modebar.hidden = false;
    },

    /** 卡關提醒：提示鈕發光，直到玩家打開提示或有新進展 */
    setNudge(on) {
      hintBtn.classList.toggle('is-nudge', !!on);
      document.querySelectorAll('.touch-btn[data-role="hint"]').forEach((b) => b.classList.toggle('is-nudge', !!on));
    },

    /** 清場警告：計時器閃紅 */
    warnTimer() {
      timer.classList.remove('is-warn');
      void timer.offsetWidth;
      timer.classList.add('is-warn');
    },

    /** 觸控＋直立時顯示一次橫放提醒 */
    updateOrientation(touchMode) {
      const portrait = window.matchMedia('(orientation: portrait)').matches;
      orient.hidden = !(touchMode && portrait && !orientDismissed);
    },

    /** 道具列通知：手上拿著什麼（null = 空手） */
    setHeld(label) { heldLabel = label; },

    /** 字幕是否正在顯示（手記等過場會等字幕說完才出現） */
    get speaking() { return !subtitle.hidden; },

    setVisible(v) { root.hidden = !v; },
    setCinematic(v) { root.classList.toggle('is-cinematic', v); }
  };

  store.on('sigil', () => { hud.refreshSigils(); hud.refreshProgress(); });
  store.on('node:done', () => hud.refreshProgress());
  store.on('hint', () => hud.refreshProgress());
  store.on('load', () => { hud.refreshSigils(); hud.refreshProgress(); });

  hud.refreshSigils();
  hud.refreshProgress();
  return hud;
}
