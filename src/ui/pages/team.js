import { esc, opts, badge, modal, toast, bind } from '../dom.js';
import { openChat } from './messages.js';
const ROLE = { employee: 'Employee', ceo: 'CEO / Admin' };
export default {
  reactive: true,
  render(el, c) {
    const S = c.S(), ceo = c.isCeo(), people = S.profiles.filter(p => !p.is_ai);
    el.innerHTML = `<div class="ph"><h1>Team</h1>${ceo ? '<button class="btn pri" data-act="add">Add employee</button>' : ''}</div><div class="grid">
    ${people.map(p => { const mine = S.tasks.filter(t => t.assignee_id === p.id), act = S.open.find(a => a.profile_id === p.id), on = S.online.has(p.id) || p.id === S.me.id;
      return `<article class="card2"><h3>${esc(p.display_name)} ${p.is_active ? '' : '<small class="late">inactive</small>'}</h3><p>${esc(p.position_title || '')}<br><small class="muted">${esc(p.departments?.name || 'No department')} · ${ROLE[p.role]}</small></p>
      <p><span class="dot ${on ? 'online' : ''}"></span>${on ? 'Online' : 'Offline'}${on && act && (p.show_activity || p.id === S.me.id) ? ' · ' + esc(act.label || act.activity_type) : ''}</p>
      ${ceo || p.id === S.me.id ? `<small>${mine.filter(t => !['completed', 'cancelled'].includes(t.status)).length} open · ${mine.filter(t => t.status === 'completed').length} completed</small>` : ''}
      <p class="actions">${p.id !== S.me.id ? `<button class="btn" data-act="msg" data-id="${p.id}">Message</button>` : ''}${ceo ? `<button class="btn" data-act="edit" data-id="${p.id}">Edit</button>` : ''}</p></article>`; }).join('')}</div>`;
    const depts = Object.fromEntries(S.departments.map(d => [d.id, d.name]));
    bind(el, {
      msg: async b => { openChat(await c.api.startDirect(b.dataset.id)); c.go('#/messages'); },
      add: () => { const m = modal('Add employee', `<form data-form="inv" class="form"><p class="muted">Creates the account with a temporary password. Share it privately; they can change it in Settings.</p><label>Full name<input name="full_name" required></label><label>Display name<input name="display_name"></label><label>Email<input type="email" name="email" required></label><label>Temporary password (8+ characters)<input name="password" minlength="8" required></label><label>Position<input name="position_title"></label><label>Department<select name="department_id">${opts(depts, '', 'None')}</select></label><button class="btn pri">Create account</button></form>`);
        bind(m.el, { inv: async f => { await c.api.invite(f); await c.reload(['profiles']); toast('Employee added'); m.close(); } }); },
      edit: b => { const p = S.profiles.find(x => x.id === b.dataset.id); const m = modal('Edit ' + p.display_name, `<form data-form="save" class="form"><label>Display name<input name="display_name" value="${esc(p.display_name)}" required></label><label>Position<input name="position_title" value="${esc(p.position_title)}"></label><label>Department<select name="department_id">${opts(depts, p.department_id, 'None')}</select></label><label>Role<select name="role">${opts(ROLE, p.role)}</select></label><label>Desk<select name="workstation_anchor">${opts({ 'ceo.desk': 'CEO office', 'eng.desk': 'Engineering', 'mkt.desk': 'Marketing', 'studio.desk': 'Creative studio' }, p.workstation_anchor, 'Automatic')}</select></label><label class="chk"><input type="checkbox" name="is_active" ${p.is_active ? 'checked' : ''}> Active</label><button class="btn pri">Save</button></form>`);
        bind(m.el, { save: async f => { await c.api.updateProfile(p.id, { display_name: f.display_name, position_title: f.position_title, department_id: f.department_id, role: f.role, workstation_anchor: f.workstation_anchor, is_active: !!f.is_active }); await c.reload(['profiles']); toast('Saved'); m.close(); } }); },
    });
  },
};
