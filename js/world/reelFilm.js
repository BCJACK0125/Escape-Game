// 終幕投影機放的兩卷影片：各三幕剪影默片，直接畫在北牆的銀幕上。
// 質感（顆粒、刮痕、閃爍）沿用 cinema/film.js；這裡只負責畫面裡的人。

import THREE from '../core/three.js';
import { filmFX, weave, ease, clamp01 } from '../cinema/film.js';
import { prefersReducedMotion } from '../core/util.js';

const W = 640;
const H = 366;
const STEP = 1 / 14;             // 一秒十四格就夠像老膠卷，也不佔效能
const SHADOW = '#17100a';
const FLOOR = 318;

/** 戴高帽的人：x,y 是腳底中心，s 是身高（像素） */
function man(g, x, y, s, { hat = true, tilt = 0, arm = 0, face = 1, color = SHADOW } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(face * s / 200, s / 200);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();                 // 大衣
  g.moveTo(-26, 0); g.lineTo(-20, -92); g.quadraticCurveTo(-30, -146, -6, -150);
  g.lineTo(8, -150); g.quadraticCurveTo(32, -146, 22, -92); g.lineTo(28, 0);
  g.closePath(); g.fill();
  g.lineWidth = 13;              // 前面那隻手：arm 0 垂下、1 舉到領口
  g.beginPath();
  g.moveTo(18, -138);
  g.lineTo(34 - arm * 6, -104 + arm * 4);
  g.lineTo(34 - arm * 22, -66 - arm * 72);
  g.stroke();
  g.translate(2, -150);
  g.rotate(tilt);
  g.beginPath(); g.ellipse(0, -18, 14, 18, 0, 0, Math.PI * 2); g.fill();
  if (hat) {
    g.fillRect(-15, -66, 30, 36);
    g.beginPath(); g.ellipse(0, -31, 26, 5, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

function glow(g, x, y, r, a = 0.9) {
  const grad = g.createRadialGradient(x, y, 4, x, y, r);
  grad.addColorStop(0, `rgba(255,246,218,${a})`);
  grad.addColorStop(1, 'rgba(255,246,218,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
}

function backdrop(g, top, bottom) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(-20, -20, W + 40, H + 40);
}

function corridor(g) {
  backdrop(g, '#8b7650', '#5a4a30');
  g.strokeStyle = 'rgba(30,20,12,.55)';
  g.lineWidth = 3;
  for (const k of [1, 0.72, 0.5, 0.34, 0.22]) {
    g.strokeRect(W / 2 - (W / 2) * k, H * 0.47 - H * 0.47 * k, W * k, H * k);
  }
  for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(W / 2 + (x - W / 2) * 0.22, H * 0.47 + (y ? 0.53 : -0.47) * H * 0.22); g.stroke();
  }
}

const SCENES = {
  reveal: [
    // 後台走廊，兩個人攤開機關圖
    (g, t) => {
      corridor(g);
      glow(g, W / 2, 96, 250, 0.75);
      const lean = Math.sin(t * 1.3) * 3;
      man(g, 206 + lean, FLOOR + 22, 246, { hat: false, tilt: 0.24, arm: 0.45 });
      man(g, 436 - lean, FLOOR + 22, 234, { hat: false, tilt: 0.2, arm: 0.5, face: -1 });
      g.save();
      g.translate(322, 214);
      g.rotate(Math.sin(t * 1.7) * 0.02);
      g.fillStyle = '#e9ddba';
      g.fillRect(-92, -46, 184, 92);
      g.strokeStyle = '#6f5730';
      g.lineWidth = 2;
      g.strokeRect(-78, -34, 58, 68);           // 一具人偶的機關圖
      g.beginPath(); g.arc(-49, -14, 11, 0, 7); g.moveTo(-60, 4); g.lineTo(-38, 4); g.lineTo(-34, 30); g.lineTo(-64, 30); g.closePath(); g.stroke();
      for (const [x, y, r] of [[18, -8, 20], [50, 14, 13], [70, -16, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r, y); g.lineTo(x + r, y); g.stroke(); }
      g.restore();
    },
    // 特寫：兩個人在笑，影子裡飛過一隻鴿子
    (g, t) => {
      backdrop(g, '#a48d60', '#6b5838');
      glow(g, W / 2, 130, 300, 0.7);
      const laugh = Math.abs(Math.sin(t * 5)) * 6;
      man(g, 168, H + 168, 440, { hat: false, tilt: -0.1 - laugh * 0.008, arm: 0.2 });
      man(g, 476, H + 176 - laugh, 440, { hat: false, tilt: 0.12, arm: 0.7, face: -1 });
      const x = ((t * 82) % (W + 160)) - 80;
      const wing = Math.sin(t * 13) * 24;
      g.fillStyle = 'rgba(23,16,10,.8)';
      g.beginPath(); g.ellipse(x, 70, 19, 7, -0.12, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x - 9, 68); g.quadraticCurveTo(x - 6, 68 - wing, x - 26, 58 - wing); g.quadraticCurveTo(x + 6, 58 - wing * 0.4, x + 10, 68); g.fill();
    },
    // 林默從暗處走出來，對著鏡頭點頭
    (g, t) => {
      corridor(g);
      g.fillStyle = 'rgba(10,6,3,.55)';
      g.fillRect(0, 0, W, H);
      glow(g, W / 2, H * 0.44, 210, 0.95);
      const k = ease(t / 2.4);
      const nod = t > 2.6 ? Math.sin(clamp01((t - 2.6) / 1.1) * Math.PI) * 0.26 : 0;
      const s = 96 + k * 200;
      man(g, W / 2 + Math.sin(t * 5) * (1 - k) * 5, H * 0.6 + k * 130, s, { tilt: nod });
    }
  ],
  protect: [
    // 他一個人坐在工作室裡，對著鏡頭調整領結
    (g, t) => {
      backdrop(g, '#8f7a52', '#544529');
      g.fillStyle = 'rgba(40,27,14,.28)';
      for (let x = 0; x < W; x += 40) g.fillRect(x, 0, 14, 236);
      glow(g, 452, 122, 230, 0.95);
      man(g, 300, FLOOR + 66, 268, { arm: 0.78 + Math.sin(t * 3) * 0.16, tilt: Math.sin(t * 0.9) * 0.05 });
      g.fillStyle = SHADOW;
      g.fillRect(96, 262, 452, 14);
      g.fillRect(120, 270, 12, 100); g.fillRect(512, 270, 12, 100);
      g.fillRect(449, 170, 6, 92);
      g.beginPath(); g.moveTo(416, 172); g.lineTo(436, 132); g.lineTo(468, 132); g.lineTo(488, 172); g.closePath(); g.fill();
    },
    // 他伸手把燈關掉
    (g, t) => {
      const out = ease((t - 2.3) / 0.5);
      backdrop(g, '#7d6a46', '#40331e');
      glow(g, 452, 122, 260, 0.95 * (1 - out));
      const reach = ease(t / 1.8);
      man(g, 300 + reach * 74, FLOOR + 66, 268, { arm: 0.3 + reach * 0.2, tilt: reach * 0.12 });
      g.fillStyle = SHADOW;
      g.fillRect(96, 262, 452, 14);
      g.fillRect(449, 170, 6, 92);
      g.beginPath(); g.moveTo(416, 172); g.lineTo(436, 132); g.lineTo(468, 132); g.lineTo(488, 172); g.closePath(); g.fill();
      g.fillStyle = `rgba(8,5,3,${out * 0.72})`;
      g.fillRect(0, 0, W, H);
    },
    // 空舞台，一束光、一張椅子、一頂帽子；幕慢慢合上
    (g, t) => {
      backdrop(g, '#2b2115', '#1a130c');
      g.fillStyle = 'rgba(246,230,190,.5)';
      g.beginPath(); g.moveTo(286, 0); g.lineTo(354, 0); g.lineTo(452, FLOOR); g.lineTo(188, FLOOR); g.closePath(); g.fill();
      g.fillStyle = 'rgba(250,236,200,.85)';
      g.beginPath(); g.ellipse(320, FLOOR, 134, 20, 0, 0, 7); g.fill();
      g.fillStyle = SHADOW;
      g.fillRect(290, 236, 60, 8); g.fillRect(290, 166, 7, 150); g.fillRect(343, 240, 7, 76); g.fillRect(290, 172, 7, 60);
      g.fillRect(306, 206, 28, 26);
      g.beginPath(); g.ellipse(320, 233, 25, 5, 0, 0, 7); g.fill();
      const close = ease((t - 0.8) / 3) * 0.86;
      for (const side of [0, 1]) {
        g.save();
        if (side) { g.translate(W, 0); g.scale(-1, 1); }
        const w = 46 + close * (W / 2 - 46);
        g.fillStyle = '#4a3a24';
        g.fillRect(0, 0, w, H);
        g.fillStyle = 'rgba(16,10,5,.5)';
        for (let i = 0; i < 9; i++) g.fillRect((i / 9) * w, 0, w / 22, H);
        g.restore();
      }
    }
  ]
};

export function buildReel() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  if (THREE.SRGBColorSpace && 'colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;

  let kind = 'reveal';
  let index = -1;                // -1：還沒對到畫面，只有空白片頭
  let t = 0;
  let due = 0;

  function paint() {
    const reduced = prefersReducedMotion();
    g.save();
    weave(g, t, W, H, { reduced });
    const scene = SCENES[kind]?.[index];
    if (scene) scene(g, t);
    else backdrop(g, '#e8d9b4', '#cdbb90');
    g.restore();
    const cut = clamp01(1 - t / 0.35);       // 換幕時閃一下白
    if (cut > 0 && index > 0) { g.fillStyle = `rgba(255,248,225,${cut * 0.8})`; g.fillRect(0, 0, W, H); }
    filmFX(g, t + index * 37 + 40, W, H, { grainAmt: 1.1, vignette: 0.8, reduced });
    texture.needsUpdate = true;
  }

  return {
    texture,
    start(which) { kind = SCENES[which] ? which : 'reveal'; index = -1; t = 0; due = 0; paint(); },
    /** 對到第幾幕（跟著字幕走） */
    scene(i) { index = i; t = 0; due = 0; },
    update(dt) {
      t += dt;
      due -= dt;
      if (due > 0) return;
      due = STEP;
      paint();
    }
  };
}
