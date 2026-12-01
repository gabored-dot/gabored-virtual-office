// Live mode: Supabase auth, data loading, realtime (with reconnect), presence, page rendering.
import { sb } from './data/supabase.js';
import { api } from './data/api.js';
import { $, esc, toast } from './ui/dom.js';
import dashboard from './ui/pages/dashboard.js';
import tasks from './ui/pages/tasks.js';
import projects from './ui/pages/projects.js';
import team from './ui/pages/team.js';
import performance from './ui/pages/performance.js';
import messages from './ui/pages/messages.js';
import notifications from './ui/pages/notifications.js';
import settings from './ui/pages/settings.js';

const PAGES = { dashboard, tasks, projects, team, performance, messages, notifications, settings };
const LOADERS = {
  profiles: () => api.load.profiles(), departments: () => api.load.departments(), tasks: () => api.load.tasks(), projects: () => api.load.projects(),
  members: () => api.load.members(), open: () => api.load.open(), recent: () => api.load.recent(), announcements: () => api.load.announcements(),
  metrics: () => api.load.metrics(), settings: () => api.load.settings(), notifications: S => api.load.notifications(S.me.id), reviews: S => S.me.role === 'ceo' ? api.load.reviews() : [],
};
const TABLE_KEYS = { tasks: ['tasks', 'metrics'], office_activities: ['open', 'recent'], notifications: ['notifications'], announcements: ['announcements'], projects: ['projects'], project_members: ['members'], profiles: ['profiles'] };

export function createLive(store, { quality }) {
  const S = () => store.get();
  async function loadKeys(keys) {
    const res = await Promise.all(keys.map(k => LOADERS[k](S())));
    store.set(Object.fromEntries(keys.map((k, i) => [k, res[i]])));
  }
  async function setStatus(type, taskId = null) {
    const me = S().me;
    if (type === 'stop') await api.stopActivity(me.id);
    else {
      let label = null;
      if (taskId) { const t = S().tasks.find(x => x.id === taskId); label = t?.title ?? null; if (t && t.status === 'pending' && t.assignee_id === me.id) await api.updateTask(taskId, { status: 'in_progress' }); }
      await api.setActivity(me.id, type, { label, taskId });
    }
    await loadKeys(['open', 'recent', 'tasks']);
  }
  const ctx = {
    store, api, S, quality, setStatus, reload: loadKeys, go: h => { location.hash = h; },
    isCeo: () => S().me?.role === 'ceo', prof: id => S().profiles.find(p => p.id === id), humans: () => S().profiles.filter(p => !p.is_ai && p.is_active),
    signOut: async () => { try { if (S().me) await api.stopActivity(S().me.id); } catch { /* ignore */ } await api.signOut(); },
  };

  // ---- realtime with reconnect
  let ch = null, retry = null, delay = 1000, wasDown = false; const pending = new Map();
  const refresh = keys => keys.forEach(k => { clearTimeout(pending.get(k)); pending.set(k, setTimeout(() => loadKeys([k]).catch(console.error), 250)); });
  function connect() {
    ch = sb.channel('db-changes-' + Date.now());
    for (const t of [...Object.keys(TABLE_KEYS), 'task_comments', 'messages']) ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, p => {
      if (t === 'messages') { store.set({ msgTick: Date.now() }); if (p.eventType === 'INSERT' && p.new.sender_id !== S().me.id) toast('New message'); }
      else if (t === 'task_comments') store.set({ commentTick: Date.now() });
      else { refresh(TABLE_KEYS[t]); if (t === 'notifications' && p.eventType === 'INSERT') toast(p.new.title); }
    });
    ch.subscribe(st => {
      if (st === 'SUBSCRIBED') { delay = 1000; store.set({ conn: 'ok' }); if (wasDown) { wasDown = false; reloadAll().catch(console.error); } }
      else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(st)) {
        wasDown = true; store.set({ conn: 'reconnecting' });
        if (!retry) retry = setTimeout(() => { retry = null; sb.removeChannel(ch); connect(); }, delay), delay = Math.min(delay * 2, 30000);
      }
    });
  }
  let pch = null;
  function presence() {
    pch = sb.channel('presence-office', { config: { presence: { key: S().me.id } } });
    pch.on('presence', { event: 'sync' }, () => store.set({ online: new Set(Object.keys(pch.presenceState())) }));
    pch.subscribe(async st => { if (st === 'SUBSCRIBED') await pch.track({ at: Date.now() }); });
  }
  const KEYS = Object.keys(LOADERS);
  const reloadAll = () => loadKeys(KEYS.filter(k => k !== 'profiles')).then(() => loadKeys(['profiles']));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S().auth === 'in') reloadAll().catch(console.error); });

  // ---- auth
  async function start(session) {
    const profiles = await api.load.profiles(); const me = profiles.find(p => p.id === session.user.id);
    if (!me) return store.set({ auth: 'noprofile' });
    store.set({ profiles, me, auth: 'in', online: new Set([me.id]) });
    await loadKeys(KEYS.filter(k => k !== 'profiles'));
    api.stopActivity(me.id).then(() => loadKeys(['open'])).catch(() => {}); // a new session never inherits a stale "working" state
    api.rpc('notify_overdue').then(() => loadKeys(['notifications'])).catch(() => {});
    connect(); presence();
  }
  function renderAuth() {
    const box = $('#login'), a = S().auth;
    if (a === 'in') { box.hidden = true; return; }
    box.hidden = false;
    if (a === 'loading') { box.innerHTML = '<div class="authcard"><p>Loading…</p></div>'; return; }
    if (a === 'noprofile') { box.innerHTML = '<div class="authcard"><h2>No profile yet</h2><p>Your account is not set up as a team member. Ask the CEO to add you, then sign in again.</p><button class="btn" id="lo">Sign out</button></div>'; $('#lo').onclick = () => api.signOut(); return; }
    box.innerHTML = `<form class="authcard" id="lf"><img src="./favicon.svg" width="44" height="44" alt=""><h2>Gabored Virtual Office</h2><p class="muted">Sign in with your team account.</p><label>Email<input type="email" name="email" required autocomplete="username"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label><p id="lerr" class="late" role="alert"></p><button class="btn pri">Sign in</button><p><a href="?demo=1">View the demo office</a></p></form>`;
    $('#lf').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); $('#lerr').textContent = ''; try { await api.signIn(f.get('email'), f.get('password')); } catch (err) { $('#lerr').textContent = err.message; } };
  }
  store.subscribe(() => { if (renderAuth.last !== S().auth) { renderAuth.last = S().auth; renderAuth(); } });
  async function boot() {
    store.set({ auth: 'loading' });
    sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' && S().auth !== 'in') start(session).catch(e => { console.error(e); toast(e.message, 'err'); }); if (ev === 'SIGNED_OUT') location.reload(); });
    const { data: { session } } = await sb.auth.getSession();
    if (session) await start(session); else store.set({ auth: 'out' });
  }

  // ---- pages
  let cur = null, cleanup = null, raf = 0;
  function showPage(name, el) {
    if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
    const mod = PAGES[name]; cur = null;
    if (!mod) { el.innerHTML = '<p class="empty">Page not found.</p>'; return; }
    if (S().auth !== 'in') { el.innerHTML = '<p class="empty">Sign in to continue.</p>'; return; }
    cur = { mod, el }; cleanup = mod.render(el, ctx) || null;
  }
  store.subscribe(() => { if (cur?.mod.reactive && S().auth === 'in' && !raf) raf = requestAnimationFrame(() => { raf = 0; if (cur) cur.mod.render(cur.el, ctx); }); });
  function leave() { if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; } cur = null; }
  return { boot, showPage, leave, setStatus, ctx };
}
