// World units. Building x:0..32, z:0..20 (north = z0). Garden x:32..48. Corridor z:9..11.
export const ROOMS = [
  { id: 'ceo', name: 'CEO Office', x0: 0, x1: 8, z0: 0, z1: 9, floor: '#c9a46b', desc: 'Executive desk, meeting table and the company overview screen.' },
  { id: 'eng', name: 'Software Engineering', x0: 8, x1: 15, z0: 0, z1: 9, floor: '#3a404d', desc: "Snikie's department: dev workstation, project board and test bench." },
  { id: 'mkt', name: 'Marketing', x0: 15, x1: 22, z0: 0, z1: 9, floor: '#cfd3da', desc: "Tintin's department: content calendar and social performance display." },
  { id: 'studio', name: 'Creative Studio', x0: 22, x1: 32, z0: 0, z1: 9, floor: '#8fc7c0', desc: 'Photo backdrop, lighting, design desk and brainstorming wall.' },
  { id: 'conf', name: 'Conference Room', x0: 0, x1: 9, z0: 11, z1: 20, floor: '#f1f1ee', desc: 'Long meeting table, presentation screen and whiteboard.' },
  { id: 'lounge', name: 'Lounge', x0: 9, x1: 18, z0: 11, z1: 20, floor: '#d8b27a', desc: 'Sofas, coffee machine and TV for breaks.' },
  { id: 'gaming', name: 'Gaming Room', x0: 18, x1: 25, z0: 11, z1: 20, floor: '#2b2540', desc: 'Gaming PCs, console and arcade cabinet.' },
  { id: 'entry', name: 'Reception', x0: 25, x1: 32, z0: 11, z1: 20, floor: '#ecebe6', desc: 'Entrance and reception desk.' },
  { id: 'corridor', name: 'Corridor', x0: 0, x1: 32, z0: 9, z1: 11, floor: '#d8b27a', desc: 'Main walkway connecting every department.' },
  { id: 'outdoor', name: 'Sports & Garden', x0: 32, x1: 48, z0: 0, z1: 20, floor: '#4c9a4f', desc: 'Basketball half-court, badminton court, garden and deck.' },
];
const P = Math.PI;
// Named standing/sitting spots. rot = facing (0 faces +z/south, PI faces -z/north).
export const ANCHORS = {
  'ceo.desk': { x: 4, z: 3.3, rot: P }, 'ceo.idle': { x: 2.5, z: 5.5, rot: 0 }, 'ceo.meet': { x: 4, z: 7.9, rot: P },
  'eng.desk': { x: 11.5, z: 3.3, rot: P }, 'eng.idle': { x: 13, z: 6, rot: 0 },
  'mkt.desk': { x: 18.5, z: 3.3, rot: P }, 'mkt.idle': { x: 20, z: 6, rot: 0 },
  'studio.idle': { x: 26, z: 6, rot: 0 }, 'studio.desk': { x: 29.5, z: 3.3, rot: P },
  'conf.seat': { x: 4.5, z: 14.6, rot: 0 }, 'conf.idle': { x: 7.5, z: 18.5, rot: 0 },
  'lounge.sofa': { x: 12.5, z: 17.5, rot: P }, 'lounge.coffee': { x: 16.8, z: 13.2, rot: P },
  'game.pc1': { x: 20, z: 13.4, rot: P }, 'game.pc2': { x: 23, z: 13.4, rot: P },
  'court.basketball': { x: 42, z: 4, rot: -P / 2 }, 'court.badminton': { x: 42, z: 16, rot: P },
  'garden.walk': { x: 38, z: 10, rot: P / 2 }, 'deck.seat': { x: 34, z: 10, rot: 0 },
};
export const roomAt = (x, z) => ROOMS.find(r => r.id !== 'corridor' && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
const exit = p => {
  const r = roomAt(p.x, p.z);
  if (!r) return [];
  if (r.id === 'outdoor') return [{ x: 34, z: 10 }, { x: 31, z: 10 }];
  const dx = (r.x0 + r.x1) / 2;
  return [{ x: dx, z: r.z0 < 9 ? 8.2 : 11.8 }, { x: dx, z: 10 }];
};
// Route through doors and the corridor (Phase 2 replaces this with a nav grid + A*).
export function route(from, to) {
  const a = roomAt(from.x, from.z), b = roomAt(to.x, to.z);
  if (a && a === b) return [{ x: to.x, z: to.z }];
  return [...exit(from), ...exit(to).reverse(), { x: to.x, z: to.z }];
}
