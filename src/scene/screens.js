import * as THREE from 'three';
// Animated monitor content. DEMO: shows sample work only while the avatar is actually at the desk working.
const H = n => ((Math.imul(n | 0, 2654435761) >>> 8) / 16777216);
const PAL = ['#7aa2f7', '#9ece6a', '#e0af68', '#bb9af7', '#7dcfff', '#f7768e'];
export function makeScreen(mesh, kind) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  mesh.material = new THREE.MeshBasicMaterial({ map: tex });
  let active = false, label = '', last = -1, idleDrawn = false;
  const bar = (title, col) => { x.fillStyle = '#1b2233'; x.fillRect(0, 0, 320, 22); ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { x.fillStyle = k; x.beginPath(); x.arc(12 + i * 14, 11, 4, 0, 7); x.fill(); }); x.fillStyle = col; x.font = '11px monospace'; x.fillText(title.slice(0, 38), 62, 15); };
  const code = t => {
    x.fillStyle = '#0f1420'; x.fillRect(0, 0, 320, 180); bar('site/' + (label || 'feature') + '.js', '#9aa6c0');
    const row = 14, sc = (t * 7) % row, base = Math.floor(t * 7 / row);
    for (let i = 0; i < 12; i++) {
      const n = base + i, ind = Math.floor(H(n * 3) * 3) * 16, y = 34 + i * row - sc; x.fillStyle = '#3a4258'; x.font = '9px monospace'; x.fillText(String((n % 99) + 1), 6, y + 8);
      let px = 26 + ind; for (let k = 0; k < 2 + Math.floor(H(n) * 3); k++) { const w = 20 + H(n * 7 + k) * 55; x.fillStyle = PAL[Math.floor(H(n + k * 13) * PAL.length)]; x.fillRect(px, y, w, 7); px += w + 6; }
    }
    if (Math.floor(t * 2) % 2) { x.fillStyle = '#fff'; x.fillRect(120, 140, 5, 10); }
    x.fillStyle = '#1b2233'; x.fillRect(0, 168, 320, 12); x.fillStyle = '#2ee6c5'; x.fillText('● ' + (label || 'working'), 8, 177);
  };
  const social = t => {
    x.fillStyle = '#161a26'; x.fillRect(0, 0, 320, 180); bar('Content calendar', '#f2708a');
    for (let r = 0; r < 4; r++) for (let q = 0; q < 7; q++) { const on = H(r * 7 + q + 5) > .45, pulse = on && Math.floor(t / 2) % 7 === q; x.fillStyle = on ? (pulse ? '#ffd0dc' : ['#f2708a', '#8bd3dd', '#f5b942'][(r + q) % 3]) : '#232a3a'; x.fillRect(10 + q * 29, 32 + r * 26, 25, 22); }
    x.fillStyle = '#232a3a'; x.fillRect(220, 32, 90, 100);
    for (let i = 0; i < 6; i++) { const h = 20 + (Math.sin(t * 1.3 + i) * .5 + .5) * 60; x.fillStyle = '#2ee6c5'; x.fillRect(228 + i * 13, 126 - h, 9, h); }
    x.fillStyle = '#9aa6c0'; x.font = '10px monospace'; x.fillText('Engagement', 226, 144); x.fillText((label || '').slice(0, 44), 10, 150); x.fillStyle = '#2ee6c5'; x.fillText('● scheduling posts', 10, 172);
  };
  const dash = t => {
    x.fillStyle = '#0f1420'; x.fillRect(0, 0, 320, 180); bar('Company overview', '#f5b942');
    [['Projects', '3'], ['Open tasks', '7'], ['In review', '2']].forEach(([k, v], i) => { x.fillStyle = '#1b2233'; x.fillRect(10 + i * 102, 30, 96, 40); x.fillStyle = '#9aa6c0'; x.font = '9px monospace'; x.fillText(k, 18 + i * 102, 44); x.fillStyle = '#e8ecf4'; x.font = '18px sans-serif'; x.fillText(v, 18 + i * 102, 63); });
    for (let i = 0; i < 10; i++) { const h = 15 + (Math.sin(t * .8 + i * .7) * .5 + .5) * 55; x.fillStyle = i % 3 ? '#2ee6c5' : '#8b7cff'; x.fillRect(14 + i * 20, 140 - h, 14, h); }
    x.fillStyle = '#232a3a'; x.fillRect(220, 84, 90, 8); x.fillStyle = '#f5b942'; x.fillRect(220, 84, 54 + Math.sin(t) * 6, 8);
    x.fillStyle = '#9aa6c0'; x.font = '10px monospace'; x.fillText((label || '').slice(0, 40), 10, 160); x.fillStyle = '#2ee6c5'; x.fillText('● reviewing', 10, 175);
  };
  const idle = () => { x.fillStyle = '#0b0e15'; x.fillRect(0, 0, 320, 180); x.fillStyle = '#26304a'; x.font = '600 28px sans-serif'; x.textAlign = 'center'; x.fillText('GABORED', 160, 98); x.textAlign = 'left'; };
  const draw = { code, social, dash }[kind];
  return {
    set(a, l) { if (a !== active || l !== label) { active = a; label = l || ''; last = -1; idleDrawn = false; } },
    update(t) { if (!active) { if (!idleDrawn) { idle(); tex.needsUpdate = true; idleDrawn = true; } return; } const f = Math.floor(t * 6); if (f === last) return; last = f; draw(t); tex.needsUpdate = true; },
  };
}
