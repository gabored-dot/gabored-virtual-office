import { esc, fmtD, fmtT, badge, bar, overdue, bind } from '../dom.js';
import { openTask } from './tasks.js';
export default {
  reactive: true,
  render(el, c) {
    const S = c.S(), ceo = c.isCeo(), mine = S.tasks.filter(t => t.assignee_id === S.me.id), scope = ceo ? S.tasks : mine;
    const n = f => scope.filter(f).length, openT = t => !['completed', 'cancelled'].includes(t.status);
    const review = S.tasks.filter(t => t.status === 'under_review'), soon = mine.filter(openT).sort((a, b) => (a.due_date || '9') < (b.due_date || '9') ? -1 : 1).slice(0, 6);
    el.innerHTML = `<div class="ph"><h1>Dashboard</h1></div>
    <div class="stats"><div><b>${n(openT)}</b>Open tasks</div><div><b>${n(t => t.status === 'under_review')}</b>Under review</div><div><b class="${n(overdue) ? 'late' : ''}">${n(overdue)}</b>Overdue</div><div><b>${n(t => t.status === 'completed')}</b>Completed</div><div><b>${S.projects.filter(p => p.status === 'active').length}</b>Active projects</div></div>
    <div class="cols"><section><h2>${ceo ? 'Needs your review' : 'My upcoming tasks'}</h2>${(ceo ? review : soon).map(t => `<button class="card" data-act="task" data-id="${t.id}"><span><b>${esc(t.title)}</b><small>${esc(c.prof(t.assignee_id)?.display_name || '')} · due ${fmtD(t.due_date)}</small></span></button>`).join('') || '<p class="muted">Nothing here.</p>'}
    ${ceo ? `<h2>Team right now</h2><table><tbody>${c.humans().map(p => { const a = S.open.find(x => x.profile_id === p.id); return `<tr><td><b>${esc(p.display_name)}</b></td><td>${S.online.has(p.id) || p.id === S.me.id ? (a ? esc(a.label || a.activity_type) : 'Available') : '<span class="muted">Offline</span>'}</td><td>${S.tasks.filter(t => t.assignee_id === p.id && openT(t)).length} open</td></tr>`; }).join('')}</tbody></table>` : ''}</section>
    <section><h2>Announcements</h2>${S.announcements.map(a => `<article class="card2"><h3>${a.pinned ? 'Pinned: ' : ''}${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="muted">${fmtT(a.created_at)}</small>${ceo ? ` <button class="btn" data-act="del" data-id="${a.id}">Delete</button>` : ''}</article>`).join('') || '<p class="muted">No announcements.</p>'}
    ${ceo ? `<form data-form="ann" class="form"><input name="title" placeholder="Announcement title" required><textarea name="body" rows="2" placeholder="Details"></textarea><label class="chk"><input type="checkbox" name="pinned"> Pin</label> <button class="btn pri">Post</button></form>` : ''}</section></div>`;
    bind(el, { task: b => openTask(c, b.dataset.id), ann: async f => { await c.api.postAnnouncement(f, S.me.id); await c.reload(['announcements']); }, del: async b => { await c.api.deleteAnnouncement(b.dataset.id); await c.reload(['announcements']); } });
  },
};
