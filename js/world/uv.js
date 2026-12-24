// 紫光燈與隱形字跡。
// 燈是真的一束光：照到哪裡、哪裡的圖層才會浮出來，移開就隱去。
// 海報的眼睛、牆上的五個字、終幕詩句的記號，都走這裡同一套規則——
// 玩家學會一次「用紫光看」，後面就會自己想到再用一次。

import THREE from '../core/three.js';
import { ROOM } from '../config.js';
import { inkTexture } from './materials.js';
import { clamp, damp, deg } from '../core/util.js';

const RANGE = 6.5;                  // 照得到多遠
const CONE = [Math.cos(deg(26)), Math.cos(deg(13))];   // 光束邊緣 → 完全照亮

/**
 * 五處隱形字跡。順序就是讀起來的句子：我在觀眾席。
 * 位置分散在三面牆、拱樑與自動機背後，不擋任何主線，找到幾個都算數。
 */
export const INKS = [
  { id: 'wo', char: '我', line: '他們以為我在台上。', pos: [-1.42, 2.36, -ROOM.halfD + 0.015], rotY: 0, w: 0.62 },
  { id: 'zai', char: '在', line: '機關轉動的時候，沒有人看觀眾。', pos: [-ROOM.halfW + 0.015, 2.4, -0.62], rotY: Math.PI / 2, w: 0.62 },
  { id: 'guan', char: '觀', line: '我買了自己的票。第一排，正中間。', pos: [ROOM.halfW - 0.015, 2.35, 1.25], rotY: -Math.PI / 2, w: 0.62 },
  { id: 'zhong', char: '眾', line: '第十三幕，換你們演。', pos: [0, 1.08, -1.445], rotY: Math.PI, w: 0.42 },
  { id: 'xi', char: '席', line: '我在看。', pos: [-1.6, 3.1, ROOM.halfD - 0.708], rotY: Math.PI, w: 0.38 }
];

export function buildUV({ scene, camera, controls }) {
  const lamp = new THREE.SpotLight(0x7a4dff, 0, 10, deg(27), 0.65, 1.5);
  const target = lamp.target;
  scene.add(lamp, target);

  const layers = [];
  let on = false;

  const api = {
    lamp,
    get on() { return on; },
    /** 照到字跡並停留一下時呼叫：onMark(ink) */
    onMark: null,

    setOn(v) {
      on = !!v;
      lamp.intensity = on ? 46 : 0;
      if (!on) layers.forEach((l) => { l.dwell = 0; });
    },

    /**
     * 註冊一個只有紫光照得出來的圖層。
     * normal：圖層朝哪一面；onSeen：在光束裡停留約 0.8 秒後呼叫一次
     */
    register(mesh, { pos, normal, onSeen = null, max = 1 }) {
      mesh.material.transparent = true;
      mesh.material.opacity = 0;
      mesh.material.depthWrite = false;
      const layer = { mesh, pos, normal, onSeen, max, dwell: 0, lit: 0 };
      layers.push(layer);
      return layer;
    },

    update(dt) {
      const yaw = controls.yaw;
      const pitch = controls.pitch;
      const cp = Math.cos(pitch);
      const dir = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
      const eye = camera.position;
      if (on) {
        // 燈拿在右手：比眼睛低一點、偏右一點
        lamp.position.set(eye.x + Math.cos(yaw) * 0.16, eye.y - 0.14, eye.z - Math.sin(yaw) * 0.16);
        target.position.set(eye.x + dir[0] * 4, eye.y + dir[1] * 4, eye.z + dir[2] * 4);
      }
      for (const l of layers) {
        let want = 0;
        if (on) {
          const v = [l.pos[0] - eye.x, l.pos[1] - eye.y, l.pos[2] - eye.z];
          const d = Math.hypot(v[0], v[1], v[2]) || 1;
          const facing = -(v[0] * l.normal[0] + v[1] * l.normal[1] + v[2] * l.normal[2]) / d;
          if (facing > 0.12 && d < RANGE) {
            const c = (v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) / d;
            const cone = clamp((c - CONE[0]) / (CONE[1] - CONE[0]), 0, 1);
            want = cone * clamp((RANGE - d) / 2, 0, 1);
          }
        }
        l.lit = want;
        l.mesh.material.opacity = damp(l.mesh.material.opacity, want * l.max, want > 0 ? 6 : 9, dt);
        if (want > 0.55) {
          l.dwell += dt;
          if (l.dwell > 0.8 && l.onSeen) { l.dwell = -1e9; l.onSeen(); }
        } else if (l.dwell > 0) l.dwell = 0;
        else if (l.dwell < 0 && want < 0.1) l.dwell = 0;   // 移開之後可以再觸發一次
      }
    }
  };

  for (const ink of INKS) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ink.w, ink.w * 0.75),
      new THREE.MeshBasicMaterial({ map: inkTexture(ink.char, ink.line), transparent: true, opacity: 0 })
    );
    mesh.position.set(...ink.pos);
    mesh.rotation.y = ink.rotY;
    scene.add(mesh);
    api.register(mesh, {
      pos: ink.pos,
      normal: [Math.sin(ink.rotY), 0, Math.cos(ink.rotY)],
      onSeen: () => api.onMark?.(ink)
    });
  }

  return api;
}
