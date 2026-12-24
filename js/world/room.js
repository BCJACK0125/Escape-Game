// 房間外殼與燈光。長方形單房，中央保留表演區，三面牆各屬一條支線。
//   北牆 z=-4 光影畫廊 ｜ 東牆 x=+6 聲音檔案區 ｜ 西牆 x=-6 機關工作檯 ｜ 南牆 z=+4 終幕牆

import THREE from '../core/three.js';
import { ROOM } from '../config.js';
import {
  M, floorTexture, plasterTexture, clockFaceTexture, labelTexture, auditoriumTexture, rugTexture
} from './materials.js';
import { deg, damp, prefersReducedMotion } from '../core/util.js';

// 燈光的「滿檔」亮度。所有暗場、閃爍、分段點亮都從這裡乘上係數
const LAMP = 34;
const WORK = { L: 26, S: 22, M: 22 };
const WASH = 9;

export function buildRoom({ scene, controls }) {
  const group = new THREE.Group();
  group.name = 'room';
  scene.add(group);

  const { width: W, depth: D, height: H, halfW, halfD } = ROOM;

  // ── 地板 / 天花板 ──────────────────────────────────────────
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({
      map: floorTexture(), color: 0xd8cfc4, roughness: 0.78, metalness: 0.04,
      emissive: 0x15100c, emissiveIntensity: 1
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 1 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  group.add(ceiling);

  // ── 四面牆 ────────────────────────────────────────────────
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterTexture(), color: 0xcfc6bd, roughness: 0.94, metalness: 0,
    emissive: 0x14110f, emissiveIntensity: 1
  });

  function wall(w, h, pos, rotY) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.y = rotY;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const northWall = wall(W, H, [0, H / 2, -halfD], 0);
  wall(W, H, [0, H / 2, halfD], Math.PI);
  wall(D, H, [-halfW, H / 2, 0], Math.PI / 2);
  wall(D, H, [halfW, H / 2, 0], -Math.PI / 2);

  // 踢腳板：讓牆與地板的交界不會太生硬
  const baseMat = M.wood({ color: 0x5c452e });
  const bases = [
    [W, 0.22, 0.08, 0, 0.11, -halfD + 0.04],
    [W, 0.22, 0.08, 0, 0.11, halfD - 0.04],
    [0.08, 0.22, D, -halfW + 0.04, 0.11, 0],
    [0.08, 0.22, D, halfW - 0.04, 0.11, 0]
  ];
  for (const [sx, sy, sz, x, y, z] of bases) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), baseMat);
    b.position.set(x, y, z);
    group.add(b);
  }

  // 護牆板與腰線：北、東、西三面（南面是布幕）
  const dadoMat = M.wood({ color: 0x7d6042 });
  const railMat = M.wood({ color: 0x8f6d49 });
  const dado = (len, x, z, along) => {
    const add = (sx, sy, sz, px, py, pz, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(px, py, pz);
      group.add(m);
    };
    const flat = along === 'x';
    add(flat ? len : 0.02, 0.86, flat ? 0.02 : len, x, 0.5, z, dadoMat);
    add(flat ? len : 0.045, 0.05, flat ? 0.045 : len, x, 0.95, z, railMat);
    const n = Math.round(len / 0.8);
    for (let i = 0; i <= n; i++) {
      const p = -len / 2 + (len / n) * i;
      add(flat ? 0.07 : 0.034, 0.74, flat ? 0.034 : 0.07, flat ? x + p : x, 0.57, flat ? z : z + p, railMat);
    }
  };
  dado(W, 0, -halfD + 0.01, 'x');
  dado(D, -halfW + 0.01, 0, 'z');
  dado(D, halfW - 0.01, 0, 'z');

  // 天花板的橫樑
  const beamMat = M.wood({ color: 0x5c452e });
  for (const x of [-3.5, -1.35, 1.35, 3.5]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, D), beamMat);
    b.position.set(x, H - 0.1, 0);
    group.add(b);
  }

  // 自動機腳下的圓毯
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 48),
    new THREE.MeshStandardMaterial({ map: rugTexture(), color: 0xe0d6cc, roughness: 1, emissive: 0x100a0a, emissiveIntensity: 1 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.006, -1.2);
  rug.receiveShadow = true;
  group.add(rug);

  // 戲箱：貼著南牆，還沒寄出去
  const trunk = new THREE.Group();
  trunk.position.set(4.0, 0, 3.22);
  const box3 = (sx, sy, sz, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    trunk.add(m);
    return m;
  };
  box3(1.0, 0.46, 0.52, 0, 0.23, 0, M.wood({ color: 0x7a5a3c })).castShadow = true;
  box3(1.03, 0.1, 0.55, 0, 0.5, 0, M.wood({ color: 0x8a6846 }));
  for (const x of [-0.38, 0.38]) box3(0.06, 0.58, 0.57, x, 0.28, 0, M.brass());
  box3(0.12, 0.1, 0.03, 0, 0.42, -0.28, M.brass());
  const trunkLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.12),
    new THREE.MeshStandardMaterial({ map: labelTexture('林默　長明大戲院', { w: 512, h: 122, size: 46, bg: '#cdbc92', color: '#2b1d10' }), roughness: 0.9 })
  );
  trunkLabel.position.set(0, 0.2, -0.265);
  trunkLabel.rotation.y = Math.PI;
  trunk.add(trunkLabel);
  group.add(trunk);
  controls.addBoxCollider(4.0, 3.22, 1.1, 0.6);

  // 衣帽架：黑暗裡看起來像站著一個人
  const stand = new THREE.Group();
  stand.position.set(-5.45, 0, 3.4);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.78, 10), M.wood({ color: 0x6a4c30 }));
  pole.position.y = 0.89;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 16), M.wood({ color: 0x6a4c30 }));
  foot.position.y = 0.025;
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x2c2731, roughness: 1, emissive: 0x08070a, emissiveIntensity: 1 });
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.27, 1.02, 14), coatMat);
  coat.position.y = 0.98;
  coat.scale.z = 0.66;
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), coatMat);
  shoulders.position.y = 1.47;
  shoulders.scale.set(1.15, 0.45, 0.66);
  const topHat = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.2, 18), coatMat);
  topHat.position.y = 1.86;
  const topBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.012, 20), coatMat);
  topBrim.position.y = 1.76;
  stand.add(pole, foot, coat, shoulders, topHat, topBrim);
  stand.rotation.y = deg(135);
  group.add(stand);
  controls.addBoxCollider(-5.45, 3.4, 0.5, 0.5);

  // ── 南牆：左右對開的絨布幕，後面是真的觀眾席 ─────────────────
  const auditorium = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshBasicMaterial({ map: auditoriumTexture(), color: 0x8f8f8f })   // 台下沒開燈，只有門縫的光
  );
  auditorium.position.set(0, H / 2, halfD - 0.02);
  auditorium.rotation.y = Math.PI;
  auditorium.visible = false;            // 幕拉開才需要畫
  group.add(auditorium);

  const curtain = new THREE.Group();
  const curtainMat = M.velvet({ side: THREE.DoubleSide });
  const FOLDS = 13;                      // 每半幅的褶數
  const halves = [-1, 1].map((side) => {
    const half = new THREE.Group();
    half.position.set(side * halfW, 0, halfD - 0.17);   // 以外側為軸，拉開時往兩邊收
    const geo = new THREE.PlaneGeometry(W / 2 + 0.06, H - 0.08, FOLDS * 10, 1);
    const pos = geo.attributes.position;
    if (pos) {                           // 一整片連續起伏的布，沒有接縫
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) / (W / 2) + 0.5) * FOLDS * Math.PI * 2;
        const sway = pos.getY(i) < 0 ? 1.18 : 0.86;     // 下襬散、上緣收
        pos.setZ(i, (Math.sin(u) * 0.085 + Math.sin(u * 2.3 + 1.1) * 0.018) * sway);
      }
      geo.computeVertexNormals();
    }
    const cloth = new THREE.Mesh(geo, curtainMat);
    cloth.position.set(-side * (W / 4 - 0.02), (H - 0.08) / 2, 0);
    cloth.receiveShadow = true;
    half.add(cloth);
    curtain.add(half);
    return half;
  });
  const pelmet = new THREE.Mesh(new THREE.BoxGeometry(W, 0.42, 0.34), curtainMat);
  pelmet.position.set(0, H - 0.22, halfD - 0.2);
  curtain.add(pelmet);
  group.add(curtain);

  // ── 拱框（讓房間有舞台感）──────────────────────────────────
  const archMat = M.wood({ color: 0x7a5a38 });
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, 0.3), archMat);
  archTop.position.set(0, H - 0.5, halfD - 0.55);
  group.add(archTop);
  for (const sx of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.3, H - 0.5, 0.3), archMat);
    col.position.set(sx * (halfW - 0.2), (H - 0.5) / 2, halfD - 0.55);
    group.add(col);
  }

  // ── 牆面區域標籤 ───────────────────────────────────────────
  function signage(text, pos, rotY) {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.36),
      new THREE.MeshStandardMaterial({
        map: labelTexture(text, { w: 512, h: 122, size: 52 }),
        roughness: 0.8, emissive: 0x1a1408, emissiveIntensity: 0.9
      })
    );
    plate.position.set(...pos);
    plate.rotation.y = rotY;
    group.add(plate);
    return plate;
  }
  signage('光影畫廊', [-4.6, 2.95, -halfD + 0.03], 0);
  signage('聲音檔案區', [halfW - 0.03, 2.95, -1.7], -Math.PI / 2);
  signage('機關工作檯', [-halfW + 0.03, 2.95, 1.6], Math.PI / 2);

  // ── 北牆鐘面（P02）────────────────────────────────────────
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 2.15, -halfD + 0.04);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 48),
    new THREE.MeshStandardMaterial({
      map: clockFaceTexture(false), roughness: 0.9,
      emissive: 0x181410, emissiveIntensity: 1
    })
  );
  clockGroup.add(clockFace);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.03, 8, 48), M.brass());
  clockGroup.add(rim);

  // 影子指針：燈罩刻孔投出的兩道暗影
  function shadowHand(len, w) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshBasicMaterial({ color: 0x0a0708, transparent: true, opacity: 0.62 })
    );
    m.geometry.translate(0, len / 2, 0);
    m.position.z = 0.012;
    m.visible = false;
    clockGroup.add(m);
    return m;
  }
  const hourHand = shadowHand(0.44, 0.055);
  const minuteHand = shadowHand(0.7, 0.032);
  group.add(clockGroup);

  // ── 吊燈與燈繩（P01 / P02）────────────────────────────────
  const lamp = new THREE.Group();
  lamp.position.set(0, 0, -2.35);
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 1.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 1 })
  );
  cord.position.y = H - 0.65;
  lamp.add(cord);

  const shade = new THREE.Group();
  shade.position.y = H - 1.30;
  const shadeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.46, 0.4, 24, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x2b2118, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide,
      emissive: 0x000000, emissiveIntensity: 1
    })
  );
  shade.add(shadeBody);
  // 刻孔：兩道長短不同的縫
  for (const [ang, len, w] of [[0, 0.26, 0.035], [0, 0.15, 0.05]]) {
    const slit = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({ color: 0xf5e3b0, emissive: 0xf0d48a, emissiveIntensity: 0.2, side: THREE.DoubleSide })
    );
    slit.position.set(Math.sin(ang) * 0.4, 0, Math.cos(ang) * -0.4);
    shade.add(slit);
  }
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x1a1712, emissive: 0xffd9a0, emissiveIntensity: 0 })
  );
  bulb.position.y = -0.02;
  shade.add(bulb);
  lamp.add(shade);

  // 舞台燈繩（P01 的操作對象）
  // 握把刻意放在 1.42 m —— 站著伸手就到的高度，而不是在視線上方。
  const pullCord = new THREE.Group();
  pullCord.position.set(0.62, 0, -2.35);
  const KNOB_Y = 1.42;
  const cordLine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, H - KNOB_Y - 0.06, 6),
    new THREE.MeshStandardMaterial({ color: 0xe4d7ba, roughness: 1, emissive: 0x2a2418, emissiveIntensity: 1 })
  );
  cordLine.position.y = KNOB_Y + (H - KNOB_Y) / 2;
  pullCord.add(cordLine);
  // 銅環 + 流蘇握把：比原本的小球明顯得多
  const cordRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 18), M.brass());
  cordRing.rotation.x = Math.PI / 2;
  cordRing.position.y = KNOB_Y + 0.16;
  pullCord.add(cordRing);
  const cordKnob = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 14), M.brass());
  cordKnob.position.y = KNOB_Y;
  pullCord.add(cordKnob);
  const cordTip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), M.brass());
  cordTip.position.y = KNOB_Y - 0.11;
  pullCord.add(cordTip);
  group.add(lamp, pullCord);

  const lampLight = new THREE.PointLight(0xffcf94, 0, 15, 2);
  lampLight.position.set(0, H - 1.36, -2.35);
  lampLight.castShadow = true;
  lampLight.shadow.mapSize.set(1024, 1024);
  group.add(lampLight);

  // ── 環境光與三面牆工作燈 ───────────────────────────────────
  group.add(new THREE.AmbientLight(0x50476a, 1.35));
  const hemi = new THREE.HemisphereLight(0x5a5075, 0x2c2016, 1.15);
  group.add(hemi);

  const workLights = {
    L: new THREE.PointLight(0xffd487, 0, 13, 2),
    S: new THREE.PointLight(0x9fc4e8, 0, 13, 2),
    M: new THREE.PointLight(0xffb877, 0, 13, 2)
  };
  workLights.L.position.set(-3.4, 2.9, -3.1);
  workLights.S.position.set(4.9, 2.7, 0.2);
  workLights.M.position.set(-4.9, 2.7, 0.2);
  Object.values(workLights).forEach((l) => group.add(l));

  // 幕布的暖紅洗光，一直存在，讓南側不會全黑
  const curtainWash = new THREE.PointLight(0xff6a5a, 9, 10, 2);
  curtainWash.position.set(0, 2.4, halfD - 1.1);
  group.add(curtainWash);

  // ── 表演區聚光燈（G03 完成後亮起）──────────────────────────
  const spot = new THREE.SpotLight(0xfff2d0, 0, 9, deg(24), 0.35, 1.6);
  spot.position.set(0, H - 0.3, 2.2);
  spot.target.position.set(0, 0, 2.2);
  spot.castShadow = true;
  group.add(spot, spot.target);

  // ── 空氣中的塵埃 ───────────────────────────────────────────
  const dustCount = 420;
  const positions = new Float32Array(dustCount * 3);
  const speeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * (W - 0.6);
    positions[i * 3 + 1] = Math.random() * (H - 0.4) + 0.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * (D - 0.6);
    speeds[i] = 0.01 + Math.random() * 0.03;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  // 柔邊圓點貼圖：沒有它，貼近鏡頭的塵埃會變成一塊塊白色方形
  const mote = document.createElement('canvas');
  mote.width = mote.height = 32;
  const mg = mote.getContext('2d');
  const grad = mg.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  mg.fillStyle = grad;
  mg.fillRect(0, 0, 32, 32);
  const moteTex = new THREE.CanvasTexture(mote);
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xd8c9a0, size: 0.02, map: moteTex, transparent: true, opacity: 0.45, depthWrite: false
  }));
  group.add(dust);

  // ── 碰撞體 ────────────────────────────────────────────────
  // 房間邊界由 controls 直接處理；自動機、桌子等各自加自己的碰撞體。
  // 吊燈掛在 2.3 m 高，身體高度沒有東西，所以底下不放碰撞體——
  // 以前這裡有一個 0.9 m 的隱形方塊，和自動機的碰撞體連成一道看不見的牆，
  // 把房間北半部從中間切斷。

  // ── 對外狀態 ──────────────────────────────────────────────
  let flickerT = 0;         // 燈光閃動剩餘時間
  let hush = 1;             // 靜默時全場收暗（1 = 正常）
  let hushWant = 1;
  let mood = { work: 1, wash: 1 };   // 每一幕的光線氣氛
  let moodNow = { work: 1, wash: 1 };
  let alarm = 0;            // 最後五分鐘：幕布透出紅光
  let curtainOpen = 0;
  let curtainWant = 0;
  const work = { L: null, S: null, M: null };   // 每盞工作燈：null = 關，否則 { level, delay }
  let lampOn = false;
  let cordHint = false;
  let shadeAngle = deg(0);
  let targetShadeAngle = shadeAngle;

  const api = {
    group, floor, northWall, clockGroup, curtain, spot, lampLight, workLights, shade,
    pullCord, lamp,
    /** 工作燈逐盞接通時呼叫：onBreaker('L' | 'S' | 'M', 位置) */
    onBreaker: null,
    clockPos: [0, 2.15, -halfD + 0.1],
    shadePos: [0, H - 1.3, -2.35],
    get curtainOpen() { return curtainOpen; },

    /** 燈閃兩下（時間警告、機關咬合）。減少動態效果時不閃 */
    flicker(seconds = 0.9) { if (!prefersReducedMotion()) flickerT = seconds; },
    /** 全場收暗，只留一點光（聆聽、過場） */
    setHush(on) { hushWant = on ? 0.3 : 1; },
    /** 第二幕光線收向中央，第三幕幕布亮起來 */
    setAct(n) { mood = [{ work: 1, wash: 1 }, { work: 1, wash: 1 }, { work: 0.62, wash: 1.25 }, { work: 0.5, wash: 1.9 }][n] || mood; },
    setAlarm(k) { alarm = k; },
    openCurtain() { curtainWant = 1; auditorium.visible = true; },
    get lampOn() { return lampOn; },
    get shadeAngle() { return shadeAngle; },

    /** 序幕的導引：讓燈繩握把在黑暗中自己呼吸，玩家才找得到 */
    setCordHint(on) {
      cordHint = on;
      [cordKnob, cordRing, cordTip].forEach((m) => {
        m.material.emissive.setHex(on ? 0xf0d48a : 0x2a1d06);
        m.material.emissiveIntensity = on ? 1.4 : 1;
      });
      cordLine.material.emissiveIntensity = on ? 2.2 : 1;
    },

    setLampOn(on) {
      lampOn = on;
      lampLight.intensity = on ? LAMP : 0;
      bulb.material.emissiveIntensity = on ? 2.4 : 0;
      shadeBody.material.emissive.setHex(on ? 0x140d05 : 0x000000);
      hourHand.visible = on;
      minuteHand.visible = on;
    },

    setShadeAngle(rad) { targetShadeAngle = rad; },
    nudgeShade(delta) { targetShadeAngle += delta; },

    /** 目前影子指出的時間 */
    shadowTime() {
      const t = ((shadeAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const hoursFloat = (t / (Math.PI * 2)) * 12;
      const hour = Math.floor(hoursFloat) || 12;
      const minute = Math.floor((hoursFloat % 1) * 60);
      return { hour: hour === 0 ? 12 : hour, minute, hoursFloat };
    },

    /** 對上時刻：鐘面整個亮起。引導模式（digits）才直接浮出四個數字 */
    revealClock({ digits = true } = {}) {
      clockFace.material.map = clockFaceTexture(true, digits);
      clockFace.material.emissive.setHex(0x3a2c10);
      clockFace.material.emissiveIntensity = 1.5;
      clockFace.material.needsUpdate = true;
    },

    /** staged：一盞一盞接通（光 → 聲 → 物），每一盞都有開關聲 */
    setWorkLights(on, { staged = false } = {}) {
      Object.keys(workLights).forEach((k, i) => {
        work[k] = on ? { level: staged ? 0 : 1, delay: staged ? 0.35 + i * 0.75 : 0 } : null;
        // 起始就給一點點光（燈絲預熱），也讓「燈已經開了」的判斷立刻成立
        workLights[k].intensity = on ? (staged ? 0.4 : WORK[k]) : 0;
      });
      hemi.intensity = on ? 1.55 : 1.15;
    },

    setSpotlight(on) {
      spot.intensity = on ? 72 : 0;
    },

    update(dt, elapsed) {
      shadeAngle = damp(shadeAngle, targetShadeAngle, 9, dt);
      shade.rotation.y = shadeAngle;
      // 影子跟著燈罩轉：時針＝燈罩角度，分針＝12 倍（真實鐘面比例）
      hourHand.rotation.z = -shadeAngle;
      minuteHand.rotation.z = -shadeAngle * 12;
      // 光線的共同係數：閃爍 × 靜默 × 這一幕的氣氛
      let dim = 1;
      if (flickerT > 0) {
        flickerT -= dt;
        dim = Math.sin(flickerT * 15) > 0.35 ? 0.22 : 1;    // 每秒約兩次，避開光敏頻率
      }
      hush = damp(hush, hushWant, 2.2, dt);
      moodNow.work = damp(moodNow.work, mood.work, 0.8, dt);
      moodNow.wash = damp(moodNow.wash, mood.wash, 0.8, dt);
      if (lampOn) lampLight.intensity = (LAMP + Math.sin(elapsed * 7.3) * 1.1) * dim * hush;
      for (const k of Object.keys(work)) {
        const w = work[k];
        if (!w) continue;
        if (w.delay > 0) {
          w.delay -= dt;
          if (w.delay <= 0) api.onBreaker?.(k, [workLights[k].position.x, 1.6, workLights[k].position.z]);
          continue;
        }
        w.level = damp(w.level, 1, 7, dt);
        workLights[k].intensity = Math.max(0.4, WORK[k] * w.level * dim * hush * moodNow.work);
      }
      const beat = alarm > 0 ? 0.55 + 0.45 * Math.sin(elapsed * 2.4) : 0;
      curtainWash.intensity = WASH * moodNow.wash * dim * (0.4 + hush * 0.6) * (1 + alarm * beat * 1.4);

      // 幕：往兩側收成密密的褶
      if (curtainOpen !== curtainWant) {
        curtainOpen = damp(curtainOpen, curtainWant, 1.1, dt);
        if (Math.abs(curtainOpen - curtainWant) < 0.002) curtainOpen = curtainWant;
        halves.forEach((h) => { h.scale.x = 1 - curtainOpen * 0.8; });
      }
      if (cordHint) {
        const pulse = 1.3 + Math.sin(elapsed * 2.1) * 0.9;
        [cordKnob, cordRing, cordTip].forEach((m) => { m.material.emissiveIntensity = pulse; });
        cordLine.material.emissiveIntensity = 1.6 + Math.sin(elapsed * 2.1) * 0.7;
      }
      // 塵埃緩慢上浮
      const pos = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        pos[i * 3 + 1] += speeds[i] * dt;
        pos[i * 3] += Math.sin(elapsed * 0.4 + i) * 0.0008;
        if (pos[i * 3 + 1] > H - 0.2) pos[i * 3 + 1] = 0.2;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
  };

  api.setLampOn(false);
  api.setWorkLights(false);
  api.setSpotlight(false);
  return api;
}
