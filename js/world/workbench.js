// 機關工作檯（M 線）：天平 → 磁取杖尖 → 組裝魔杖 → 感測牆 → 星之核心
// 西牆南段。感測牆的節點位置本身就是線索：面對牆時「最上是北、最右是東」。

import THREE from '../core/three.js';
import { ROOM } from '../config.js';
import { M, rehearsalSheetTexture, labelTexture } from './materials.js';
import { damp, deg } from '../core/util.js';

const WEST = -ROOM.halfW + 0.05;

// 感測牆節點：[z, y, 方位]；面對西牆時 z 越小＝越靠玩家右手邊
const NODES_POS = [
  [1.2, 2.20, 'N'],
  [0.45, 1.62, 'E'],
  [1.2, 1.04, 'S'],
  [1.95, 1.62, 'W'],
  [0.68, 2.02, null],
  [1.72, 2.02, null],
  [0.68, 1.22, null],
  [1.72, 1.22, null]
];

export function buildWorkbench({ scene, interaction, store, game, controls }) {
  const group = new THREE.Group();
  group.name = 'workbench';
  scene.add(group);

  const wood = M.wood({ color: 0x6b4a2c });
  const brass = M.brass();

  // ── 工作檯 ────────────────────────────────────────────────
  const bench = new THREE.Group();
  bench.position.set(WEST + 0.42, 0, 0.6);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 2.0), wood);
  top.position.y = 0.86;
  top.receiveShadow = true;
  bench.add(top);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 1.9), M.wood({ color: 0x4d3722 }));
  apron.position.y = 0.7;
  bench.add(apron);
  for (const dz of [-0.88, 0.88]) {
    for (const dx of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), wood);
      leg.position.set(dx, 0.41, dz);
      bench.add(leg);
    }
  }
  group.add(bench);
  controls.addBoxCollider(bench.position.x, bench.position.z, 0.9, 2.1);

  // 牆上排練單
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.46),
    M.paper(rehearsalSheetTexture(), { color: 0x948d7c })   // 工作燈就在旁邊，壓暗紙面墨字才清楚
  );
  sheet.position.set(WEST + 0.02, 1.62, 0.0);
  sheet.rotation.y = Math.PI / 2;
  group.add(sheet);
  interaction.add(sheet, {
    id: 'rehearsal-sheet',
    label: '排練單',
    hint: '道具的重量關係',
    distance: 2.2,
    onClick: () => game.trigger('M01-sheet')
  });

  // ── 天平（M01）────────────────────────────────────────────
  const balance = new THREE.Group();
  balance.position.set(bench.position.x, 0.9, -0.12);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.34, 12), brass);
  column.position.y = 0.17;
  balance.add(column);
  const beam = new THREE.Group();
  beam.position.y = 0.34;
  const beamBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.62), brass);
  beam.add(beamBar);
  const pans = [];
  for (const dz of [-0.3, 0.3]) {
    const pan = new THREE.Group();
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.02, 18), brass);
    pan.add(dish);
    for (const a of [0, Math.PI * 0.66, Math.PI * 1.33]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 4), brass);
      wire.position.set(Math.cos(a) * 0.07, 0.07, Math.sin(a) * 0.07);
      wire.rotation.z = Math.cos(a) * 0.4;
      wire.rotation.x = -Math.sin(a) * 0.4;
      pan.add(wire);
    }
    pan.position.set(0, -0.14, dz);
    beam.add(pan);
    pans.push(pan);
  }
  balance.add(beam);
  group.add(balance);

  interaction.add(balance, {
    id: 'balance',
    label: '道具天平',
    hint: () => (store.isDone('M01') ? '鎖扣已經開了' : '兩側放上道具'),
    distance: 2.0,
    onClick: () => game.trigger('M01')
  });

  // 五樣道具（放在檯面上）：兔、鴿、帽、兩枚硬幣——和天平面板裡的一樣多
  const propModels = new THREE.Group();
  const matte = (color, metalness = 0.1) => new THREE.MeshStandardMaterial({
    color, roughness: 0.6, metalness, emissive: 0x0e0c0a, emissiveIntensity: 1
  });
  const part = (geo, mat, x, y, z, rot = null, scale = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    return m;
  };
  const prop = (z, parts) => {
    const g = new THREE.Group();
    g.position.set(bench.position.x - 0.1, 0.9, z);
    parts.forEach((p) => g.add(p));
    propModels.add(g);
  };
  const fur = matte(0xd8cfc0);
  const feather = matte(0xe4e2dc);
  const felt = matte(0x2a2429);
  const gold = matte(0xc8a44d, 0.9);
  prop(0.42, [
    part(new THREE.SphereGeometry(0.055, 14, 10), fur, 0, 0.05, 0, null, [1.2, 0.95, 0.95]),
    part(new THREE.SphereGeometry(0.034, 12, 10), fur, 0.055, 0.1, 0),
    part(new THREE.CylinderGeometry(0.008, 0.011, 0.075, 8), fur, 0.045, 0.16, -0.015, [0.12, 0, 0.18]),
    part(new THREE.CylinderGeometry(0.008, 0.011, 0.075, 8), fur, 0.045, 0.16, 0.015, [-0.12, 0, 0.18])
  ]);
  prop(0.62, [
    part(new THREE.SphereGeometry(0.042, 14, 10), feather, 0, 0.05, 0, null, [1.45, 0.9, 0.9]),
    part(new THREE.SphereGeometry(0.024, 12, 10), feather, 0.055, 0.092, 0),
    part(new THREE.ConeGeometry(0.008, 0.022, 8), gold, 0.086, 0.09, 0, [0, 0, -Math.PI / 2]),
    part(new THREE.ConeGeometry(0.03, 0.09, 8), feather, -0.075, 0.056, 0, [0, 0, Math.PI / 2], [1, 1, 0.5])
  ]);
  prop(0.82, [
    part(new THREE.CylinderGeometry(0.05, 0.045, 0.085, 18), felt, 0, 0.048, 0),
    part(new THREE.CylinderGeometry(0.08, 0.08, 0.007, 20), felt, 0, 0.005, 0),
    part(new THREE.CylinderGeometry(0.047, 0.0465, 0.014, 18), matte(0x7c2233), 0, 0.02, 0)
  ]);
  prop(0.98, [part(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 20), gold, 0, 0.006, 0)]);
  prop(1.07, [part(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 20), gold, 0.02, 0.006, 0)]);
  group.add(propModels);

  // ── 玻璃櫃（M02）──────────────────────────────────────────
  const cabinet = new THREE.Group();
  cabinet.position.set(WEST + 0.34, 0, 2.3);
  // 底座＋背板＋側板圍出一格，玻璃後面才真的看得到杖尖
  const cabWood = M.wood({ color: 0x4a3520 });
  for (const [w, h, d, x, y, z] of [
    [0.6, 0.38, 0.9, 0, 0.19, 0], [0.04, 0.72, 0.9, -0.28, 0.74, 0],
    [0.6, 0.72, 0.04, 0, 0.74, 0.43], [0.6, 0.72, 0.04, 0, 0.74, -0.43]
  ]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cabWood);
    board.position.set(x, y, z);
    cabinet.add(board);
  }
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.34), M.velvet({ color: 0x7c2233, emissive: 0x2a0c12 }));
  cushion.position.set(0.08, 0.415, 0);
  cabinet.add(cushion);
  const cabGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.7), M.glass({ opacity: 0.12 }));
  cabGlass.position.set(0.31, 0.72, 0);
  cabGlass.rotation.y = Math.PI / 2;
  cabinet.add(cabGlass);
  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.96), wood);
  cabTop.position.y = 1.12;
  cabinet.add(cabTop);
  // 內部的杖尖
  const wandTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16, 10), brass);
  wandTip.position.set(0.08, 0.475, 0);
  wandTip.rotation.x = deg(90);
  cabinet.add(wandTip);
  const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 10), M.darkMetal());
  keyhole.rotation.z = deg(90);
  keyhole.position.set(0.31, 0.26, 0);
  cabinet.add(keyhole);
  group.add(cabinet);
  controls.addBoxCollider(cabinet.position.x, cabinet.position.z, 0.7, 1.0);

  interaction.add(cabinet, {
    id: 'glass-case',
    label: '玻璃櫃',
    hint: () => (store.hasItem('case-key') ? '用磁鐵把杖尖帶出來' : '鎖著'),
    distance: 2.2,
    onClick: () => game.trigger('M02')
  });

  // ── 三段魔杖（M03）────────────────────────────────────────
  const wandParts = new THREE.Group();
  wandParts.position.set(bench.position.x + 0.06, 0.92, 1.42);
  const segs = [];
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.2, 12),
      M.wood({ color: 0x3a2a1a })
    );
    seg.rotation.z = deg(90);
    seg.position.set(0, 0, -0.22 + i * 0.22);
    // 刻痕
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.006, 0.03), M.brass());
    notch.position.set(0, 0.019, 0);
    seg.add(notch);
    wandParts.add(seg);
    segs.push(seg);
  }
  group.add(wandParts);

  interaction.add(wandParts, {
    id: 'wand-parts',
    hitBox: [0.32, 0.22, 0.78],
    label: () => (store.hasItem('wand') ? '完整魔杖' : '三段魔杖'),
    hint: () => (store.hasItem('wand-tip') ? '轉動各段對齊木紋' : '缺了最後一段'),
    distance: 2.0,
    onClick: () => game.trigger('M03')
  });

  // ── 感測牆節點（M04）──────────────────────────────────────
  const nodeMeshes = [];
  const constellation = new THREE.Group();
  group.add(constellation);
  NODES_POS.forEach(([z, y, dir], i) => {
    const node = new THREE.Group();
    node.position.set(WEST + 0.02, y, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.01, 8, 20), brass);
    ring.rotation.y = Math.PI / 2;
    node.add(ring);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0x14121a, emissive: 0x9fb7d8, emissiveIntensity: 0.25 })
    );
    node.add(core);
    constellation.add(node);
    nodeMeshes.push({ node, core, dir });

    interaction.add(node, {
      id: `constellation-${i}`,
      label: '星座節點',
      hint: () => (store.hasItem('wand') ? '用杖尖碰觸' : '需要完整的魔杖'),
      distance: 2.2,
      hitBox: [0.16, 0.2, 0.2],
      enabled: () => !store.isDone('M04'),
      onClick: () => game.trigger('M04', { dir, index: i })
    });
  });

  // 節點之間的連線（星座感）
  const linkMat = new THREE.LineBasicMaterial({ color: 0x3d4a63, transparent: true, opacity: 0.5 });
  const linkPairs = [[0, 4], [4, 1], [1, 6], [6, 2], [2, 7], [7, 3], [3, 5], [5, 0]];
  for (const [a, b] of linkPairs) {
    const pa = NODES_POS[a];
    const pb = NODES_POS[b];
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(WEST + 0.015, pa[1], pa[0]),
      new THREE.Vector3(WEST + 0.015, pb[1], pb[0])
    ]);
    constellation.add(new THREE.Line(geo, linkMat));
  }

  const wallPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.2),
    new THREE.MeshStandardMaterial({
      map: labelTexture('感測牆', { w: 400, h: 100, size: 52 }),
      emissive: 0x1a1408, emissiveIntensity: 1
    })
  );
  wallPlate.position.set(WEST + 0.02, 0.6, 1.2);
  wallPlate.rotation.y = Math.PI / 2;
  group.add(wallPlate);

  // ── 狀態 ─────────────────────────────────────────────────
  let balanceTilt = 0;
  let balanceTarget = 0;
  let wandAssembled = false;

  const api = {
    group, nodeMeshes, segs,

    setBalanceTilt(v) { balanceTarget = v; },

    unlockCase() {
      keyhole.material.emissive.setHex(0xc8a44d);
      keyhole.material.emissiveIntensity = 1.4;
    },

    removeWandTip() { wandTip.visible = false; },

    assembleWand() {
      wandAssembled = true;
      segs.forEach((s, i) => {
        s.position.set(0, 0, -0.22 + i * 0.22);
      });
      // 三段併成一根：置中並延長
      segs[0].position.z = -0.2;
      segs[1].position.z = 0;
      segs[2].position.z = 0.2;
      segs.forEach((s) => { s.material.emissive.setHex(0x2a1d06); s.material.emissiveIntensity = 1; });
    },

    litNode(dirOrIndex, on = true) {
      const entry = typeof dirOrIndex === 'number'
        ? nodeMeshes[dirOrIndex]
        : nodeMeshes.find((n) => n.dir === dirOrIndex);
      if (entry) entry.core.material.emissiveIntensity = on ? 2.6 : 0.25;
    },

    resetNodes() { nodeMeshes.forEach((n) => { n.core.material.emissiveIntensity = 0.25; }); },

    errorFlash() {
      nodeMeshes.forEach((n) => {
        n.core.material.emissive.setHex(0xff5a4a);
        n.core.material.emissiveIntensity = 2.2;
      });
      setTimeout(() => nodeMeshes.forEach((n) => {
        n.core.material.emissive.setHex(0x9fb7d8);
        n.core.material.emissiveIntensity = 0.25;
      }), 420);
    },

    allNodesOn() {
      nodeMeshes.forEach((n) => { n.core.material.emissiveIntensity = n.dir ? 2.6 : 0.6; });
    },

    update(dt, elapsed) {
      balanceTilt = damp(balanceTilt, balanceTarget, 4, dt);
      beam.rotation.x = balanceTilt * deg(12);
      pans.forEach((p, i) => { p.position.y = -0.14 + (i === 0 ? 1 : -1) * balanceTilt * 0.06; });
      if (wandAssembled) {
        wandParts.position.y = 0.92 + Math.sin(elapsed * 1.4) * 0.006;
      }
      nodeMeshes.forEach((n, i) => {
        if (n.core.material.emissiveIntensity > 1) {
          n.core.material.emissiveIntensity = 2.2 + Math.sin(elapsed * 5 + i) * 0.4;
        }
      });
    }
  };

  // 還原存檔外觀
  if (store.flag('caseOpen', false) || store.isDone('M02')) api.unlockCase();
  if (store.hasItem('wand-tip')) api.removeWandTip();
  if (store.hasItem('wand')) api.assembleWand();
  if (store.isDone('M04')) api.allNodesOn();

  return api;
}
