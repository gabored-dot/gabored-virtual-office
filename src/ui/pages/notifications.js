import { esc, fmtT, bind } from '../dom.js';
import { openTask } from './tasks.js';
export default {
  reactive: true,
  render(el, c) {
    const S = c.S();
    el.innerHTML = `<div class="ph"><h1>Notifications</h1><button class="btn" data-act="all">Mark all read</button></div>
    <div class="list">${S.notifications.map(n => `<button class="card ${n.read_at ? '' : 'unread'}" data-act="go" data-id="${n.id}"><span><b>${esc(n.title)}</b><small>${esc(n.body || '')} · ${fmtT(n.created_at)}</small></span></button>`).join('') || '<p class="empty">Nothing yet.</p>'}</div>`;
    bind(el, {
      all: async () => { await c.api.markAllRead(S.me.id); await c.reload(['notifications']); },
      go: async b => { const n = S.notifications.find(x => x.id === b.dataset.id); if (!n.read_at) { await c.api.markRead(n.id); c.reload(['notifications']); }
        if (n.entity_type === 'task') openTask(c, n.entity_id); else if (n.entity_type === 'project') c.go('#/projects'); else c.go('#/dashboard'); },
    });
  },
};
