import * as THREE from 'three';
import { ROOMS } from '../config/rooms.js';
import { makeScreen } from './screens.js';
import { box, cyl, ball, glow, group, monitor, desk, chair, plant, sofa, table, tree, sign, mat } from './props.js';

const GLASS = { transparent: true, opacity: .22, roughness: .1 };
const WOOD = ['ceo', 'lounge', 'corridor'], TILE = ['conf', 'entry', 'mkt'], CARPET = ['eng', 'gaming'];
function floorMat(r) {
  const k = WOOD.includes(r.id) ? 'w' : TILE.includes(r.id) ? 't' : CARPET.includes(r.id) ? 'c' : null; if (!k) return mat(r.floor);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = r.floor; x.fillRect(0, 0, 256, 256);
  if (k === 'w') for (let i = 0; i < 8; i++) { const y = i * 32; x.fillStyle = `rgba(0,0,0,${.02 + (i % 3) * .03})`; x.fillRect(0, y, 256, 32); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.moveTo((i * 97) % 220 + 10, y); x.lineTo((i * 97) % 220 + 10, y + 32); x.stroke(); }
  else if (k === 't') { x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); } }
  else for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .07})`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set((r.x1 - r.x0) / 4, (r.z1 - r.z0) / 4);
  return new THREE.MeshStandardMaterial({ map: t, roughness: .9 });
}
export function buildOffice(scene) {
  const screens = {};
  const root = new THREE.Group(); scene.add(root);
  const floors = [];
  box(root, 24, -.6, 10, 60, .5, 34, '#12151c');
  // floors + walls
  for (const r of ROOMS) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, f = box(root, r.x0 + w / 2, -.1, r.z0 + d / 2, w, .1, d, floorMat(r));
    f.userData.roomId = r.id; floors.push(f);
    if (r.id === 'corridor' || r.id === 'outdoor') continue;
    const cx = (r.x0 + r.x1) / 2;
    const wallX = (z, solid, h, gap) => { // wall along x at z
      const c = solid ? '#f3f1ec' : '#bfe4ee', o = solid ? {} : GLASS;
      if (gap) { const a = cx - 1, b = cx + 1; box(root, (r.x0 + a) / 2, 0, z, a - r.x0, h, .15, c, o); box(root, (b + r.x1) / 2, 0, z, r.x1 - b, h, .15, c, o); }
      else box(root, cx, 0, z, w, h, .15, c, o);
    };
    wallX(r.z0, r.z0 === 0, 2.6, r.z0 === 11);
    wallX(r.z1, r.z1 === 20, r.z1 === 20 ? .5 : 2.6, r.z1 === 9);
    box(root, r.x0, 0, r.z0 + d / 2, .15, 2.6, d, r.x0 === 0 ? '#f3f1ec' : '#bfe4ee', r.x0 === 0 ? {} : GLASS);
    if (r.x1 === 32) box(root, 32, 0, r.z0 + d / 2, .15, .5, d, '#f3f1ec');
  }
  const wallScreen = (x, z, w, c, rot = 0) => { const g = group(root, x, z, rot); box(g, 0, 1, 0, w + .15, 1.2, .08, '#15181f'); box(g, 0, 1.05, .05, w, 1.05, .02, glow(c)); };

  // CEO office
  let g = group(root, 4, 2.2); desk(g, 3.6, '#7a5a3a'); screens['ceo.desk'] = makeScreen(monitor(g, -.7, .82, 0, '#2ee6c5', 1.35), 'dash'); monitor(g, .95, .82, 0, '#8b7cff'); chair(root, 4, 3.3, Math.PI, '#1f2a44');
  table(root, 4, 6.4, 2.6, 1.2, '#e6e0d4'); chair(root, 3.2, 7.5, Math.PI); chair(root, 4.8, 7.5, Math.PI); chair(root, 4, 5.3, 0);
  wallScreen(4, .2, 3, '#2ee6c5'); plant(root, 7.2, 1); plant(root, .9, 8);
  // Engineering
  g = group(root, 11.5, 2.2); desk(g, 3.8, '#aab0bd'); screens['eng.desk'] = makeScreen(monitor(g, 0, .82, 0, '#2ee6c5', 1.35), 'code'); monitor(g, -1.4, .82, 0, '#8b7cff'); monitor(g, 1.4, .82, 0, '#f5b942'); chair(root, 11.5, 3.3, Math.PI);
  wallScreen(10.3, .2, 2, '#8b7cff'); wallScreen(13.2, .2, 2.2, '#2ee6c5');
  table(root, 13.2, 6.8, 2.2, 1, '#cfd3da'); ['#ff6b6b', '#2ee6c5', '#f5b942'].forEach((c, i) => box(root, 12.5 + i * .7, .82, 6.8, .4, .06, .6, glow(c)));
  plant(root, 14.2, 8);
  // Marketing
  g = group(root, 18.5, 2.2); desk(g, 3.4, '#f4f4f4'); screens['mkt.desk'] = makeScreen(monitor(g, -.6, .82, 0, '#f2708a', 1.35), 'social'); monitor(g, .95, .82, 0, '#2ee6c5'); chair(root, 18.5, 3.3, Math.PI, '#f2708a');
  g = group(root, 20.5, .2); box(g, 0, .9, 0, 2.4, 1.4, .08, '#fff'); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) box(g, -1 + i * .33, 1.05 + j * .28, .06, .26, .2, .02, (i + j) % 3 ? '#f2708a' : '#8bd3dd');
  wallScreen(16.6, .2, 1.6, '#f5b942'); plant(root, 21, 8); cyl(root, 17.3, 0, 5, .05, 1.8, '#444'); ball(root, 17.3, 1.9, 5, .3, '#fff');
  // Studio
  box(root, 26, 0, 1, 4, 2.6, .1, '#f2e6d0'); [24, 28].forEach(x => { cyl(root, x, 0, 3.5, .05, 2, '#333'); box(root, x, 2, 3.5, .5, .5, .2, glow('#ffffff')); });
  cyl(root, 26, 0, 4.5, .04, 1.4, '#222'); box(root, 26, 1.4, 4.5, .35, .25, .3, '#222');
  g = group(root, 29.5, 2.2); desk(g, 2.6, '#d9c4a0'); monitor(g, 0, .82, 0, '#8b7cff'); chair(root, 29.5, 3.3, Math.PI, '#8b7cff');
  box(root, 31.9, 1, 6.5, .08, 1.4, 3, '#fff'); for (let i = 0; i < 8; i++) box(root, 31.82, 1.2 + (i % 3) * .35, 5.4 + (i % 4) * .6, .03, .28, .28, ['#f5b942', '#f2708a', '#2ee6c5', '#8b7cff'][i % 4]);
  plant(root, 23, 8);
  // Conference
  table(root, 4.5, 16, 6, 1.6, '#c9b08a'); [2.5, 4.5, 6.5].forEach(x => { chair(root, x, 14.6, 0); chair(root, x, 17.4, Math.PI); });
  chair(root, 1.4, 16, -Math.PI / 2); chair(root, 7.6, 16, Math.PI / 2);
  wallScreen(.3, 16, 3, '#2ee6c5', Math.PI / 2); box(root, 6, 1, 11.2, 2.6, 1.2, .06, '#fff'); plant(root, 8.2, 19);
  // Lounge
  box(root, 13.5, -.05, 16.5, 5.5, .06, 3.6, '#b5533c'); sofa(root, 13.5, 18.7, 4.2); table(root, 13.5, 16.3, 1.8, .9, '#6b5a45');
  g = group(root, 13.5, 11.3); box(g, 0, 0, 0, 3, .5, .5, '#3a3f4b'); box(g, 0, 1, 0, 3, 1.5, .08, '#15181f'); box(g, 0, 1.05, .05, 2.8, 1.35, .02, glow('#3a6ea5'));
  g = group(root, 16.8, 11.8); box(g, 0, 0, 0, 1.4, .9, .8, '#d9c4a0'); box(g, 0, .9, 0, .5, .6, .45, '#c0392b'); plant(root, 10, 19);
  // Gaming
  box(root, 21.5, -.05, 17, 5, .06, 3.6, '#6a3fb5');
  [20, 23].forEach(x => { g = group(root, x, 12.2); desk(g, 2.2, '#2a2f3a'); monitor(g, -.4, .82, 0, '#b061ff'); monitor(g, .5, .82, 0, '#ff4fa3'); chair(root, x, 13.4, Math.PI, '#b061ff'); });
  box(root, 24.4, 0, 16, .9, 1.8, .8, '#222'); box(root, 24.4, 1.1, 16.42, .7, .5, .02, glow('#ff4fa3'));
  ball(root, 20, .4, 17.8, .55, '#ff4fa3'); ball(root, 21.6, .4, 18, .55, '#2ee6c5'); box(root, 21.5, 0, 14.8, 1.6, .5, .4, '#333'); box(root, 21.5, 1.2, 11.1, .06, .06, 6, glow('#b061ff'));
  // Reception
  box(root, 28.5, 0, 17, 3.6, 1.1, 1, '#f3f1ec'); box(root, 28.5, 1.1, 17, 3.7, .08, 1.1, '#2ee6c5'); sign(root, 'GABORED', 28.5, 1.9, 11.15, 4.2); plant(root, 31, 12.5, 1.2); plant(root, 25.8, 19.2);
  // Corridor art + plants
  [4, 12, 20, 28].forEach(x => plant(root, x, 10, .8));
  // Outdoor
  box(root, 34.5, 0, 10, 5, .15, 4, '#a9794b'); table(root, 35.2, 10.5, 1.2, 1.2, '#f3f1ec'); cyl(root, 35.2, 0, 10.5, .05, 2.2, '#999'); box(root, 35.2, 2.2, 10.5, 2.4, .08, 2.4, '#fff');
  const court = (cx, cz, c) => { box(root, cx, 0, cz, 12, .06, 7.6, '#25403c'); box(root, cx, .06, cz, 11, .02, 6.6, c); const L = (x, z, w, d) => box(root, x, .08, z, w, .01, d, '#fff'); L(cx, cz - 3.2, 10, .08); L(cx, cz + 3.2, 10, .08); L(cx - 5, cz, .08, 6.4); L(cx + 5, cz, .08, 6.4); L(cx, cz, .08, 6.4); };
  court(42, 4, '#c26b3a'); court(42, 16, '#3f8fb5');
  g = group(root, 47, 4); cyl(g, 0, 0, 0, .1, 3.2, '#444'); box(g, -.4, 3, 0, .08, 1, 1.5, '#fff'); cyl(g, -.7, 2.6, 0, .25, .06, '#e8590c', 12);
  box(root, 42, 0, 16, .05, 1.4, 6.6, '#f0f0f0'); box(root, 42, 1.4, 16, .06, .06, 6.6, '#fff');
  [34, 38, 42].forEach(x => { box(root, x, 0, 20.8 - 1.4, 2.4, .5, 1, '#6b4a2e'); ball(root, x, .7, 19.4, .45, '#e85d75'); });
  tree(root, 33.5, 19, 1.1); tree(root, 47, 10, 1.2); tree(root, 47, 19, 1); tree(root, 33.5, 1.5, 1);
  box(root, 38, 0, 8.3, 2.2, .45, .6, '#a9794b'); box(root, 45, 0, 11.2, 2.2, .45, .6, '#a9794b');
  for (let i = 0; i <= 40; i++) { const t = 32 + i * 0.4; if (t <= 48) { box(root, t, 0, 20, .08, .9, .08, '#f3f1ec'); } }
  for (let i = 0; i <= 25; i++) box(root, 48, 0, i * .8, .08, .9, .08, '#f3f1ec');
  box(root, 40, .75, 20, 16, .08, .06, '#f3f1ec'); box(root, 48, .75, 10, .06, .08, 20, '#f3f1ec');
  return { floors, screens };
}
