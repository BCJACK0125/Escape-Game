// 所有貼圖都在瀏覽器端用 Canvas 2D 生成，專案不含任何圖檔。
// 這讓整個遊戲的傳輸量只有程式碼大小，第一次開啟幾乎沒有等待。
// 若日後要換成 .glb / KTX2 貼圖，只需替換這一層的回傳值。

import THREE from '../core/three.js';
import { artCanvas } from '../ui/art.js';

const cache = new Map();
function memo(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

function canvas2d(w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  return { c, ctx };
}

function toTexture(c, { repeat = [1, 1], srgb = true, aniso = 4 } = {}) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = aniso;
  if (srgb && THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function grain(ctx, w, h, amount = 14, alpha = 0.06) {
  for (let i = 0; i < w * h / 26; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = (Math.random() * 2 - 1) * amount;
    ctx.fillStyle = `rgba(${128 + v},${128 + v},${128 + v},${alpha})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

// ── 表面貼圖 ──────────────────────────────────────────────────
export const floorTexture = () => memo('floor', () => {
  const { c, ctx } = canvas2d(512, 512);
  ctx.fillStyle = '#4c3729';
  ctx.fillRect(0, 0, 512, 512);
  const plank = 64;
  for (let row = 0; row < 512 / plank; row++) {
    const offset = (row % 2) * plank * 0.5;
    for (let x = -plank; x < 512 + plank; x += plank * 2) {
      const shade = 54 + Math.random() * 30;
      ctx.fillStyle = `rgb(${shade + 30},${shade + 14},${shade})`;
      ctx.fillRect(x + offset, row * plank, plank * 2 - 3, plank - 3);
      // 木紋
      ctx.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.08})`;
      ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) {
        const y = row * plank + 6 + k * 9 + Math.random() * 3;
        ctx.beginPath();
        ctx.moveTo(x + offset, y);
        ctx.bezierCurveTo(x + offset + 40, y + 2, x + offset + 80, y - 2, x + offset + plank * 2, y + 1);
        ctx.stroke();
      }
    }
  }
  grain(ctx, 512, 512, 20, 0.05);
  return toTexture(c, { repeat: [4, 3] });
});

/** 褪色的劇院壁紙：直條＋菱形花紋，邊緣有水漬 */
export const plasterTexture = () => memo('plaster', () => {
  const { c, ctx } = canvas2d(512, 512);
  ctx.fillStyle = '#6b5f55';
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = 'rgba(92,64,58,0.34)';
    ctx.fillRect(x, 0, 32, 512);
    ctx.fillStyle = 'rgba(214,184,130,0.13)';
    ctx.fillRect(x + 32, 0, 2, 512);
    ctx.fillRect(x + 62, 0, 2, 512);
  }
  // 菱形小花：四方連續
  ctx.strokeStyle = 'rgba(222,194,142,0.2)';
  ctx.fillStyle = 'rgba(222,194,142,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * 64 + 16;
      const y = row * 128 + (col % 2 ? 96 : 32);
      ctx.beginPath();
      ctx.moveTo(x, y - 20); ctx.quadraticCurveTo(x + 3, y - 3, x + 11, y);
      ctx.quadraticCurveTo(x + 3, y + 3, x, y + 20); ctx.quadraticCurveTo(x - 3, y + 3, x - 11, y);
      ctx.quadraticCurveTo(x - 3, y - 3, x, y - 20);
      ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 27, 3, 0, Math.PI * 2); ctx.arc(x, y + 27, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 斑駁：同心的柔邊暈染（內外圓必須同心，否則會畫出尖銳的扇形）
  for (let i = 0; i < 26; i++) {
    const x = 90 + Math.random() * 332;
    const y = 90 + Math.random() * 332;
    const r = 40 + Math.random() * 50;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = Math.random() > 0.45;
    g.addColorStop(0, dark ? 'rgba(30,20,16,0.16)' : 'rgba(160,140,112,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  grain(ctx, 512, 512, 26, 0.08);
  return toTexture(c, { repeat: [4, 1.4] });
});

export const velvetTexture = () => memo('velvet', () => {
  const { c, ctx } = canvas2d(256, 512);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#3a0a13');
  g.addColorStop(0.5, '#6d1c2b');
  g.addColorStop(1, '#2c070f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 256;
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? 130 : 20},20,30,${0.06 + Math.random() * 0.1})`;
    ctx.fillRect(x, 0, 3 + Math.random() * 9, 512);
  }
  grain(ctx, 256, 512, 18, 0.05);
  return toTexture(c, { repeat: [6, 1] });
});

export const woodTexture = () => memo('wood', () => {
  const { c, ctx } = canvas2d(512, 256);
  ctx.fillStyle = '#63452a';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = `rgba(${112 + Math.random() * 54},${80 + Math.random() * 34},${52 + Math.random() * 24},0.5)`;
    ctx.lineWidth = 0.6 + Math.random() * 2.4;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (Math.random() * 16 - 8), 340, y + (Math.random() * 16 - 8), 512, y);
    ctx.stroke();
  }
  grain(ctx, 512, 256, 16, 0.05);
  return toTexture(c, { repeat: [1, 1] });
});

export const stoneTexture = () => memo('stone', () => {
  const { c, ctx } = canvas2d(256, 256);
  ctx.fillStyle = '#302e39';
  ctx.fillRect(0, 0, 256, 256);
  grain(ctx, 256, 256, 30, 0.1);
  return toTexture(c, { repeat: [2, 2] });
});

// ── 敘事貼圖 ──────────────────────────────────────────────────

const YEARS = ['一九三七', '一九四一', '一九四四'];

/** 三張歷年海報（白光下的樣子）。年份要看得清楚：它是對應肖像的依據 */
export function posterTexture(index) {
  return memo(`poster-${index}`, () => {
    const { c, ctx } = canvas2d(512, 768);
    const pal = [
      { a: '#d9c08a', b: '#8c3a2c', ink: '#2b1610' },
      { a: '#cdbf98', b: '#2f4a52', ink: '#101d22' },
      { a: '#d6b98c', b: '#4a2340', ink: '#1c0c18' }
    ][index];
    ctx.fillStyle = pal.b;
    ctx.fillRect(0, 0, 512, 768);
    // 放射光芒
    ctx.save();
    ctx.translate(256, 420);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 ? pal.a : pal.b;
      ctx.globalAlpha = i % 2 ? 0.55 : 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 640, (i / 28) * Math.PI * 2, ((i + 1) / 28) * Math.PI * 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = pal.a;
    ctx.beginPath(); ctx.arc(256, 420, 172, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(256, 420, 160, 0, Math.PI * 2); ctx.stroke();

    // 主視覺剪影
    ctx.fillStyle = pal.ink;
    if (index === 0) {                                   // 高帽與飛出的鴿子
      ctx.fillRect(196, 404, 120, 92);
      ctx.beginPath(); ctx.ellipse(256, 500, 100, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(250, 390); ctx.quadraticCurveTo(170, 352, 158, 290); ctx.quadraticCurveTo(214, 306, 248, 348);
      ctx.quadraticCurveTo(262, 300, 330, 286); ctx.quadraticCurveTo(320, 348, 272, 380); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(268, 340, 15, 0, Math.PI * 2); ctx.fill();
    } else if (index === 1) {                            // 空椅子與落下的披風
      ctx.fillRect(196, 424, 116, 14); ctx.fillRect(196, 320, 13, 118);
      ctx.fillRect(198, 438, 11, 92); ctx.fillRect(300, 438, 11, 92);
      ctx.beginPath(); ctx.moveTo(204, 322); ctx.quadraticCurveTo(326, 330, 322, 520);
      ctx.quadraticCurveTo(286, 470, 262, 520); ctx.quadraticCurveTo(252, 420, 204, 390); ctx.globalAlpha = 0.72; ctx.fill(); ctx.globalAlpha = 1;
    } else {                                             // 兩個林默
      for (const x of [206, 306]) {
        ctx.beginPath(); ctx.arc(x, 392, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x - 27, 316, 54, 50); ctx.fillRect(x - 44, 360, 88, 9);
        ctx.beginPath(); ctx.moveTo(x - 48, 540); ctx.quadraticCurveTo(x, 396, x + 48, 540); ctx.fill();
      }
    }
    // 標題帶
    ctx.fillStyle = pal.ink; ctx.fillRect(0, 0, 512, 176);
    ctx.fillStyle = pal.a; ctx.textAlign = 'center';
    ctx.font = '700 84px "Songti TC","Noto Serif TC","PMingLiU",serif';
    ctx.fillText('林　默', 256, 96);
    ctx.font = '500 34px "Songti TC","Noto Serif TC","PMingLiU",serif';
    ctx.fillText(['消失的鴿子', '空椅子', '兩個林默'][index], 256, 150);
    // 年份帶
    ctx.fillStyle = pal.ink; ctx.fillRect(0, 672, 512, 96);
    ctx.fillStyle = pal.a;
    ctx.font = '700 56px "Songti TC","Noto Serif TC","PMingLiU",serif';
    ctx.fillText(YEARS[index].split('').join(' '), 256, 740);
    // 摺痕
    ctx.strokeStyle = 'rgba(255,240,210,0.16)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 386); ctx.lineTo(512, 382); ctx.moveTo(258, 0); ctx.lineTo(254, 768); ctx.stroke();
    grain(ctx, 512, 768, 24, 0.09);
    return toTexture(c);
  });
}

/** 海報上只有紫光照得出來的圖層：一雙眼睛（透明底，不寫字，讓玩家自己讀） */
export function posterUVTexture(index) {
  return memo(`poster-uv-${index}`, () => {
    const { c, ctx } = canvas2d(512, 768);
    const mode = ['left', 'right', 'both'][index];
    ctx.translate(256, 420);
    ctx.strokeStyle = '#9fe6ff';
    ctx.fillStyle = '#9fe6ff';
    ctx.shadowColor = '#5fb8ff';
    ctx.shadowBlur = 18;
    ctx.lineCap = 'round';
    const eye = (cx, closed, width) => {
      ctx.lineWidth = width;
      ctx.beginPath();
      if (closed) {
        ctx.moveTo(cx - 78, -6); ctx.quadraticCurveTo(cx, 46, cx + 78, -6); ctx.stroke();
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(cx + i * 29, 22 - Math.abs(i) * 7); ctx.lineTo(cx + i * 36, 56 - Math.abs(i) * 9); ctx.stroke();
        }
      } else {
        ctx.moveTo(cx - 80, 0); ctx.quadraticCurveTo(cx, -66, cx + 80, 0); ctx.quadraticCurveTo(cx, 60, cx - 80, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, -2, 25, 0, Math.PI * 2); ctx.fill();
      }
    };
    const pair = (width) => {
      eye(-106, mode === 'left' || mode === 'both', width);
      eye(106, mode === 'right' || mode === 'both', width);
    };
    // 先墊一層深紫描邊：海報中央是淺色紙，只有亮線的話看不出哪隻眼睛閉著
    ctx.strokeStyle = ctx.fillStyle = 'rgba(28,10,74,0.92)';
    ctx.shadowBlur = 0;
    pair(28);
    ctx.strokeStyle = ctx.fillStyle = '#b4f0ff';
    ctx.shadowBlur = 14;
    pair(12);
    return toTexture(c);
  });
}

/** 單向鏡後面透出來的星圖 */
export const starChartTexture = () => memo('star-chart', () => {
  const { c, ctx } = canvas2d(392, 512);
  const bg = ctx.createRadialGradient(196, 240, 30, 196, 256, 330);
  bg.addColorStop(0, '#2c5c96');
  bg.addColorStop(1, '#0c1c36');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 392, 512);
  ctx.strokeStyle = 'rgba(200,225,255,0.28)';
  ctx.lineWidth = 2;
  for (const r of [70, 130, 190]) { ctx.beginPath(); ctx.arc(196, 256, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = '#cfe3ff';
  for (let i = 0; i < 70; i++) { ctx.globalAlpha = 0.25 + (i % 5) * 0.12; ctx.fillRect((i * 97) % 380 + 6, (i * 151) % 500 + 6, 2, 2); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff3cf';
  ctx.shadowColor = '#ffe39a';
  ctx.shadowBlur = 16;
  for (const [x, y] of [[92, 120], [188, 214], [126, 330], [292, 142], [250, 292], [300, 384]]) { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); }
  return toTexture(c);
});

/** 牆上的隱形字跡：一個大字＋一行小字 */
export function inkTexture(char, line) {
  return memo(`ink-${char}-${line}`, () => {
    const { c, ctx } = canvas2d(512, 384);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#a8e6ff';
    ctx.shadowColor = '#6a5cff';
    ctx.shadowBlur = 20;
    ctx.font = '600 200px "Kaiti TC","BiauKai","DFKai-SB","KaiTi",serif';
    ctx.fillText(char, 256, 140);
    let size = 40;
    ctx.font = `400 ${size}px "Kaiti TC","BiauKai","DFKai-SB","KaiTi",serif`;
    while (ctx.measureText(line).width > 490 && size > 20) { size -= 2; ctx.font = `400 ${size}px "Kaiti TC","BiauKai","DFKai-SB","KaiTi",serif`; }
    ctx.fillText(line, 256, 318);
    return toTexture(c);
  });
}

/** 三幅肖像：同一個人的三個年紀；cover = none / left / right / both */
export function portraitTexture(index, cover = 'none') {
  return memo(`portrait-${index}-${cover}`, () => {
    const { c, ctx } = canvas2d(384, 512);
    const g = ctx.createRadialGradient(192, 200, 30, 192, 240, 330);
    const bg = [['#6b5434', '#1d150e'], ['#3f5350', '#10181a'], ['#4d3540', '#140d14']][index];
    g.addColorStop(0, bg[0]);
    g.addColorStop(1, bg[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 384, 512);
    const skin = ['#dcbd90', '#cfae83', '#bd9c78'][index];
    const shade = 'rgba(70,38,20,0.34)';
    const hair = ['#1b120d', '#20170f', '#5d564e'][index];

    // 肩、領、領結
    ctx.fillStyle = '#120e12';
    ctx.beginPath(); ctx.moveTo(26, 512); ctx.quadraticCurveTo(66, 360, 168, 338); ctx.lineTo(216, 338); ctx.quadraticCurveTo(318, 360, 358, 512); ctx.fill();
    ctx.fillStyle = '#e4d9c0';
    ctx.beginPath(); ctx.moveTo(158, 330); ctx.lineTo(192, 470); ctx.lineTo(226, 330); ctx.closePath(); ctx.fill();
    ctx.fillStyle = skin; ctx.fillRect(164, 280, 56, 66);
    ctx.fillStyle = shade; ctx.fillRect(164, 296, 56, 28);
    ctx.fillStyle = index === 1 ? '#6d1c2b' : '#0d0a0d';
    ctx.beginPath(); ctx.moveTo(192, 362); ctx.lineTo(150, 344); ctx.lineTo(150, 384); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(192, 362); ctx.lineTo(234, 344); ctx.lineTo(234, 384); ctx.closePath(); ctx.fill();

    // 頭
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(112, 206, 12, 22, 0, 0, Math.PI * 2); ctx.ellipse(272, 206, 12, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(114, 170); ctx.quadraticCurveTo(116, 84, 192, 82); ctx.quadraticCurveTo(268, 84, 270, 170);
    ctx.quadraticCurveTo(268, 262, 230, 298); ctx.quadraticCurveTo(192, 324, 154, 298); ctx.quadraticCurveTo(116, 262, 114, 170); ctx.fill();
    const side = ctx.createLinearGradient(114, 0, 270, 0);
    side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.6, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(50,24,12,0.5)');
    ctx.fillStyle = side; ctx.fill();
    // 髮／帽
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.moveTo(108, 188); ctx.quadraticCurveTo(98, 72, 192, 64); ctx.quadraticCurveTo(286, 72, 276, 188);
    ctx.quadraticCurveTo(266, 134, 236, 118); ctx.quadraticCurveTo(170, 126, 150, 112); ctx.quadraticCurveTo(118, 134, 108, 188); ctx.fill();
    if (index === 2) {
      ctx.fillStyle = '#0c090c';
      ctx.fillRect(122, 8, 140, 92);
      ctx.beginPath(); ctx.ellipse(192, 102, 118, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a1722'; ctx.fillRect(122, 78, 140, 13);
    }

    // 眼睛（位置固定：3D 觸點對著這裡）
    const eyeY = 188;
    const drawEye = (cx, closed) => {
      ctx.fillStyle = 'rgba(60,30,18,0.3)';
      ctx.beginPath(); ctx.ellipse(cx, eyeY, 34, 21, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#22150d';
      if (closed) {
        ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(cx, eyeY, 28, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx - 26, eyeY + 1); ctx.quadraticCurveTo(cx, eyeY + 15, cx + 26, eyeY + 1); ctx.stroke();
      } else {
        ctx.fillStyle = '#efe6d2'; ctx.beginPath(); ctx.ellipse(cx, eyeY, 25, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 3.5; ctx.stroke();
        ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(cx, eyeY, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff6dd'; ctx.beginPath(); ctx.arc(cx + 3, eyeY - 4, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    };
    drawEye(154, cover === 'left' || cover === 'both');
    drawEye(230, cover === 'right' || cover === 'both');
    // 眉、鼻、嘴
    ctx.strokeStyle = hair; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(126, 160 + index * 2); ctx.quadraticCurveTo(152, 148, 178, 162); ctx.moveTo(206, 162); ctx.quadraticCurveTo(232, 148, 258, 160 + index * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,42,24,0.65)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(196, 190); ctx.quadraticCurveTo(206, 226, 200, 234); ctx.quadraticCurveTo(190, 240, 180, 234); ctx.stroke();
    ctx.strokeStyle = '#6b3426'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(166, 266); ctx.quadraticCurveTo(192, 276 - index * 6, 218, 266); ctx.stroke();
    if (index > 0) {                                      // 一九四一起蓄鬍
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.moveTo(192, 248); ctx.quadraticCurveTo(160, 244, 146, 262); ctx.quadraticCurveTo(174, 266, 192, 257);
      ctx.quadraticCurveTo(210, 266, 238, 262); ctx.quadraticCurveTo(224, 244, 192, 248); ctx.fill();
    }
    if (index === 2) {                                    // 一九四四：眼袋與紋路
      ctx.strokeStyle = 'rgba(70,38,24,0.55)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(132, 210); ctx.quadraticCurveTo(154, 222, 176, 211); ctx.moveTo(208, 211); ctx.quadraticCurveTo(230, 222, 252, 210);
      ctx.moveTo(146, 236); ctx.quadraticCurveTo(136, 256, 142, 274); ctx.moveTo(238, 236); ctx.quadraticCurveTo(248, 256, 242, 274); ctx.stroke();
    }
    // 名牌：只有年份
    ctx.fillStyle = '#c8a44d'; ctx.fillRect(108, 452, 168, 42);
    ctx.fillStyle = '#1b1208'; ctx.font = '700 30px "Songti TC","Noto Serif TC","PMingLiU",serif'; ctx.textAlign = 'center';
    ctx.fillText(YEARS[index], 192, 484);
    grain(ctx, 384, 512, 22, 0.08);
    return toTexture(c);
  });
}

/** 節目單、半張照片：和近景面板用同一張畫 */
export function artTexture(id) {
  return memo(`art-${id}`, () => toTexture(artCanvas(id)));
}

/** 幕後的觀眾席：全劇最後一個畫面。第一排正中間，一頂帽子 */
export const auditoriumTexture = () => memo('auditorium', () => {
  const { c, ctx } = canvas2d(1536, 460);
  const g = ctx.createLinearGradient(0, 0, 0, 460);
  g.addColorStop(0, '#1a0f12'); g.addColorStop(0.45, '#4a2a1e'); g.addColorStop(1, '#120a0c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1536, 460);
  // 後牆出口的光
  const glow = ctx.createRadialGradient(768, 130, 10, 768, 150, 620);
  glow.addColorStop(0, 'rgba(255,226,170,.95)'); glow.addColorStop(0.12, 'rgba(255,206,140,.5)'); glow.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 1536, 460);
  ctx.fillStyle = '#ffe9bd'; ctx.fillRect(728, 70, 80, 118);
  // 一排排座椅，越近越大
  for (let r = 0; r < 6; r++) {
    const y = 196 + r * r * 5.2 + r * 14;
    const w = 34 + r * 15;
    const h = 26 + r * 13;
    const n = Math.ceil(1536 / (w * 1.14)) + 1;
    for (let i = -Math.ceil(n / 2); i <= n / 2; i++) {
      const x = 768 + i * w * 1.14;
      ctx.fillStyle = `rgb(${58 + r * 11},${15 + r * 3},${24 + r * 4})`;
      ctx.beginPath(); ctx.moveTo(x - w / 2, y + h); ctx.lineTo(x - w / 2, y + h * 0.3); ctx.quadraticCurveTo(x, y - h * 0.24, x + w / 2, y + h * 0.3); ctx.lineTo(x + w / 2, y + h); ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,140,.16)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  // 第一排正中間的帽子
  ctx.fillStyle = '#070506';
  ctx.fillRect(738, 306, 60, 46); ctx.beginPath(); ctx.ellipse(768, 354, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a2436'; ctx.fillRect(738, 336, 60, 8);
  ctx.strokeStyle = 'rgba(255,220,160,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(738, 306); ctx.lineTo(798, 306); ctx.stroke();
  return toTexture(c);
});

/** 自動機腳下的圓毯 */
export const rugTexture = () => memo('rug', () => {
  const { c, ctx } = canvas2d(512, 512);
  ctx.translate(256, 256);
  [[256, '#4a1420'], [236, '#b08a48'], [226, '#5e1b29'], [170, '#b08a48'], [163, '#2f3b46'], [98, '#b08a48'], [92, '#5e1b29']].forEach(([r, col]) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#b08a48';
  for (let i = 0; i < 24; i++) {
    ctx.save(); ctx.rotate((i / 24) * Math.PI * 2);
    ctx.beginPath(); ctx.moveTo(0, -214); ctx.lineTo(13, -198); ctx.lineTo(0, -180); ctx.lineTo(-13, -198); ctx.fill();
    if (i % 2) { ctx.beginPath(); ctx.moveTo(0, -152); ctx.lineTo(9, -128); ctx.lineTo(0, -108); ctx.lineTo(-9, -128); ctx.fill(); }
    ctx.restore();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  grain(ctx, 512, 512, 60, 0.12);
  return toTexture(c);
});

/**
 * 北牆鐘面。沒有指針，下緣刻著「第十三幕 開演」——它問的是一個時刻。
 * revealed：對上了，整面鐘發亮；digits：引導模式直接把四個數字寫出來
 */
export function clockFaceTexture(revealed = false, digits = false) {
  return memo(`clock-${revealed}-${digits}`, () => {
    const { c, ctx } = canvas2d(512, 512);
    ctx.fillStyle = '#3b332f';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = revealed ? '#e8c063' : '#7a6a58';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) {                       // 分鐘刻度：影子才讀得準
      const a = (i / 60) * Math.PI * 2;
      const big = i % 5 === 0;
      ctx.lineWidth = big ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230);
      ctx.lineTo(256 + Math.cos(a) * (big ? 210 : 220), 256 + Math.sin(a) * (big ? 210 : 220));
      ctx.stroke();
    }
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = revealed ? '#f0d48a' : '#a8977c';
      ctx.font = '600 44px "Songti TC","PMingLiU",serif';
      ctx.fillText(String(i), 256 + Math.cos(a) * 180, 256 + Math.sin(a) * 180);
    }
    ctx.fillStyle = revealed ? '#f5e6b8' : '#bda987';
    ctx.font = '600 34px "Songti TC","PMingLiU",serif';
    ctx.fillText('第十三幕', 256, 330);
    ctx.font = '400 24px "Songti TC","PMingLiU",serif';
    ctx.fillText('開　演', 256, 368);
    if (revealed && digits) {
      ctx.fillStyle = '#f5e6b8';
      ctx.font = '600 70px "Songti TC","PMingLiU",serif';
      ctx.fillText('0 3 1 5', 256, 196);
    }
    grain(ctx, 512, 512, 20, 0.07);
    return toTexture(c);
  });
}

/** 徽記圖案（太陽／月亮／星星） */
export function sigilTexture(kind) {
  return memo(`sigil-${kind}`, () => {
    const { c, ctx } = canvas2d(256, 256);
    ctx.fillStyle = '#141017';
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    ctx.strokeStyle = '#f0d48a';
    ctx.fillStyle = '#f0d48a';
    ctx.lineWidth = 7;
    if (kind === 'sun') {
      ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62);
        ctx.lineTo(Math.cos(a) * 92, Math.sin(a) * 92);
        ctx.stroke();
      }
      ctx.font = '600 40px "Songti TC",serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#141017';
      ctx.fillText('4', 0, 16);
    } else if (kind === 'moon') {
      ctx.beginPath();
      ctx.arc(6, 0, 74, Math.PI * 0.32, Math.PI * 1.68);
      ctx.arc(-26, 0, 76, Math.PI * 1.72, Math.PI * 0.28, true);
      ctx.fill();
      ctx.fillStyle = '#141017';
      ctx.font = '600 40px "Songti TC",serif';
      ctx.textAlign = 'center';
      ctx.fillText('7', -8, 16);
    } else {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 38 : 88;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#141017';
      ctx.font = '600 34px "Songti TC",serif';
      ctx.textAlign = 'center';
      ctx.fillText('2', 0, 14);
    }
    return toTexture(c);
  });
}

/** 地面腳印感測區號碼 */
export function footPlateTexture(n) {
  return memo(`foot-${n}`, () => {
    const { c, ctx } = canvas2d(256, 256);
    ctx.fillStyle = '#221a15';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(200,164,77,0.5)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(16, 16, 224, 224);
    ctx.setLineDash([]);
    // 腳印輪廓
    ctx.fillStyle = 'rgba(200,164,77,0.22)';
    ctx.beginPath();
    ctx.ellipse(128, 112, 44, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(128, 196, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0d48a';
    ctx.font = '600 92px "Songti TC",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), 128, 122);
    return toTexture(c);
  });
}

export function labelTexture(text, { w = 512, h = 128, size = 46, color = '#e8dcc0', bg = '#1a1620' } = {}) {
  return memo(`label-${text}-${w}-${h}-${size}`, () => {
    const { c, ctx } = canvas2d(w, h);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(200,164,77,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = color;
    ctx.font = `500 ${size}px "Songti TC","Noto Serif TC",serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
    return toTexture(c);
  });
}

/** 工作檯上的排練單（重量關係）。只給關係與規矩，怎麼擺要自己推 */
export const SHEET_LINES = ['鴿 ＝ 硬幣 ＋ 硬幣', '帽 ＝ 鴿 ＋ 硬幣', '兔 ＝ 帽 ＋ 鴿'];
export const SHEET_RULE = '謝幕時五樣道具都要上台，一樣也不能少。';
export const rehearsalSheetTexture = () => memo('sheet', () => {
  const { c, ctx } = canvas2d(512, 384);
  ctx.fillStyle = '#e6dcc0';
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#1a1009';
  ctx.font = '700 36px "Songti TC","PMingLiU",serif';
  ctx.textAlign = 'left';
  ctx.fillText('排練單 · 道具重量', 36, 62);
  ctx.font = '700 36px "Songti TC","PMingLiU",serif';
  ctx.strokeStyle = '#1a1009';
  ctx.lineWidth = 1.8;                 // 描粗：隔著一公尺看，細明體會糊成淡褐色
  SHEET_LINES.forEach((l, i) => { ctx.fillText(l, 44, 140 + i * 56); ctx.strokeText(l, 44, 140 + i * 56); });
  ctx.strokeStyle = 'rgba(43,31,20,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(36, 84); ctx.lineTo(476, 84); ctx.stroke();
  ctx.fillStyle = '#8a1f2e';
  ctx.font = '600 23px "Kaiti TC","DFKai-SB",serif';
  ctx.fillText(SHEET_RULE, 36, 334);
  grain(ctx, 512, 384, 18, 0.06);
  return toTexture(c);
});

// ── 共用材質 ──────────────────────────────────────────────────
export const M = {
  brass: (extra = {}) => new THREE.MeshStandardMaterial({
    color: 0xc8a44d, metalness: 0.9, roughness: 0.32,
    emissive: 0x2a1d06, emissiveIntensity: 1, ...extra
  }),
  darkMetal: (extra = {}) => new THREE.MeshStandardMaterial({
    color: 0x3a3a42, metalness: 0.8, roughness: 0.45,
    emissive: 0x0a0a0f, emissiveIntensity: 1, ...extra
  }),
  wood: (extra = {}) => new THREE.MeshStandardMaterial({
    map: woodTexture(), color: 0x9a7551, roughness: 0.72, metalness: 0.05,
    emissive: 0x0d0906, emissiveIntensity: 1, ...extra
  }),
  glass: (extra = {}) => new THREE.MeshStandardMaterial({
    color: 0xaad4e0, transparent: true, opacity: 0.22,
    metalness: 0.1, roughness: 0.08, side: THREE.DoubleSide, ...extra
  }),
  mirror: (extra = {}) => new THREE.MeshStandardMaterial({
    color: 0x9fb0c0, metalness: 1, roughness: 0.08,
    emissive: 0x10161c, emissiveIntensity: 1, ...extra
  }),
  glow: (color = 0xf0d48a, intensity = 1.6) => new THREE.MeshStandardMaterial({
    color: 0x0a0a0a, emissive: color, emissiveIntensity: intensity, roughness: 1, metalness: 0
  }),
  paper: (map, extra = {}) => new THREE.MeshStandardMaterial({
    // 發光也跟著紙面走：游標指到時整張紙提亮，墨字仍然是深的
    map, emissiveMap: map, roughness: 0.92, metalness: 0,
    emissive: 0x141010, emissiveIntensity: 1, ...extra
  }),
  velvet: (extra = {}) => new THREE.MeshStandardMaterial({
    map: velvetTexture(), color: 0x8c3040, roughness: 0.95, metalness: 0,
    emissive: 0x14060a, emissiveIntensity: 1, ...extra
  })
};

export function disposeTextureCache() {
  cache.forEach((tex) => tex?.dispose?.());
  cache.clear();
}
