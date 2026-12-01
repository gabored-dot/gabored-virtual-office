-- Run AFTER creating the three users in Supabase Dashboard > Authentication > Users (Add user, set a password, tick "Auto Confirm").
-- Replace the three emails below with the real ones. Safe to re-run.
insert into profiles (id, full_name, display_name, position_title, role, department_id, avatar_key)
select u.id, 'Gab', 'Gab', 'Chief Executive Officer', 'ceo', (select id from departments where slug = 'management'), 'gab' from auth.users u where u.email = 'GAB_EMAIL@example.com'
on conflict (id) do nothing;
insert into profiles (id, full_name, display_name, position_title, role, department_id, avatar_key)
select u.id, 'Tintin', 'Tintin', 'Social Media Manager', 'employee', (select id from departments where slug = 'marketing'), 'tintin' from auth.users u where u.email = 'TINTIN_EMAIL@example.com'
on conflict (id) do nothing;
insert into profiles (id, full_name, display_name, position_title, role, department_id, avatar_key)
select u.id, 'Snikie', 'Snikie', 'Software Engineer', 'employee', (select id from departments where slug = 'engineering'), 'snikie' from auth.users u where u.email = 'SNIKIE_EMAIL@example.com'
on conflict (id) do nothing;
