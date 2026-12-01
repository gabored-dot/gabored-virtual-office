import { Avatar } from './avatar.js';
// Keeps one avatar per employee in sync with a list; skips redundant re-routing.
export function createCrowd(world) {
  const m = new Map(), keys = new Map();
  return {
    map: m,
    sync(emps) {
      const ids = new Set(emps.map(e => e.id));
      for (const e of emps) { if (!m.has(e.id)) { const a = new Avatar(e); m.set(e.id, a); world.scene.add(a.root); } m.get(e.id).emp = e; }
      for (const [id, a] of m) if (!ids.has(id)) { world.scene.remove(a.root); a.el.remove(); m.delete(id); keys.delete(id); }
    },
    apply(id, i) {
      const k = JSON.stringify([i.visible, i.label, i.pose, i.anchor && [i.anchor.x, i.anchor.z]]);
      if (keys.get(id) === k) return; keys.set(id, k); m.get(id)?.setIntent(i);
    },
  };
}
