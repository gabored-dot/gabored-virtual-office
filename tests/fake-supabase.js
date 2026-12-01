(() => {
  const iso = d => new Date(Date.now() + d * 864e5).toISOString();
  const dep = { name: 'Management', slug: 'management', room_key: 'ceo' };
  const P = (id, n, pos, role, room, key) => ({ id, full_name: n, display_name: n, position_title: pos, role, is_active: true, is_ai: false, show_activity: true, avatar_key: key, department_id: 'd1', departments: { name: room, slug: room, room_key: key === 'gab' ? 'ceo' : key === 'tintin' ? 'mkt' : 'eng' } });
  const D = {
    profiles: [P('u1', 'Gab', 'Chief Executive Officer', 'ceo', 'Management', 'gab'), P('u2', 'Tintin', 'Social Media Manager', 'employee', 'Marketing', 'tintin'), P('u3', 'Snikie', 'Software Engineer', 'employee', 'Engineering', 'snikie')],
    departments: [{ id: 'd1', name: 'Management' }],
    tasks: [{ id: 't1', title: 'Build login page', description: 'x', project_id: 'p1', assignee_id: 'u3', priority: 'high', status: 'under_review', progress: 100, due_date: '2020-01-01', created_at: iso(-5), updated_at: iso(-1), completed_at: null },
            { id: 't2', title: 'Plan campaign', project_id: 'p1', assignee_id: 'u2', priority: 'medium', status: 'completed', progress: 100, created_at: iso(-9), updated_at: iso(-2), completed_at: iso(-2) }],
    projects: [{ id: 'p1', name: 'Gabored Website', status: 'active', description: 'Site', due_date: '2026-12-31' }],
    project_members: [{ project_id: 'p1', profile_id: 'u2' }], office_activities: [{ id: 'a1', profile_id: 'u3', activity_type: 'working', label: 'Build login page', task_id: 't1', started_at: iso(0) }],
    notifications: [{ id: 'n1', recipient_id: 'u1', type: 'task_status', title: 'Build login page is now under_review', entity_type: 'task', entity_id: 't1', created_at: iso(0), read_at: null }],
    announcements: [{ id: 'an1', title: 'Welcome', body: 'Hi team', pinned: true, created_at: iso(0) }],
    v_employee_metrics: [{ profile_id: 'u3', display_name: 'Snikie', assigned: 1, completed: 0, open: 1, overdue: 1, avg_completion_hours: null }, { profile_id: 'u2', display_name: 'Tintin', assigned: 1, completed: 1, open: 0, overdue: 0, avg_completion_hours: 30 }],
    performance_reviews: [], office_settings: [{ key: 'office', value: { name: 'Gabored HQ' } }],
    conversations: [{ id: 'c1', type: 'direct', title: null, conversation_members: [{ profile_id: 'u1' }, { profile_id: 'u2' }] }],
    messages: [{ id: 'm1', conversation_id: 'c1', sender_id: 'u2', body: 'Hello boss', created_at: iso(0) }], task_comments: [{ id: 'cm1', task_id: 't1', author_id: 'u3', body: 'Done!', is_blocker: false, created_at: iso(0) }],
  };
  const chain = rows => { const o = new Proxy(function () {}, { get: (_, k) => k === 'then' ? res => res({ data: rows, error: null }) : () => o, apply: () => o }); return o; };
  const chan = { on() { return chan; }, subscribe(cb) { cb && cb('SUBSCRIBED'); return chan; }, track() { return Promise.resolve(); }, presenceState: () => ({ u1: [{}], u2: [{}] }) };
  window.__SB_FAKE = { auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }), onAuthStateChange: () => ({ data: {} }), signInWithPassword: async () => ({}) },
    from: t => chain(D[t] || []), rpc: () => chain(null), channel: () => chan, removeChannel() {}, storage: { from: () => ({ list: async () => ({ data: [], error: null }), createSignedUrl: async () => ({ data: { signedUrl: '#' }, error: null }) }) }, functions: { invoke: async () => ({ data: {}, error: null }) } };
})();
