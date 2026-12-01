-- Gabored Virtual Office: schema, triggers, RLS. Run via `supabase db push` or the SQL editor.
create extension if not exists pgcrypto;
create or replace function set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

create table departments (id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique, room_key text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

-- One row per person; id = auth.users.id (no separate employees table).
create table profiles (id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null, display_name text not null, position_title text,
  role text not null default 'employee' check (role in ('ceo','employee')),
  department_id uuid references departments(id), avatar_key text, workstation_anchor text, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table projects (id uuid primary key default gen_random_uuid(), name text not null, description text,
  status text not null default 'planning' check (status in ('planning','active','on_hold','completed','archived')),
  start_date date, due_date date, owner_id uuid references profiles(id), archived_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table project_members (id uuid primary key default gen_random_uuid(), project_id uuid not null references projects(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade, project_role text, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), unique (project_id, profile_id));

create table tasks (id uuid primary key default gen_random_uuid(), title text not null, description text,
  project_id uuid references projects(id) on delete set null, assignee_id uuid references profiles(id),
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  status text not null default 'pending' check (status in ('pending','in_progress','under_review','completed','on_hold','cancelled')),
  start_date date, due_date date, progress int not null default 0 check (progress between 0 and 100),
  created_by uuid not null references profiles(id), completed_at timestamptz, approved_by uuid references profiles(id), approved_at timestamptz, blocker_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on tasks (assignee_id); create index on tasks (project_id); create index on tasks (status); create index on tasks (due_date);

create table task_status_history (id uuid primary key default gen_random_uuid(), task_id uuid not null references tasks(id) on delete cascade,
  from_status text, to_status text not null, changed_by uuid references profiles(id), changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table task_comments (id uuid primary key default gen_random_uuid(), task_id uuid not null references tasks(id) on delete cascade,
  author_id uuid not null references profiles(id), body text not null check (length(body) > 0), is_blocker boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on task_comments (task_id);

-- Explicit "I'm working on this" records. These (not mere presence) drive desk animations.
create table work_sessions (id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles(id) on delete cascade,
  task_id uuid references tasks(id) on delete set null, started_at timestamptz not null default now(), ended_at timestamptz, note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table office_activities (id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles(id) on delete cascade,
  activity_type text not null check (activity_type in ('working','reviewing','meeting','break','coffee','gaming','sports','walking')),
  label text, task_id uuid references tasks(id) on delete set null, work_session_id uuid references work_sessions(id) on delete set null,
  source text not null default 'self_reported' check (source in ('task','self_reported','system')),
  started_at timestamptz not null default now(), ended_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index one_open_activity on office_activities (profile_id) where ended_at is null;
create index on office_activities (profile_id, started_at desc);

create table notifications (id uuid primary key default gen_random_uuid(), recipient_id uuid not null references profiles(id) on delete cascade,
  type text not null, title text not null, body text, entity_type text, entity_id uuid, read_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on notifications (recipient_id, read_at);

create table conversations (id uuid primary key default gen_random_uuid(), type text not null check (type in ('direct','project','task')),
  project_id uuid references projects(id) on delete cascade, task_id uuid references tasks(id) on delete cascade, title text,
  created_by uuid not null references profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table conversation_members (conversation_id uuid not null references conversations(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade, last_read_at timestamptz, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), primary key (conversation_id, profile_id));
create table messages (id uuid primary key default gen_random_uuid(), conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id), body text not null check (length(body) > 0), attachment_path text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on messages (conversation_id, created_at);

create table announcements (id uuid primary key default gen_random_uuid(), author_id uuid not null references profiles(id), title text not null, body text,
  pinned boolean not null default false, expires_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
-- MANUAL evaluations (never mixed with measured metrics).
create table performance_reviews (id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles(id) on delete cascade,
  reviewer_id uuid not null references profiles(id), period_start date not null, period_end date not null, ratings jsonb not null default '{}', comments text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (period_end >= period_start));
create table office_settings (key text primary key, value jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());

do $$ declare t text; begin
  foreach t in array array['departments','profiles','projects','project_members','tasks','task_status_history','task_comments','work_sessions','office_activities','notifications','conversations','conversation_members','messages','announcements','performance_reviews','office_settings']
  loop execute format('create trigger trg_%1$s_updated before update on %1$s for each row execute function set_updated_at()', t);
       execute format('alter table %1$s enable row level security', t); end loop; end $$;

-- Helpers (security definer avoids RLS recursion)
create function is_ceo() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'ceo' and is_active) $$;
create function is_member() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and is_active) $$;
create function is_project_member(pid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from project_members where project_id = pid and profile_id = auth.uid()) $$;
create function can_see_task(tid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from tasks t where t.id = tid and (is_ceo() or t.assignee_id = auth.uid() or (t.project_id is not null and is_project_member(t.project_id)))) $$;
create function is_conv_member(cid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from conversation_members where conversation_id = cid and profile_id = auth.uid()) $$;

-- Column guards (RLS cannot limit columns)
create function guard_profile() returns trigger language plpgsql as $$ begin
  if not is_ceo() and (new.role <> old.role or new.is_active <> old.is_active or new.department_id is distinct from old.department_id or new.position_title is distinct from old.position_title)
  then raise exception 'Only the CEO can change role, status, department or position'; end if; return new; end $$;
create trigger trg_profiles_guard before update on profiles for each row execute function guard_profile();

create function guard_task() returns trigger language plpgsql security definer set search_path = public as $$ begin
  if tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      insert into task_status_history (task_id, from_status, to_status, changed_by) values (new.id, old.status, new.status, auth.uid());
      if new.status = 'completed' then new.completed_at = now(); end if;
    end if;
    if not is_ceo() then
      if new.status in ('completed','cancelled') or new.approved_by is distinct from old.approved_by or new.assignee_id is distinct from old.assignee_id
         or new.title <> old.title or new.priority <> old.priority or new.due_date is distinct from old.due_date or new.project_id is distinct from old.project_id
      then raise exception 'Employees may only update status (in_progress/under_review/on_hold), progress and blocker note'; end if;
    elsif new.status = 'completed' and old.status <> 'completed' then new.approved_by = auth.uid(); new.approved_at = now(); end if;
    if new.assignee_id is distinct from old.assignee_id and new.assignee_id is not null then
      insert into notifications (recipient_id, type, title, entity_type, entity_id) values (new.assignee_id, 'task_assigned', 'New task: ' || new.title, 'task', new.id); end if;
    if new.status is distinct from old.status and old.status <> new.status then
      insert into notifications (recipient_id, type, title, entity_type, entity_id)
      select p.id, 'task_status', new.title || ' is now ' || new.status, 'task', new.id from profiles p
      where p.role = 'ceo' and p.id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000');
    end if;
  end if; return new; end $$;
create trigger trg_tasks_guard before update on tasks for each row execute function guard_task();
create function notify_new_task() returns trigger language plpgsql security definer set search_path = public as $$ begin
  insert into task_status_history (task_id, to_status, changed_by) values (new.id, new.status, new.created_by);
  if new.assignee_id is not null then insert into notifications (recipient_id, type, title, entity_type, entity_id) values (new.assignee_id, 'task_assigned', 'New task: ' || new.title, 'task', new.id); end if;
  return new; end $$;
create trigger trg_tasks_new after insert on tasks for each row execute function notify_new_task();

-- RLS policies
create policy dept_read on departments for select to authenticated using (is_member());
create policy dept_ceo on departments for all to authenticated using (is_ceo()) with check (is_ceo());
create policy prof_read on profiles for select to authenticated using (is_member());
create policy prof_self on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy prof_ceo on profiles for all to authenticated using (is_ceo()) with check (is_ceo());
create policy proj_read on projects for select to authenticated using (is_ceo() or is_project_member(id));
create policy proj_ceo on projects for all to authenticated using (is_ceo()) with check (is_ceo());
create policy pm_read on project_members for select to authenticated using (is_ceo() or profile_id = auth.uid() or is_project_member(project_id));
create policy pm_ceo on project_members for all to authenticated using (is_ceo()) with check (is_ceo());
create policy task_read on tasks for select to authenticated using (can_see_task(id));
create policy task_ceo on tasks for all to authenticated using (is_ceo()) with check (is_ceo());
create policy task_emp_update on tasks for update to authenticated using (assignee_id = auth.uid()) with check (assignee_id = auth.uid());
create policy hist_read on task_status_history for select to authenticated using (can_see_task(task_id));
create policy com_read on task_comments for select to authenticated using (can_see_task(task_id));
create policy com_add on task_comments for insert to authenticated with check (author_id = auth.uid() and can_see_task(task_id));
create policy com_ceo on task_comments for all to authenticated using (is_ceo()) with check (is_ceo());
-- Activity is visible to all signed-in teammates (drives the shared office). Confirm this with the team (open question Q2).
create policy ws_read on work_sessions for select to authenticated using (is_member());
create policy ws_own on work_sessions for all to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy act_read on office_activities for select to authenticated using (is_member());
create policy act_own on office_activities for all to authenticated using (profile_id = auth.uid() or is_ceo()) with check (profile_id = auth.uid() or is_ceo());
create policy notif_read on notifications for select to authenticated using (recipient_id = auth.uid());
create policy notif_upd on notifications for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy notif_ceo on notifications for insert to authenticated with check (is_ceo());
create policy conv_read on conversations for select to authenticated using (is_conv_member(id) or is_ceo());
create policy conv_add on conversations for insert to authenticated with check (created_by = auth.uid());
create policy cm_read on conversation_members for select to authenticated using (profile_id = auth.uid() or is_conv_member(conversation_id));
create policy cm_add on conversation_members for insert to authenticated with check (is_ceo() or exists (select 1 from conversations c where c.id = conversation_id and c.created_by = auth.uid()));
create policy cm_upd on conversation_members for update to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy msg_read on messages for select to authenticated using (is_conv_member(conversation_id));
create policy msg_add on messages for insert to authenticated with check (sender_id = auth.uid() and is_conv_member(conversation_id));
create policy ann_read on announcements for select to authenticated using (is_member());
create policy ann_ceo on announcements for all to authenticated using (is_ceo()) with check (is_ceo());
create policy rev_ceo on performance_reviews for all to authenticated using (is_ceo()) with check (is_ceo());
-- Optional (open question Q7): let employees read their own reviews:
-- create policy rev_own on performance_reviews for select to authenticated using (profile_id = auth.uid());
create policy set_read on office_settings for select to authenticated using (is_member());
create policy set_ceo on office_settings for all to authenticated using (is_ceo()) with check (is_ceo());

-- Measured metrics only. Online time is intentionally NOT used.
create view v_employee_metrics with (security_invoker = true) as
select p.id as profile_id, p.display_name,
  count(t.*) filter (where true) as assigned,
  count(t.*) filter (where t.status = 'completed') as completed,
  count(t.*) filter (where t.status in ('pending','in_progress','under_review','on_hold')) as open,
  count(t.*) filter (where t.status not in ('completed','cancelled') and t.due_date < current_date) as overdue,
  avg(extract(epoch from (t.completed_at - t.created_at)) / 3600) filter (where t.status = 'completed') as avg_completion_hours
from profiles p left join tasks t on t.assignee_id = p.id group by p.id, p.display_name;

alter publication supabase_realtime add table tasks, office_activities, notifications, messages, announcements;

insert into departments (name, slug, room_key) values ('Management','management','ceo'),('Software Engineering','engineering','eng'),('Marketing','marketing','mkt');
