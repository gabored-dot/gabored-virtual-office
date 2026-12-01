import { esc, opts, PSTATUS, fmtD, badge, bar, modal, toast, bind } from '../dom.js';
import { openChat } from './messages.js';
let showArchived = false;
export default {
  reactive: true,
  render(el, c) {
    const S = c.S(), ceo = c.isCeo();
    const list = S.projects.filter(p => showArchived || p.status !== 'archived');
    el.innerHTML = `<div class="ph"><h1>Projects</h1><div><label class="chk"><input type="checkbox" data-change="arch" ${showArchived ? 'checked' : ''}> Show archived</label> ${ceo ? '<button class="btn pri" data-act="new">New project</button>' : ''}</div></div>
    <div class="grid">${list.map(p => {
      const ts = S.tasks.filter(t => t.project_id === p.id), pr = ts.length ? Math.round(ts.reduce((a, t) => a + (t.status === 'completed' ? 100 : t.progress), 0) / ts.length) : 0;
      const mem = S.members.filter(m => m.project_id === p.id).map(m => c.prof(m.profile_id)?.display_name).filter(Boolean);
      return `<article class="card2"><h3>${esc(p.name)}</h3><p>${badge(p.status, PSTATUS[p.status])} <small>Due ${fmtD(p.due_date)}</small></p><p class="muted">${esc(p.description || 'No description')}</p>${bar(pr)}<small>${pr}% · ${ts.filter(t => t.status === 'completed').length}/${ts.length} tasks done</small><p class="muted">Team: ${esc(mem.join(', ') || 'none yet')}</p>
      <p class="actions"><button class="btn" data-act="chat" data-id="${p.id}">Project chat</button>${ceo ? `<button class="btn" data-act="edit" data-id="${p.id}">Edit</button>` : ''}</p></article>`;
    }).join('') || '<p class="empty">No projects yet.</p>'}</div>`;
    const edit = id => {
      const p = id ? S.projects.find(x => x.id === id) : null, cur = S.members.filter(m => m.project_id === id).map(m => m.profile_id);
      const m = modal(p ? 'Edit project' : 'New project', `<form data-form="save" class="form"><label>Name<input name="name" required value="${esc(p?.name)}"></label><label>Description<textarea name="description" rows="3">${esc(p?.description)}</textarea></label>
      <div class="two"><label>Status<select name="status">${opts(PSTATUS, p?.status || 'planning')}</select></label><label>Start<input type="date" name="start_date" value="${p?.start_date || ''}"></label><label>Due<input type="date" name="due_date" value="${p?.due_date || ''}"></label></div>
      <fieldset><legend>Members</legend>${c.humans().map(h => `<label class="chk"><input type="checkbox" name="m_${h.id}" ${cur.includes(h.id) ? 'checked' : ''}> ${esc(h.display_name)}</label>`).join(' ')}</fieldset>
      <p class="actions"><button class="btn pri">Save</button>${p && p.status !== 'archived' ? '<button type="button" class="btn" data-act="archive">Archive</button>' : ''}</p></form>`);
      bind(m.el, {
        save: async f => {
          const ids = c.humans().filter(h => f['m_' + h.id]).map(h => h.id); const patch = { name: f.name, description: f.description, status: f.status, start_date: f.start_date, due_date: f.due_date };
          let pid = id; if (p) await c.api.updateProject(id, patch); else pid = (await c.api.createProject(patch, S.me.id)).id;
          await c.api.setMembers(pid, ids, cur); await c.reload(['projects', 'members']); toast('Project saved'); m.close();
        },
        archive: async () => { await c.api.updateProject(id, { status: 'archived', archived_at: new Date().toISOString() }); await c.reload(['projects']); toast('Project archived'); m.close(); },
      });
    };
    bind(el, { new: () => edit(null), edit: b => edit(b.dataset.id), arch: i => { showArchived = i.checked; this.render(el, c); }, chat: async b => { openChat(await c.api.projectChat(b.dataset.id)); c.go('#/messages'); } });
  },
};
