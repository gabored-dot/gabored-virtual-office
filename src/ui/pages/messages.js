import { esc, fmtT, toast, bind } from '../dom.js';
let cur = null;
export const openChat = id => { cur = id; };
export default {
  reactive: false,
  render(el, c) {
    const S = c.S(); let convs = [], last = S.msgTick;
    el.innerHTML = `<div class="ph"><h1>Messages</h1><select data-change="np"><option value="">Start a chat with…</option>${c.humans().filter(p => p.id !== S.me.id).map(p => `<option value="${p.id}">${esc(p.display_name)}</option>`).join('')}</select></div>
    <div class="chat"><div class="convs" id="cl"></div><div class="thread"><div class="msgs" id="ml"><p class="empty">Select a conversation.</p></div>
    <form data-form="send" class="send"><input name="body" placeholder="Write a message" autocomplete="off"><label class="btn">Attach<input type="file" data-change="attach" hidden></label><button class="btn pri">Send</button></form></div></div>`;
    const name = cv => cv.type === 'direct' ? (c.prof(cv.conversation_members.map(m => m.profile_id).find(i => i !== S.me.id))?.display_name || 'Chat') : (cv.title || 'Project chat');
    const list = () => { el.querySelector('#cl').innerHTML = convs.map(cv => `<button class="card ${cv.id === cur ? 'sel' : ''}" data-act="pick" data-id="${cv.id}"><span><b>${esc(name(cv))}</b><small>${cv.type === 'direct' ? 'Private' : 'Project'}</small></span></button>`).join('') || '<p class="muted">No conversations yet.</p>'; };
    async function msgs() {
      const box = el.querySelector('#ml'); if (!cur) return;
      const ms = await c.api.messages(cur);
      box.innerHTML = ms.map(m => `<div class="msg ${m.sender_id === S.me.id ? 'me' : ''}"><small>${esc(c.prof(m.sender_id)?.display_name || '?')} · ${fmtT(m.created_at)}</small><p>${esc(m.body)}</p>${m.attachment_path ? `<button class="btn" data-act="open" data-path="${esc(m.attachment_path)}">Attachment</button>` : ''}</div>`).join('') || '<p class="empty">No messages yet.</p>';
      box.scrollTop = box.scrollHeight;
    }
    async function load() { convs = await c.api.conversations(); list(); await msgs(); }
    const send = async (body, path) => { await c.api.sendMessage(cur, S.me.id, body, path); await msgs(); };
    bind(el, {
      np: async i => { if (!i.value) return; cur = await c.api.startDirect(i.value); i.value = ''; await load(); },
      pick: async b => { cur = b.dataset.id; list(); await msgs(); },
      send: async (f, form) => { if (!cur) return toast('Pick a conversation first', 'err'); if (!f.body.trim()) return; await send(f.body.trim()); form.reset(); },
      attach: async i => { const f = i.files[0]; if (!f || !cur) return toast('Pick a conversation first', 'err'); await send(f.name, await c.api.upload('chat-attachments', cur, f)); i.value = ''; },
      open: async b => { window.open(await c.api.signedUrl('chat-attachments', b.dataset.path), '_blank', 'noopener'); },
    });
    load().catch(e => toast(e.message, 'err'));
    return c.store.subscribe(s => { if (s.msgTick !== last) { last = s.msgTick; load().catch(() => {}); } });
  },
};
