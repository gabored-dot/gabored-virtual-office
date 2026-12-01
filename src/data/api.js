import { sb } from './supabase.js';
const q = async p => { const { data, error } = await p; if (error) throw error; return data; };
const now = () => new Date().toISOString();
const clean = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === '' ? null : v]));
const safe = n => n.replace(/[^\w.\-]+/g, '_');
export const api = {
  signIn: (email, password) => q(sb.auth.signInWithPassword({ email, password })),
  signOut: () => sb.auth.signOut(),
  changePassword: password => q(sb.auth.updateUser({ password })),
  load: {
    profiles: () => q(sb.from('profiles').select('*, departments(name,slug,room_key)').order('created_at')),
    departments: () => q(sb.from('departments').select('*').order('name')),
    tasks: () => q(sb.from('tasks').select('*').order('created_at', { ascending: false })),
    projects: () => q(sb.from('projects').select('*').order('created_at', { ascending: false })),
    members: () => q(sb.from('project_members').select('*')),
    open: () => q(sb.from('office_activities').select('*').is('ended_at', null)),
    recent: () => q(sb.from('office_activities').select('*').order('started_at', { ascending: false }).limit(60)),
    notifications: me => q(sb.from('notifications').select('*').eq('recipient_id', me).order('created_at', { ascending: false }).limit(60)),
    announcements: () => q(sb.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(20)),
    metrics: () => q(sb.from('v_employee_metrics').select('*')),
    reviews: () => q(sb.from('performance_reviews').select('*').order('period_end', { ascending: false })),
    settings: () => q(sb.from('office_settings').select('*')),
  },
  rpc: (fn, args) => q(sb.rpc(fn, args)),
  // tasks
  createTask: (t, me) => q(sb.from('tasks').insert({ ...clean(t), created_by: me })),
  updateTask: (id, patch) => q(sb.from('tasks').update(clean(patch)).eq('id', id)),
  comments: id => q(sb.from('task_comments').select('*').eq('task_id', id).order('created_at')),
  addComment: (task_id, author_id, body, is_blocker) => q(sb.from('task_comments').insert({ task_id, author_id, body, is_blocker: !!is_blocker })),
  // projects
  createProject: (p, me) => q(sb.from('projects').insert({ ...clean(p), owner_id: me }).select().single()),
  updateProject: (id, patch) => q(sb.from('projects').update(clean(patch)).eq('id', id)),
  setMembers: async (pid, ids, current) => {
    const add = ids.filter(i => !current.includes(i)), del = current.filter(i => !ids.includes(i));
    if (add.length) await q(sb.from('project_members').insert(add.map(profile_id => ({ project_id: pid, profile_id }))));
    if (del.length) await q(sb.from('project_members').delete().eq('project_id', pid).in('profile_id', del));
  },
  // office activity (explicit records only)
  stopActivity: async me => { const t = now(); await q(sb.from('office_activities').update({ ended_at: t }).eq('profile_id', me).is('ended_at', null)); await q(sb.from('work_sessions').update({ ended_at: t }).eq('profile_id', me).is('ended_at', null)); },
  setActivity: async function (me, type, { label = null, taskId = null } = {}) {
    await this.stopActivity(me);
    let ws = null;
    if (type === 'working' || type === 'reviewing') ws = await q(sb.from('work_sessions').insert({ profile_id: me, task_id: taskId }).select().single());
    await q(sb.from('office_activities').insert({ profile_id: me, activity_type: type, label, task_id: taskId, work_session_id: ws?.id ?? null, source: taskId ? 'task' : 'self_reported' }));
  },
  // notifications / announcements / profiles / reviews / settings
  markRead: id => q(sb.from('notifications').update({ read_at: now() }).eq('id', id)),
  markAllRead: me => q(sb.from('notifications').update({ read_at: now() }).eq('recipient_id', me).is('read_at', null)),
  postAnnouncement: (a, me) => q(sb.from('announcements').insert({ ...clean(a), pinned: !!a.pinned, author_id: me })),
  deleteAnnouncement: id => q(sb.from('announcements').delete().eq('id', id)),
  updateProfile: (id, patch) => q(sb.from('profiles').update(clean(patch)).eq('id', id)),
  createReview: (r, me) => q(sb.from('performance_reviews').insert({ ...clean(r), reviewer_id: me })),
  saveSetting: (key, value) => q(sb.from('office_settings').upsert({ key, value })),
  invite: async body => { const { data, error } = await sb.functions.invoke('invite-employee', { body }); if (error) throw error; if (data?.error) throw new Error(data.error); return data; },
  // chat
  conversations: () => q(sb.from('conversations').select('*, conversation_members(profile_id)').order('updated_at', { ascending: false })),
  messages: id => q(sb.from('messages').select('*').eq('conversation_id', id).order('created_at').limit(300)),
  sendMessage: (conversation_id, sender_id, body, attachment_path = null) => q(sb.from('messages').insert({ conversation_id, sender_id, body, attachment_path })),
  startDirect: other => q(sb.rpc('start_direct_chat', { other })),
  projectChat: pid => q(sb.rpc('ensure_project_chat', { pid })),
  // files
  upload: async (bucket, folder, file) => { const path = `${folder}/${Date.now()}-${safe(file.name)}`; const { error } = await sb.storage.from(bucket).upload(path, file); if (error) throw error; return path; },
  listFiles: async (bucket, folder) => { const { data, error } = await sb.storage.from(bucket).list(folder); if (error) throw error; return data || []; },
  signedUrl: async (bucket, path) => { const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 300); if (error) throw error; return data.signedUrl; },
};
