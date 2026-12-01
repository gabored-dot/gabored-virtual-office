import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { mat } from './props.js';
import { route } from '../config/rooms.js';

const add = (p, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const lerpAngle = (a, b, k) => { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * k; };

export class Avatar {
  constructor(emp) {
    const L = emp.look; this.emp = emp; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    add(this.body, B(.5, .65, .28), L.shirt, 0, 1.13, 0);
    const head = add(this.body, new THREE.IcosahedronGeometry(.21, 1), L.skin, 0, 1.68, 0);
    add(this.body, B(.46, .16, .42), L.hair, 0, 1.84, -.02);
    if (L.longHair) add(this.body, B(.46, .5, .12), L.hair, 0, 1.55, -.2);
    if (L.glasses) { add(head, B(.12, .08, .02), '#111', -.09, .02, .2); add(head, B(.12, .08, .02), '#111', .09, .02, .2); }
    if (L.headphones) { add(this.body, B(.52, .06, .06), '#222', 0, 1.88, 0); add(this.body, B(.07, .2, .2), L.accent, -.26, 1.68, 0); add(this.body, B(.07, .2, .2), L.accent, .26, 1.68, 0); }
    if (L.skirt) add(this.body, B(.56, .28, .34), L.skirt, 0, .86, 0);
    if (L.badge) add(this.body, B(.1, .1, .02), '#f5c542', .15, 1.3, .15);
    const limb = (x, y, w, h, c) => { const p = new THREE.Group(); p.position.set(x, y, 0); add(p, B(w, h, w), c, 0, -h / 2, 0); this.body.add(p); return p; };
    this.legL = limb(-.12, .8, .2, .8, L.pants); this.legR = limb(.12, .8, .2, .8, L.pants);
    this.armL = limb(-.35, 1.43, .14, .6, L.shirt); this.armR = limb(.35, 1.43, .14, .6, L.shirt);
    this.root.scale.setScalar(1.2); this.root.userData.avatarId = emp.id;
    const el = document.createElement('div'); el.className = 'lbl';
    el.innerHTML = `<i></i><b>${emp.name.toUpperCase()}</b><em></em>`; this.el = el;
    const lab = new CSS2DObject(el); lab.position.set(0, 2.3, 0); this.root.add(lab);
    this.pose = 'stand'; this.path = []; this.rot = 0; this.goalRot = 0; this.intent = null; this.root.visible = false;
  }
  setIntent(i) {
    this.intent = i; this.el.className = 'lbl ' + i.state; this.el.querySelector('em').textContent = i.visible ? ' · ' + i.label : ' · offline';
    this.el.style.display = i.visible ? '' : 'none';
    if (!i.visible) { this.root.visible = false; return; }
    const a = i.anchor; this.goal = a; this.goalPose = i.pose;
    if (!this.root.visible) { this.root.visible = true; this.root.position.set(a.x, 0, a.z); this.rot = this.goalRot = a.rot; this.pose = i.pose; this.path = []; return; }
    this.path = route({ x: this.root.position.x, z: this.root.position.z }, a); this.pose = 'walk';
  }
  update(dt, t) {
    if (!this.root.visible) return;
    const p = this.root.position;
    if (this.path.length) {
      const n = this.path[0], dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), s = 3.2 * dt;
      this.goalRot = Math.atan2(dx, dz);
      if (d <= s) { p.x = n.x; p.z = n.z; this.path.shift(); if (!this.path.length) { this.pose = this.goalPose; this.goalRot = this.goal.rot; } }
      else { p.x += dx / d * s; p.z += dz / d * s; }
    }
    this.rot = lerpAngle(this.rot, this.goalRot, Math.min(dt * 8, 1)); this.root.rotation.y = this.rot;
    // pose rig
    const P = this.pose, sw = Math.sin(t * 8) * .7, sit = P === 'type' || P === 'rest' || P === 'talk' && false;
    let by = 0, ll = 0, lr = 0, al = 0, ar = 0;
    if (P === 'walk') { ll = sw; lr = -sw; al = -sw * .8; ar = sw * .8; }
    else if (P === 'type') { by = -.36; ll = lr = -Math.PI / 2; al = ar = -1.1 + Math.sin(t * 14) * .08; }
    else if (P === 'rest') { by = -.36; ll = lr = -Math.PI / 2; al = ar = -.3; }
    else if (P === 'talk') { ar = -1.2 + Math.sin(t * 5) * .4; al = Math.sin(t * 1.5) * .1; }
    else if (P === 'play') { by = Math.abs(Math.sin(t * 5)) * .18; al = Math.sin(t * 6) * 1.2; ar = -Math.sin(t * 6) * 1.2; }
    else { al = Math.sin(t * 1.5) * .04; ar = -al; }
    this.body.position.y = by; this.legL.rotation.x = ll; this.legR.rotation.x = lr; this.armL.rotation.x = al; this.armR.rotation.x = ar;
  }
}
