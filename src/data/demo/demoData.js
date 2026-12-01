// DEMO DATA ONLY. Never import this from live code paths. Everything here is invented sample content.
import { LOOKS } from '../../config/looks.js';
export const DEMO_EMPLOYEES = [
  { id: 'gab', name: 'Gab', position: 'Chief Executive Officer', dept: 'Management', color: LOOKS.gab.color, online: true, workstation: 'ceo.desk', idleAnchor: 'ceo.idle', look: LOOKS.gab },
  { id: 'tintin', name: 'Tintin', position: 'Social Media Manager', dept: 'Marketing', color: LOOKS.tintin.color, online: true, workstation: 'mkt.desk', idleAnchor: 'mkt.idle', look: LOOKS.tintin },
  { id: 'snikie', name: 'Snikie', position: 'Software Engineer', dept: 'Software Engineering', color: LOOKS.snikie.color, online: true, workstation: 'eng.desk', idleAnchor: 'eng.idle', look: LOOKS.snikie },
];
export const DEMO_TASKS = {
  gab: { title: 'Review project progress', priority: 'High', project: 'Gabored Website', progress: 60 },
  tintin: { title: 'Social media campaign', priority: 'Medium', project: 'Q4 Campaign', progress: 35 },
  snikie: { title: 'Developing website feature', priority: 'High', project: 'Gabored Website', progress: 50 },
};
// Each person works at their desk for 2 minutes, then goes around the office, then returns. [type, label, seconds, anchor?]
const SCHEDULE = {
  gab: [['reviewing', 'Reviewing project progress', 120], ['coffee', null, 20], ['meeting', 'Weekly sync', 45], ['walking', 'Checking the studio', 25, 'studio.idle'], ['reviewing', 'Reviewing task submissions', 120], ['walking', 'Walking the garden', 30, 'garden.walk'], ['break', 'Taking a break', 30]],
  tintin: [['working', 'Working on social media campaign', 120], ['break', 'On a break', 30], ['walking', 'Visiting the studio', 25, 'studio.idle'], ['coffee', null, 20], ['working', 'Planning content calendar', 120], ['sports', 'Shooting hoops', 35], ['walking', 'Garden walk', 25, 'garden.walk']],
  snikie: [['working', 'Developing website feature', 120], ['coffee', null, 20], ['gaming', 'Playing games', 35], ['walking', 'Stretching legs', 25, 'deck.seat'], ['working', 'Fixing a bug', 120], ['break', 'On a break', 30], ['sports', 'Shooting hoops', 30]],
};
const OFFSET = { gab: 0, tintin: 35, snikie: 70 }; // staggered so they do not all leave at once
export function startDemo(apply) {
  const speed = Number(new URLSearchParams(location.search).get('speed')) || 1; // ?speed=10 to preview faster
  const timers = [];
  for (const who of Object.keys(SCHEDULE)) {
    let i = 0;
    const run = first => { const steps = SCHEDULE[who], [type, label, sec, anchor] = steps[i++ % steps.length]; apply(who, { type, label, anchor }); timers.push(setTimeout(() => run(false), (first ? sec - OFFSET[who] : sec) * 1000 / speed)); };
    run(true);
  }
  return () => timers.forEach(clearTimeout);
}
