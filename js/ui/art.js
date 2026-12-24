// 可以「拿到眼前細看」的物件：節目單、半張照片、魔杖。
// 同一張畫布同時用在 3D 貼圖與近景面板，玩家在房間裡看到的和手上拿的是同一個東西。

import { ANSWERS, DIR_ARROW } from '../config.js';

const SERIF = '"Songti TC","Noto Serif TC","Source Han Serif TC","PMingLiU",serif';
const HAND = '"Kaiti TC","BiauKai","DFKai-SB","KaiTi",serif';

function make(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d') };
}

function agedPaper(g, w, h, light = '#eadfc2', dark = '#cdbc92') {
  const r = g.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, Math.max(w, h) * 0.75);
  r.addColorStop(0, light);
  r.addColorStop(1, dark);
  g.fillStyle = r;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 90; i++) {
    g.fillStyle = `rgba(70,45,20,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
}

/** 告別公演節目單：影子時鐘的時刻要從這裡算出來 */
export function programmeArt() {
  const { c, g } = make(560, 800);
  agedPaper(g, 560, 800);
  g.strokeStyle = 'rgba(90,60,25,.55)';
  g.lineWidth = 3;
  g.strokeRect(24, 24, 512, 752);
  g.lineWidth = 1;
  g.strokeRect(32, 32, 496, 736);
  g.fillStyle = '#2b1d10';
  g.textAlign = 'center';
  g.font = `600 46px ${SERIF}`;
  g.fillText('告 別 公 演', 280, 104);
  g.font = `400 26px ${SERIF}`;
  g.fillText('魔術師　林默', 280, 148);
  g.fillStyle = '#7c2233';
  g.font = `600 24px ${SERIF}`;
  g.fillText('子 夜 場', 280, 196);
  g.fillStyle = '#2b1d10';
  g.fillRect(80, 216, 400, 1.5);

  const row = (y, a, b, color = '#2b1d10', font = `400 27px ${SERIF}`) => {
    g.fillStyle = color;
    g.font = font;
    g.textAlign = 'left';
    g.fillText(a, 78, y);
    g.textAlign = 'right';
    g.fillText(b, 482, y);
    g.fillStyle = 'rgba(43,29,16,.4)';
    for (let x = 90 + g.measureText(a).width; x < 470 - g.measureText(b).width; x += 9) g.fillRect(x, y - 6, 2, 2);
  };
  row(276, '開演', '子夜十二時整');
  row(330, '開場白', '三分鐘');
  row(384, '第一幕至第十二幕', '每幕十六分鐘');
  g.textAlign = 'center';
  g.font = `400 22px ${SERIF}`;
  g.fillStyle = '#5a4426';
  g.fillText('（幕間不休息，一幕接著一幕）', 280, 428);
  g.fillStyle = 'rgba(43,29,16,.5)';
  g.fillRect(150, 462, 260, 1);
  row(526, '第十三幕', '　　　　');
  g.strokeStyle = '#7c2233';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(348, 532);
  g.lineTo(482, 532);
  g.stroke();
  // 林默的紅墨手寫
  g.save();
  g.translate(280, 640);
  g.rotate(-0.045);
  g.fillStyle = '#8a1f2e';
  g.font = `600 30px ${HAND}`;
  g.textAlign = 'center';
  g.fillText('第十二幕一落，它就開演。', 0, -22);
  g.fillText('鐘知道是幾點。', 0, 26);
  g.restore();
  g.fillStyle = '#5a4426';
  g.font = `400 19px ${SERIF}`;
  g.textAlign = 'center';
  g.fillText('長明大戲院　民國三十六年冬', 280, 740);
  return c;
}

/** 半張照片：右半被撕掉。看得到椅子的朝向與打開的傘，看不到立鏡 */
export function photoArt() {
  const { c, g } = make(560, 420);
  g.clearRect(0, 0, 560, 420);
  // 撕裂的右緣
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(470, 0);
  let y = 0;
  let k = 0;
  while (y < 420) {
    y += 16 + ((k * 7) % 13);
    g.lineTo(462 + ((k * 37) % 31) - 14 + Math.sin(k) * 6, Math.min(420, y));
    k++;
  }
  g.lineTo(0, 420);
  g.closePath();
  g.save();
  g.clip();
  g.fillStyle = '#e8dcc0';
  g.fillRect(0, 0, 560, 420);
  // 相紙內的畫面
  g.beginPath();
  g.rect(18, 18, 542, 360);
  g.clip();
  const bg = g.createLinearGradient(0, 18, 0, 378);
  bg.addColorStop(0, '#3a2d20');
  bg.addColorStop(0.62, '#8a7352');
  bg.addColorStop(0.63, '#5d4a33');
  bg.addColorStop(1, '#2f2418');
  g.fillStyle = bg;
  g.fillRect(0, 0, 560, 420);
  // 後方布幕
  for (let i = 0; i < 16; i++) {
    g.fillStyle = `rgba(20,12,6,${0.12 + (i % 2) * 0.12})`;
    g.fillRect(18 + i * 34, 18, 17, 226);
  }
  const spot = g.createRadialGradient(240, 300, 20, 240, 290, 260);
  spot.addColorStop(0, 'rgba(255,236,190,.5)');
  spot.addColorStop(1, 'rgba(255,236,190,0)');
  g.fillStyle = spot;
  g.fillRect(0, 0, 560, 420);

  // 椅子（側面，椅背在右 → 面向左）
  g.fillStyle = '#1c130b';
  g.fillRect(96, 252, 96, 12);           // 椅面
  g.fillRect(180, 150, 12, 114);         // 椅背
  g.fillRect(176, 146, 20, 8);
  g.fillRect(98, 264, 9, 76);
  g.fillRect(182, 264, 9, 76);
  g.fillRect(104, 306, 82, 5);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(146, 344, 66, 9, 0, 0, Math.PI * 2);
  g.fill();

  // 打開的傘
  g.strokeStyle = '#1c130b';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(332, 130);
  g.lineTo(332, 338);
  g.stroke();
  g.fillStyle = '#2a120f';
  g.beginPath();
  g.moveTo(228, 200);
  g.quadraticCurveTo(332, 76, 436, 200);
  g.quadraticCurveTo(410, 184, 384, 200);
  g.quadraticCurveTo(358, 184, 332, 200);
  g.quadraticCurveTo(306, 184, 280, 200);
  g.quadraticCurveTo(254, 184, 228, 200);
  g.fill();
  g.strokeStyle = 'rgba(220,190,140,.3)';
  g.lineWidth = 1.5;
  for (const x of [280, 332, 384]) {
    g.beginPath();
    g.moveTo(332, 132);
    g.lineTo(x, 198);
    g.stroke();
  }
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(332, 344, 46, 7, 0, 0, Math.PI * 2);
  g.fill();
  // 撕口邊只剩一截鏡框：看得出那裡「有東西」，看不出角度
  g.fillStyle = '#150e08';
  g.fillRect(456, 120, 12, 216);
  // 銀鹽顆粒
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,240,210' : '0,0,0'},${Math.random() * 0.1})`;
    g.fillRect(Math.random() * 560, Math.random() * 420, 1.6, 1.6);
  }
  g.restore();
  g.fillStyle = '#5a4426';
  g.font = `400 19px ${HAND}`;
  g.fillText('最後一次排練，攝於觀眾席。', 30, 403);
  return c;
}

/** 組好的魔杖：三道木紋接上之後，刻痕露出四個箭頭 */
export function wandArt() {
  const { c, g } = make(760, 170);
  const wood = g.createLinearGradient(0, 50, 0, 120);
  wood.addColorStop(0, '#2a1c10');
  wood.addColorStop(0.35, '#6a4626');
  wood.addColorStop(1, '#1b1109');
  g.fillStyle = wood;
  g.fillRect(40, 54, 680, 62);
  g.strokeStyle = 'rgba(230,190,120,.22)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(40, 62 + i * 9);
    g.bezierCurveTo(240, 58 + i * 9, 480, 68 + i * 9, 720, 62 + i * 9);
    g.stroke();
  }
  g.fillStyle = '#c8a44d';
  for (const x of [28, 262, 484, 712]) g.fillRect(x, 48, 16, 74);
  g.fillStyle = '#f4dc98';
  g.shadowColor = 'rgba(244,220,152,.7)';
  g.shadowBlur = 12;
  g.font = '700 46px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ANSWERS.wandDirections.forEach((d, i) => g.fillText(DIR_ARROW[d], 140 + i * 160, 86));
  return c;
}

const ART = { programme: programmeArt, 'half-photo': photoArt, wand: wandArt };
const cache = new Map();

export const hasArt = (id) => id in ART;

/** 回傳一張新的 <canvas>（每次複製，才能同時放在兩個地方） */
export function artCanvas(id) {
  if (!cache.has(id)) cache.set(id, ART[id]());
  const src = cache.get(id);
  const { c, g } = make(src.width, src.height);
  g.drawImage(src, 0, 0);
  c.className = `art art--${id}`;
  return c;
}
