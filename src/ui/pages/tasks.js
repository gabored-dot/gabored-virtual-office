import { esc, opts, STATUS, PRIORITY, fmtD, fmtT, badge, bar, overdue, modal, toast, bind } from '../dom.js';
import { api } from '../../data/api.js';
let F = { status: '', who: '', mine: false };
const EMP_STATUS = { pending: 'Pending', in_progress: 'In progress', under_review: 'Under review', on_hold: 'On hold' };
const who = (c, id) => c.prof(id)?.display_name || '—';

export default {
  reactive: true,
  render(el, c) {
    const S = c.S(); const ceo = c.isCeo();
    let list = S.tasks.filter(t => (!F.status || t.status === F.status) && (!F.who || t.assignee_id === F.who) && (!F.mine || t.assignee_id === S.me.id));
    el.innerHTML = `<div class="ph"><h1>Tasks</h1>${ceo ? '<button class="btn pri" data-act="new">New task</button>' : ''}</div>
    <div class="filters"><select data-change="f" data-k="status">${opts(STATUS, F.status, 'All statuses')}</select>
    ${ceo ? `<select data-change="f" data-k="who"><option value="">Everyone</option>${c.humans().map(p => `<option value="${p.id}" ${F.who === p.id ? 'selected' : ''}>${esc(p.display_name)}</option>`).join('')}</select>` : ''}
    <label class="chk"><input type="checkbox" data-change="f" data-k="mine" ${F.mine ? 'checked' : ''}> Assigned to me</label></div>
    ${list.length ? `<div class="scroll"><table><thead><tr><th>Task</th><th>Project</th><th>Assignee</th><th>Priority</th><th>Status</th><th>Due</th><th>Progress</th></tr></thead><tbody>
    ${list.map(t => `<tr class="row" data-act="open" data-id="${t.id}" tabindex="0"><td><b>${esc(t.title)}</b></td><td>${esc(S.projects.find(p => p.id === t.project_id)?.name || '—')}</td><td>${esc(who(c, t.assignee_id))}</td><td>${badge('p-' + t.priority, PRIORITY[t.priority])}</td><td>${badge(t.status)}</td><td class="${overdue(t) ? 'late' : ''}">${fmtD(t.due_date)}${overdue(t) ? ' · overdue' : ''}</td><td style="min-width:90px">${bar(t.progress)}</td></tr>`).join('')}</tbody></table></div>`
      : `<p class="empty">No tasks match. ${ceo ? 'Create one to assign work.' : 'Tasks assigned to you will appear here.'}</p>`}`;
    bind(el, { new: () => openTask(c, null), open: b => openTask(c, b.dataset.id), f: (i) => { F[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value; this.render(el, c); } });
  },
};

export async function openTask(c, id) {
  const S0 = c.S(), ceo = c.isCeo();
  if (id && !S0.tasks.find(t => t.id === id)) return toast('Task not found', 'err');
  const m = modal(id ? S0.tasks.find(t => t.id === id).title : 'New task', '');
  let lastTick = S0.commentTick;
  const off = c.store.subscribe(s => { if (id && s.commentTick !== lastTick) { lastTick = s.commentTick; drawExtras(); } });
  m.root.onclose = off;
  const T = () => c.S().tasks.find(t => t.id === id);
  const done = async (msg) => { await c.reload(['tasks', 'metrics', 'open', 'recent']); if (msg) toast(msg); draw(); };

  function draw() {
    const S = c.S(), t = T(), mine = t && t.assignee_id === S.me.id;
    const humans = c.humans(), projs = S.projects.filter(p => p.status !== 'archived');
    let body;
    if (ceo) {
      body = `<form data-form="save" class="form"><label>Title<input name="title" required value="${esc(t?.title)}"></label>
      <label>Description<textarea name="description" rows="3">${esc(t?.description)}</textarea></label>
      <div class="two"><label>Assignee<select name="assignee_id"><option value="">Unassigned</option>${humans.map(p => `<option value="${p.id}" ${t?.assignee_id === p.id ? 'selected' : ''}>${esc(p.display_name)}</option>`).join('')}</select></label>
      <label>Project<select name="project_id"><option value="">No project</option>${projs.map(p => `<option value="${p.id}" ${t?.project_id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label>Priority<select name="priority">${opts(PRIORITY, t?.priority || 'medium')}</select></label>
      <label>Status<select name="status">${opts(STATUS, t?.status || 'pending')}</select></label>
      <label>Start date<input type="date" name="start_date" value="${t?.start_date || ''}"></label>
      <label>Due date<input type="date" name="due_date" value="${t?.due_date || ''}"></label>
      <label>Progress %<input type="number" name="progress" min="0" max="100" value="${t?.progress ?? 0}"></label></div>
      <p class="actions"><button class="btn pri">${t ? 'Save changes' : 'Create task'}</button>
      ${t?.status === 'under_review' ? '<button type="button" class="btn ok" data-act="approve">Approve as completed</button><button type="button" class="btn" data-act="changes">Request changes</button>' : ''}</p></form>
      ${t ? `<p class="meta">Created ${fmtT(t.created_at)} · Updated ${fmtT(t.updated_at)}${t.approved_at ? ` · Approved ${fmtT(t.approved_at)}` : ''}</p>` : ''}`;
    } else {
      body = `<p>${esc(t.description) || '<span class="muted">No description</span>'}</p>
      <dl class="kv"><dt>Project</dt><dd>${esc(S.projects.find(p => p.id === t.project_id)?.name || '—')}</dd><dt>Assignee</dt><dd>${esc(who(c, t.assignee_id))}</dd><dt>Priority</dt><dd>${esc(PRIORITY[t.priority])}</dd><dt>Due</dt><dd>${fmtD(t.due_date)}</dd><dt>Status</dt><dd>${badge(t.status)}</dd></dl>
      ${mine && !['completed', 'cancelled'].includes(t.status) ? `<form data-form="emp" class="form"><div class="two"><label>Status<select name="status">${opts(EMP_STATUS, t.status)}</select></label>
      <label>Progress: <output>${t.progress}</output>%<input type="range" name="progress" min="0" max="100" value="${t.progress}" oninput="this.previousElementSibling.value=this.value"></label></div>
      <label>Blocker note<textarea name="blocker_note" rows="2" placeholder="Anything blocking you?">${esc(t.blocker_note)}</textarea></label>
      <p class="actions"><button class="btn pri">Save progress</button><button type="button" class="btn ok" data-act="submit">Submit for review</button></p></form>` : `<p>${bar(t.progress)}</p>`}`;
    }
    m.el.innerHTML = body + (t ? '<div id="extras"></div>' : '');
    bind(m.el, {
      save: async f => { if (f.progress !== undefined) f.progress = Number(f.progress); if (t) await c.api.updateTask(id, f); else await c.api.createTask(f, c.S().me.id); toast(t ? 'Task saved' : 'Task created'); await c.reload(['tasks', 'metrics']); if (!t) m.close(); else draw(); },
      emp: async f => { const was = t.status; await c.api.updateTask(id, { status: f.status, progress: Number(f.progress), blocker_note: f.blocker_note }); await done('Progress saved'); if (f.status === 'in_progress' && was !== 'in_progress' && confirm('Start working on this now?')) { await c.setStatus('working', id); } },
      submit: async () => { await c.api.updateTask(id, { status: 'under_review', progress: 100 }); await done('Submitted for review'); },
      approve: async () => { await c.api.updateTask(id, { status: 'completed', progress: 100 }); await done('Task approved'); },
      changes: async () => { await c.api.updateTask(id, { status: 'in_progress' }); await done('Sent back for changes'); },
      comment: async (f, form) => { if (!f.body.trim()) return; await c.api.addComment(id, c.S().me.id, f.body.trim(), !!f.is_blocker); if (f.is_blocker && mine_(c, t)) await c.api.updateTask(id, { blocker_note: f.body.trim() }); form.reset(); await drawExtras(); },
      file: async i => { const f = i.files[0]; if (!f) return; await c.api.upload('task-attachments', id, f); toast('File uploaded'); await drawExtras(); },
      dl: async b => { window.open(await c.api.signedUrl('task-attachments', b.dataset.path), '_blank', 'noopener'); },
    });
    if (t) drawExtras();
  }
  async function drawExtras() {
    const box = m.el.querySelector('#extras'); if (!box) return;
    const [cm, files] = await Promise.all([c.api.comments(id), c.api.listFiles('task-attachments', id).catch(() => [])]);
    box.innerHTML = `<h4>Comments</h4><div class="comments">${cm.map(x => `<div class="cm ${x.is_blocker ? 'blk' : ''}"><b>${esc(who(c, x.author_id))}</b> <small>${fmtT(x.created_at)}${x.is_blocker ? ' · blocker' : ''}</small><p>${esc(x.body)}</p></div>`).join('') || '<p class="muted">No comments yet.</p>'}</div>
    <form data-form="comment" class="form"><textarea name="body" rows="2" placeholder="Add a comment" required></textarea><p class="actions"><label class="chk"><input type="checkbox" name="is_blocker"> Report as blocker</label><button class="btn">Comment</button></p></form>
    <h4>Attachments</h4>${files.filter(f => f.name !== '.emptyFolderPlaceholder').map(f => `<button class="btn" data-act="dl" data-path="${esc(id + '/' + f.name)}">${esc(f.name.replace(/^\d+-/, ''))}</button>`).join(' ') || '<p class="muted">No files.</p>'}
    <p><input type="file" data-change="file"></p>`;
  }
  draw();
}
const mine_ = (c, t) => t && t.assignee_id === c.S().me.id;
