export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const today = () => new Date().toISOString().slice(0, 10);
export const fmtD = d => d ? new Date(String(d).length === 10 ? d + 'T00:00' : d).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
export const fmtT = d => new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
export const STATUS = { pending: 'Pending', in_progress: 'In progress', under_review: 'Under review', completed: 'Completed', on_hold: 'On hold', cancelled: 'Cancelled' };
export const PRIORITY = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' };
export const PSTATUS = { planning: 'Planning', active: 'Active', on_hold: 'On hold', completed: 'Completed', archived: 'Archived' };
export const ACT = { working: 'started working', reviewing: 'started reviewing', meeting: 'joined a meeting', break: 'took a break', coffee: 'went for coffee', gaming: 'is playing games', sports: 'is on the court', walking: 'went for a walk' };
export const badge = (s, label) => `<span class="badge b-${esc(s)}">${esc(label ?? STATUS[s] ?? s)}</span>`;
export const opts = (obj, sel, blank) => (blank ? `<option value="">${esc(blank)}</option>` : '') + Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}" ${k === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
export const bar = p => `<div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></div>`;
export const overdue = t => !['completed', 'cancelled'].includes(t.status) && t.due_date && t.due_date < today();
export function toast(msg, kind = 'info') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; box.append(t); setTimeout(() => t.remove(), kind === 'err' ? 7000 : 4000);
}
export function modal(title, html) {
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h3>${esc(title)}</h3><button class="btn" data-x type="button">Close</button></header><div class="mbody">${html}</div></div>`;
  document.body.append(o);
  const close = () => { o.remove(); removeEventListener('keydown', k); o.onclose && o.onclose(); }, k = e => e.key === 'Escape' && close();
  addEventListener('keydown', k); o.addEventListener('mousedown', e => { if (e.target === o || e.target.hasAttribute('data-x')) close(); });
  return { el: o.querySelector('.mbody'), root: o, close };
}
// Event delegation: data-act buttons, data-form forms, data-change inputs.
export function bind(el, h) {
  const run = async (fn, ...a) => { try { await fn(...a); } catch (e) { console.error(e); toast(e.message || 'Something went wrong', 'err'); } };
  el.onclick = e => { const b = e.target.closest('[data-act]'); if (b && h[b.dataset.act]) run(h[b.dataset.act], b, e); };
  el.onsubmit = e => { e.preventDefault(); const f = e.target; if (h[f.dataset.form]) run(h[f.dataset.form], Object.fromEntries(new FormData(f)), f); };
  el.onchange = e => { const i = e.target.closest('[data-change]'); if (i && h[i.dataset.change]) run(h[i.dataset.change], i, e); };
}
