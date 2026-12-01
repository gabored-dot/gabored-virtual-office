import { ANCHORS } from '../config/rooms.js';
// Pure function: records -> what the avatar shows. Used identically for demo and live data.
// RULE: an avatar only sits and types when an explicit work activity exists. Online alone never means "working".
const MAP = {
  working: (e, a) => ({ anchor: e.workstation, pose: 'type', label: a.label || 'Working', state: 'busy' }),
  reviewing: (e, a) => ({ anchor: 'ceo.desk', pose: 'type', label: a.label || 'Reviewing project progress', state: 'busy' }),
  meeting: () => ({ anchor: 'conf.seat', pose: 'talk', label: 'In a meeting', state: 'busy' }),
  break: () => ({ anchor: 'lounge.sofa', pose: 'rest', label: 'On a break', state: 'online' }),
  coffee: () => ({ anchor: 'lounge.coffee', pose: 'stand', label: 'Getting coffee', state: 'online' }),
  gaming: () => ({ anchor: 'game.pc1', pose: 'play', label: 'Playing games', state: 'online' }),
  sports: () => ({ anchor: 'court.basketball', pose: 'play', label: 'Shooting hoops', state: 'online' }),
  walking: () => ({ anchor: 'garden.walk', pose: 'stand', label: 'Taking a walk', state: 'online' }),
};
export function resolveIntent(emp, activity) {
  if (!emp.online) return { visible: false, label: 'Offline', state: 'offline' };
  const m = activity && MAP[activity.type];
  const r = m ? m(emp, activity) : { anchor: emp.idleAnchor, pose: 'stand', label: 'Available', state: 'online' };
  return { visible: true, ...r, anchor: ANCHORS[(m && activity.anchor) || r.anchor] };
}
