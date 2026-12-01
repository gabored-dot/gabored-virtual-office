import { esc, opts, toast, bind } from '../dom.js';
export default {
  reactive: false,
  render(el, c) {
    const S = c.S(), me = S.me, act = S.open.find(a => a.profile_id === me.id), q = localStorage.getItem('gq') || 'high';
    const office = S.settings.find(s => s.key === 'office')?.value?.name || '';
    el.innerHTML = `<div class="ph"><h1>Settings</h1></div><div class="cols"><section>
    <form data-form="prof" class="form"><h2>Profile</h2><label>Display name<input name="display_name" value="${esc(me.display_name)}" required></label><button class="btn pri">Save</button></form>
    <form data-form="priv" class="form"><h2>Privacy</h2><label class="chk"><input type="checkbox" name="show_activity" ${me.show_activity ? 'checked' : ''}> Show my live activity to teammates</label>
    <div class="card2"><b>What my avatar shows right now</b><p>${me.show_activity ? (act ? 'Your current activity: ' + esc(act.label || act.activity_type) : 'Available (no activity recorded)') : 'Available only. Your activity and breaks are hidden from everyone, including the CEO.'}</p><small class="muted">Avatars only react to things you record yourself (work sessions, breaks). Being online never shows you as working.</small></div><button class="btn pri">Save privacy</button></form>
    <form data-form="pw" class="form"><h2>Password</h2><label>New password (8+ characters)<input type="password" name="password" minlength="8" required autocomplete="new-password"></label><button class="btn">Change password</button></form></section>
    <section><form data-form="view" class="form"><h2>This device</h2><label>3D quality<select name="q">${opts({ low: 'Low (fastest)', med: 'Medium', high: 'High' }, q)}</select></label><button class="btn">Apply</button></form>
    ${c.isCeo() ? `<form data-form="office" class="form"><h2>Office</h2><label>Office name<input name="name" value="${esc(office)}" placeholder="Gabored"></label><button class="btn">Save</button></form>` : ''}
    <p><button class="btn" data-act="out">Sign out</button></p></section></div>`;
    bind(el, {
      prof: async f => { await c.api.updateProfile(me.id, { display_name: f.display_name }); await c.reload(['profiles']); toast('Saved'); },
      priv: async f => { await c.api.updateProfile(me.id, { show_activity: !!f.show_activity }); await c.reload(['profiles']); toast('Privacy updated'); this.render(el, c); },
      pw: async (f, form) => { await c.api.changePassword(f.password); form.reset(); toast('Password changed'); },
      view: f => { localStorage.setItem('gq', f.q); c.quality(f.q); toast('Quality set'); },
      office: async f => { await c.api.saveSetting('office', { name: f.name }); await c.reload(['settings']); toast('Saved'); },
      out: () => c.signOut(),
    });
  },
};
