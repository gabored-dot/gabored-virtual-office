import * as THREE from 'three';
const mats = new Map();
export const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .85, ...o })); return mats.get(k); };
export function box(p, x, y, z, w, h, d, c, o) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? mat(c, o) : c); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
export function cyl(p, x, y, z, r, h, c, seg = 10) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(c)); m.position.set(x, y + h / 2, z); m.castShadow = true; p.add(m); return m; }
export function ball(p, x, y, z, r, c) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(c)); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
export const glow = c => mat(c, { emissive: c, emissiveIntensity: .9 });
export function group(p, x, z, rot = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; p.add(g); return g; }

export const monitor = (g, x, y, z, c = '#2ee6c5', s = 1) => { box(g, x, y, z, .12, .25 * s, .12, '#222'); box(g, x, y + .25 * s, z, .95 * s, .55 * s, .06, '#15181f'); return box(g, x, y + .25 * s + .04 * s, z + .035, .85 * s, .46 * s, .02, glow(c)); };
export const desk = (g, w = 3.4, c = '#d9c4a0') => { box(g, 0, .72, 0, w, .1, 1.3, c); box(g, -w / 2 + .1, 0, 0, .12, .72, 1.1, '#6b5a45'); box(g, w / 2 - .1, 0, 0, .12, .72, 1.1, '#6b5a45'); box(g, 0, .82, .3, .8, .03, .26, '#2a2f3a'); box(g, .65, .82, .32, .12, .03, .18, '#2a2f3a'); box(g, -w / 2 + .5, .82, .25, .22, .14, .22, '#e8e2d4'); };
export const chair = (g, x, z, sitterRot, c = '#2b303b') => { const k = group(g, x, z, sitterRot + Math.PI); box(k, 0, .42, 0, .8, .1, .8, c); box(k, 0, .52, .38, .8, .8, .1, c); cyl(k, 0, 0, 0, .06, .42, '#555'); };
export const plant = (g, x, z, s = 1) => { cyl(g, x, 0, z, .3 * s, .4 * s, '#b5653a'); ball(g, x, .8 * s, z, .45 * s, '#3f9e57'); };
export const sofa = (g, x, z, w = 4, c = '#4a5d86') => { box(g, x, 0, z, w, .45, 1.2, c); box(g, x, .45, z + .5, w, .7, .25, c); box(g, x - w / 2 + .15, .45, z, .3, .4, 1.2, c); box(g, x + w / 2 - .15, .45, z, .3, .4, 1.2, c); };
export const table = (g, x, z, w, d, c = '#8a6a44') => { box(g, x, .72, z, w, .1, d, c); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, x + a * (w / 2 - .12), 0, z + b * (d / 2 - .12), .1, .72, .1, '#5b4630')); };
export const tree = (g, x, z, s = 1) => { cyl(g, x, 0, z, .25 * s, 1.4 * s, '#7a5230'); ball(g, x, 2.2 * s, z, 1.2 * s, '#3f9e57'); ball(g, x + .5 * s, 2.7 * s, z - .3 * s, .9 * s, '#58b36a'); };
export function sign(g, text, x, y, z, w = 4, rot = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x2 = c.getContext('2d');
  x2.fillStyle = '#10141c'; x2.fillRect(0, 0, 512, 128); x2.fillStyle = '#2ee6c5'; x2.font = '600 64px sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(text, 256, 68);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  m.position.set(x, y, z); m.rotation.y = rot; g.add(m);
}
