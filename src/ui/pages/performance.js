import { esc, fmtD, opts, bar, modal, toast, bind } from '../dom.js';
let sel = null;
const hrs = h => h == null ? '—' : h < 48 ? Math.round(h) + ' h' : (h / 24).toFixed(1) + ' d';
const weekStart = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
function chart(vals, labels) { const mx = Math.max(1, ...vals); return `<div class="chart">${vals.map((v, i) => `<div><span style="height:${Math.round(v / mx * 100)}%" title="${v}"></span><small>${esc(labels[i])}</small><b>${v}</b></div>`).join('')}</div>`; }
export default {
  reactive: true,
  render(el, c) {
    const S = c.S(), ceo = c.isCeo(), people = ceo ? c.humans() : [S.me]; if (!sel || !people.find(p => p.id === sel)) sel = S.me.id;
    const p = c.prof(sel), m = S.metrics.find(x => x.profile_id === sel), ts = S.tasks.filter(t => t.assignee_id === sel);
    const done = ts.filter(t => t.completed_at);
    const w0 = weekStart(new Date()), weeks = [...Array(8)].map((_, i) => { const s = new Date(w0); s.setDate(s.getDate() - 7 * (7 - i)); return s; });
    const wv = weeks.map(s => done.filter(t => { const d = new Date(t.completed_at); return d >= s && d < new Date(+s + 6048e5); }).length), wl = weeks.map(s => s.toLocaleDateString([], { month: 'short', day: 'numeric' }));
    const now = new Date(), months = [...Array(6)].map((_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
    const mv = months.map(s => done.filter(t => { const d = new Date(t.completed_at); return d.getFullYear() === s.getFullYear() && d.getMonth() === s.getMonth(); }).length), ml = months.map(s => s.toLocaleDateString([], { month: 'short' }));
    const byProj = {}; ts.forEach(t => { const k = S.projects.find(x => x.id === t.project_id)?.name || 'No project'; (byProj[k] ||= [0, 0])[0]++; if (t.status === 'completed') byProj[k][1]++; });
    const reviews = ceo ? S.reviews.filter(r => r.profile_id === sel) : [];
    el.innerHTML = `<div class="ph"><h1>Performance</h1>${ceo ? `<select data-change="who">${people.map(x => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.display_name)}</option>`).join('')}</select>` : ''}</div>
    <p class="note"><span class="tag ok">MEASURED</span> Calculated from task records. Time online is never counted as productivity.</p>
    <div class="stats"><div><b>${m?.assigned ?? 0}</b>Assigned</div><div><b>${m?.completed ?? 0}</b>Completed</div><div><b>${m?.open ?? 0}</b>Open</div><div><b class="${m?.overdue ? 'late' : ''}">${m?.overdue ?? 0}</b>Overdue</div><div><b>${hrs(m?.avg_completion_hours)}</b>Avg completion time</div></div>
    <div class="cols"><section><h2>Weekly completed tasks</h2>${chart(wv, wl)}<h2>Monthly completed tasks</h2>${chart(mv, ml)}</section>
    <section><h2>Project contributions</h2>${Object.entries(byProj).map(([k, [a, b]]) => `<p><b>${esc(k)}</b> <small>${b}/${a} done</small>${bar(a ? Math.round(b / a * 100) : 0)}</p>`).join('') || '<p class="muted">No tasks yet.</p>'}</section></div>
    ${ceo ? `<h2>All employees (measured)</h2><div class="scroll"><table><thead><tr><th>Employee</th><th>Assigned</th><th>Completed</th><th>Open</th><th>Overdue</th><th>Avg completion</th></tr></thead><tbody>${S.metrics.map(x => `<tr><td>${esc(x.display_name)}</td><td>${x.assigned}</td><td>${x.completed}</td><td>${x.open}</td><td>${x.overdue}</td><td>${hrs(x.avg_completion_hours)}</td></tr>`).join('')}</tbody></table></div>
    <h2>CEO evaluations for ${esc(p?.display_name)} <span class="tag">MANUAL, NOT MEASURED</span></h2>
    ${reviews.map(r => `<article class="card2"><b>${fmtD(r.period_start)} – ${fmtD(r.period_end)}</b><p>${Object.entries(r.ratings || {}).map(([k, v]) => `${esc(k)}: ${esc(v)}/5`).join(' · ')}</p><p>${esc(r.comments)}</p></article>`).join('') || '<p class="muted">No evaluations yet.</p>'}
    <button class="btn" data-act="rev">Add evaluation</button>` : '<p class="muted">Evaluations are visible to the CEO only.</p>'}`;
    bind(el, {
      who: i => { sel = i.value; this.render(el, c); },
      rev: () => { const mm = modal('New evaluation: ' + p.display_name, `<form data-form="r" class="form"><div class="two"><label>From<input type="date" name="period_start" required></label><label>To<input type="date" name="period_end" required></label>${['quality', 'reliability', 'communication', 'initiative'].map(k => `<label>${k}<select name="r_${k}">${opts({ 1: '1', 2: '2', 3: '3', 4: '4', 5: '5' }, '3')}</select></label>`).join('')}</div><label>Comments<textarea name="comments" rows="3"></textarea></label><button class="btn pri">Save</button></form>`);
        bind(mm.el, { r: async f => { const ratings = {}; ['quality', 'reliability', 'communication', 'initiative'].forEach(k => ratings[k] = Number(f['r_' + k])); await c.api.createReview({ profile_id: sel, period_start: f.period_start, period_end: f.period_end, ratings, comments: f.comments }, S.me.id); await c.reload(['reviews']); toast('Evaluation saved'); mm.close(); } }); },
    });
  },
};
