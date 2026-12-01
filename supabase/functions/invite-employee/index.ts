// Deploy: supabase functions deploy invite-employee
// Creates an employee account with a temporary password (CEO shares it; employee changes it in Settings).
// The service-role key exists only inside Supabase's function runtime, never in the browser.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const url = Deno.env.get('SUPABASE_URL')!;
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: u } = await caller.auth.getUser();
  if (!u?.user) return json({ error: 'Not signed in' }, 401);
  const { data: me } = await caller.from('profiles').select('role,is_active').eq('id', u.user.id).maybeSingle();
  if (me?.role !== 'ceo' || !me.is_active) return json({ error: 'CEO only' }, 403);
  const { email, password, full_name, display_name, position_title, department_id } = await req.json();
  if (!email || !full_name || !password || password.length < 8) return json({ error: 'email, full_name and a password of 8+ characters are required' }, 400);
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) return json({ error: error.message }, 400);
  const { error: pe } = await admin.from('profiles').insert({ id: data.user.id, full_name, display_name: display_name || full_name, position_title, department_id: department_id || null, role: 'employee' });
  if (pe) { await admin.auth.admin.deleteUser(data.user.id); return json({ error: pe.message }, 400); }
  return json({ id: data.user.id });
});
