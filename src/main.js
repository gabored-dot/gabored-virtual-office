import './styles.css';
import * as THREE from 'three';
import { createStore } from './core/store.js';
import { ROOMS, ANCHORS } from './config/rooms.js';
import { lookFor, colorFor } from './config/looks.js';
import { createWorld } from './scene/world.js';
import { buildOffice } from './scene/office.js';
import { createCrowd } from './scene/crowd.js';
import { resolveIntent } from './engine/activityEngine.js';
import { $, esc, toast, fmtT, ACT, STATUS, PRIORITY } from './ui/dom.js';
import { DEMO_EMPLOYEES, DEMO_TASKS, startDemo } from './data/demo/demoData.js';

const store = createStore({ mode: 'demo', auth: 'out', selected: null, activity: {}, me: null, profiles: [], departments: [], tasks: [], projects: [], members: [], open: [], recent: [], notifications: [], announcements: [], metrics: [], reviews: [], settings: [], online: new Set(), conn: 'ok', msgTick: 0, commentTick: 0 });
let live = null;

const world = createWorld($('#c'), $('#labels'), $('#stage'));
world.setQuality(localStorage.getItem('gq') || 'high');
const { floors, screens } = buildOffice(world.scene);
const crowd = createCrowd(world);
world.onFrame((dt, t) => {
  crowd.map.forEach(a => {
    a.update(dt, t);
    const s = screens[a.emp.workstation]; if (s) s.set(a.root.visible && a.pose === 'type' && a.goal === ANCHORS[a.emp.workstation], a.intent && a.intent.label);
  });
  Object.values(screens).forEach(s => s.update(t));
});

// ---- employees and intents (same engine for demo and live)
const DEFAULT_WS = { ceo: 'ceo.desk', eng: 'eng.desk', mkt: 'mkt.desk' };
function toEmp(p, S) {
  const room = p.departments?.room_key;
  return { id: p.id, name: p.display_name, position: p.position_title || '', dept: p.departments?.name || '', color: colorFor(p), online: S.online.has(p.id) || p.id === S.me.id,
    workstation: ANCHORS[p.workstation_anchor] ? p.workstation_anchor : (DEFAULT_WS[room] || 'studio.desk'), idleAnchor: ANCHORS[room + '.idle'] ? room + '.idle' : 'conf.idle', look: lookFor(p), showActivity: p.show_activity };
}
function intentLive(e, S) {
  const act = S.open.find(a => a.profile_id === e.id); let a = null;
  if (act && (e.showActivity || e.id === S.me.id)) { const t = act.task_id && S.tasks.find(x => x.id === act.task_id); a = { type: act.activity_type, label: act.label || (t && t.title) || null }; }
  return resolveIntent(e, a);
}
let emps = [], intents = new Map();
const initial = n => (n || '?')[0].toUpperCase();

function renderTeam() {
  const S = store.get();
  $('#team').innerHTML = emps.map(e => { const i = intents.get(e.id) || { state: 'offline', label: 'Offline' };
    return `<button class="card ${S.selected === e.id ? 'sel' : ''}" data-emp="${esc(e.id)}"><span class="av" style="background:${esc(e.color)}">${esc(initial(e.name))}</span><span><b>${esc(e.name)}</b><small>${esc(e.position)}</small><small><span class="dot ${i.state}"></span>${esc(i.label)}</small></span></button>`; }).join('') || '<p class="muted">No team members yet.</p>';
}
$('#rooms').innerHTML = ROOMS.filter(r => r.id !== 'corridor').map(r => `<button class="card" data-room="${r.id}" title="${esc(r.desc)}"><span><b>${esc(r.name)}</b></span></button>`).join('');

function info(e, S) {
  if (S.mode !== 'live') return { demo: true, task: DEMO_TASKS[e.id], completed: null, recent: [] };
  const hidden = !e.showActivity && e.id !== S.me.id, act = S.open.find(a => a.profile_id === e.id), mine = S.tasks.filter(t => t.assignee_id === e.id);
  const task = (act && S.tasks.find(t => t.id === act.task_id)) || mine.find(t => t.status === 'in_progress') || mine.find(t => t.status === 'pending');
  const proj = task && S.projects.find(p => p.id === task.project_id);
  return { task: task && { title: task.title, priority: PRIORITY[task.priority], project: proj ? proj.name : '—', progress: task.progress, status: STATUS[task.status] }, completed: mine.filter(t => t.status === 'completed').length, recent: hidden ? [] : S.recent.filter(a => a.profile_id === e.id).slice(0, 5) };
}
function renderProfile() {
  const S = store.get(), box = $('#profile'); const e = S.selected && emps.find(x => x.id === S.selected);
  if (!e) { box.hidden = true; return; }
  const i = intents.get(e.id), d = info(e, S), t = d.task; box.hidden = false;
  box.innerHTML = `${d.demo ? '<span class="tag">DEMO DATA</span>' : ''}<h3>${esc(e.name)}</h3><small>${esc(e.position)}${e.dept ? ' · ' + esc(e.dept) : ''}</small>
  <dl><dt>Availability</dt><dd><span class="dot ${i.state}"></span>${i.state === 'offline' ? 'Offline' : 'Online'}</dd><dt>Activity</dt><dd>${esc(i.label)}</dd>
  <dt>Task</dt><dd>${t ? esc(t.title) : 'No task visible'}</dd>${t ? `<dt>Priority</dt><dd>${esc(t.priority)}</dd><dt>Project</dt><dd>${esc(t.project)}</dd>` : ''}${d.completed != null ? `<dt>Completed</dt><dd>${d.completed} tasks</dd>` : ''}</dl>
  ${t ? `<div class="bar" role="progressbar" aria-valuenow="${t.progress}"><span style="width:${t.progress}%"></span></div>` : ''}
  ${d.recent.length ? `<h2 style="margin-top:14px">Recent activity</h2><ul style="margin:0;padding-left:16px">${d.recent.map(a => `<li>${esc(ACT[a.activity_type] || a.activity_type)}${a.label ? ': ' + esc(a.label) : ''} <small class="muted">${fmtT(a.started_at)}</small></li>`).join('')}</ul>` : ''}
  <p style="margin:12px 0 0;display:flex;gap:8px"><button class="btn" id="follow">Follow</button><button class="btn" id="close">Close</button></p>`;
}
let myHtml = '', stTask = '';
function renderMy() {
  const S = store.get(), box = $('#mystatusBox');
  if (S.mode !== 'live' || S.auth !== 'in') { box.hidden = true; return; }
  box.hidden = false; const me = S.me, act = S.open.find(a => a.profile_id === me.id);
  const my = S.tasks.filter(t => t.assignee_id === me.id && ['pending', 'in_progress', 'on_hold'].includes(t.status));
  const btn = (k, l, c = '') => `<button class="btn ${c}" data-st="${k}">${l}</button>`;
  const h = `<small>${act ? 'Now: ' + esc(act.label || act.activity_type) : 'No activity recorded. You appear as Available.'}</small>
  <select id="stTask" aria-label="Task to work on"><option value="">General work</option>${my.map(t => `<option value="${t.id}" ${t.id === stTask ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select>
  <div class="row">${btn('working', 'Start working', 'pri')}${me.role === 'ceo' ? btn('reviewing', 'Review') : ''}${btn('stop', 'Stop')}${btn('break', 'Break')}${btn('coffee', 'Coffee')}${btn('gaming', 'Game')}${btn('sports', 'Court')}${btn('walking', 'Walk')}${btn('meeting', 'Meeting')}</div>`;
  if (h !== myHtml) { myHtml = h; $('#mystatus').innerHTML = h; }
}
function renderRight() {
  const S = store.get(), live_ = S.mode === 'live' && S.auth === 'in'; $('#rside').hidden = !live_; if (!live_) return;
  const vis = a => { const p = S.profiles.find(x => x.id === a.profile_id); return p && (p.show_activity || p.id === S.me.id); };
  $('#feed').innerHTML = S.recent.filter(vis).slice(0, 25).map(a => `<li><time>${fmtT(a.started_at)}</time>${esc(S.profiles.find(p => p.id === a.profile_id)?.display_name)} ${esc(ACT[a.activity_type])}${a.label ? ': ' + esc(a.label) : ''}</li>`).join('') || '<li class="muted">No recorded activity yet.</li>';
  $('#rnotif').innerHTML = S.notifications.slice(0, 5).map(n => `<li>${esc(n.title)}<time>${fmtT(n.created_at)}</time></li>`).join('') || '<li class="muted">None</li>';
  $('#rann').innerHTML = S.announcements.slice(0, 3).map(a => `<li><b>${esc(a.title)}</b></li>`).join('') || '<li class="muted">None</li>';
}
function renderTop() {
  const S = store.get(), pill = $('#mode');
  if (S.mode === 'live') {
    const name = S.settings.find(s => s.key === 'office')?.value?.name;
    pill.className = 'pill ' + (S.conn === 'ok' ? 'live' : 'warn');
    pill.lastChild.textContent = S.auth !== 'in' ? 'Signed out' : S.conn === 'ok' ? `LIVE: real team records${name ? ' · ' + name : ''}` : 'Reconnecting… data may be out of date';
  }
  const n = S.notifications.filter(x => !x.read_at).length; $('#bellN').hidden = !n; $('#bellN').textContent = n;
  $('#who').hidden = !(S.mode === 'live' && S.auth === 'in'); $('#who').textContent = S.me ? S.me.display_name : '';
}
function sync() {
  const S = store.get();
  if (S.mode === 'live') emps = S.auth === 'in' ? S.profiles.filter(p => !p.is_ai && p.is_active).map(p => toEmp(p, S)) : [];
  else emps = DEMO_EMPLOYEES;
  crowd.sync(emps);
  for (const e of emps) { const i = S.mode === 'live' ? intentLive(e, S) : resolveIntent(e, S.activity[e.id]); intents.set(e.id, i); crowd.apply(e.id, i); }
  renderTeam(); renderProfile(); renderTop(); renderMy(); renderRight();
}
store.subscribe(sync);

// ---- interaction
function select(id) {
  store.set({ selected: id }); const a = crowd.map.get(id);
  if (id && a && a.root.visible) world.follow(a.root); else if (!id) world.reset();
}
document.addEventListener('click', e => {
  const emp = e.target.closest('[data-emp]'), room = e.target.closest('[data-room]'), st = e.target.closest('[data-st]');
  if (emp) select(emp.dataset.emp);
  else if (room) { store.set({ selected: null }); location.hash = '#/office'; world.focusRoom(ROOMS.find(r => r.id === room.dataset.room)); }
  else if (st && live) { const t = st.dataset.st; live.setStatus(t, (t === 'working' || t === 'reviewing') ? stTask || null : null).catch(err => toast(err.message, 'err')); }
  else if (e.target.id === 'close') { store.set({ selected: null }); world.stopFollow(); }
  else if (e.target.id === 'follow') { const a = crowd.map.get(store.get().selected); if (a && a.root.visible) world.follow(a.root); }
});
document.addEventListener('change', e => { if (e.target.id === 'stTask') stTask = e.target.value; });
$('#reset').onclick = () => { store.set({ selected: null }); world.reset(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('.overlay')) { store.set({ selected: null }); world.reset(); } });
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let down = null;
world.canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
world.canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const r = world.canvas.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, world.camera);
  const hit = ray.intersectObjects([...crowd.map.values()].filter(a => a.root.visible).map(a => a.root), true)[0];
  if (hit) { let o = hit.object; while (o && !o.userData.avatarId) o = o.parent; if (o) return select(o.userData.avatarId); }
  const fl = ray.intersectObjects(floors)[0]; if (fl) { store.set({ selected: null }); world.focusRoom(ROOMS.find(x => x.id === fl.object.userData.roomId)); }
});

// ---- router
function route() {
  const name = (location.hash.replace(/^#\//, '') || 'office').split('?')[0], office = name === 'office';
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#/' + name));
  $('#stage').hidden = !office; $('#page').hidden = office; world.setActive(office);
  if (office) { live && live.leave(); return; }
  if (live) live.showPage(name, $('#page'));
  else $('#page').innerHTML = '<div class="empty"><h2>Demo mode</h2><p>Tasks, projects, chat, performance and settings need a Supabase connection. See the README to turn on live mode.</p></div>';
}
addEventListener('hashchange', route);

// ---- start: live when Supabase is configured (and not ?demo), otherwise clearly-labelled demo
(async () => {
  const demo = new URLSearchParams(location.search).has('demo');
  if (import.meta.env.VITE_SUPABASE_URL && !demo) {
    const m = await import('./live.js'); live = m.createLive(store, { quality: q => world.setQuality(q) });
    store.set({ mode: 'live' }); await live.boot();
  } else {
    const LABEL = { working: 'started working', reviewing: 'is reviewing', meeting: 'joined a meeting', break: 'took a break', coffee: 'went for coffee', gaming: 'is playing games', sports: 'is on the court', walking: 'went for a walk' };
    startDemo((id, act) => {
      store.set({ activity: { ...store.get().activity, [id]: act } });
      const li = document.createElement('li'); li.innerHTML = `<time>${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · demo</time>${esc(DEMO_EMPLOYEES.find(x => x.id === id).name)} ${LABEL[act.type]}${act.label ? ': ' + esc(act.label) : ''}`;
      $('#feed').prepend(li); while ($('#feed').children.length > 30) $('#feed').lastChild.remove();
    });
  }
  sync(); route();
})();
