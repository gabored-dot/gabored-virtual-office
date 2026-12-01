-- Chat helpers, extra notification triggers, overdue notifier, realtime tables.
create function start_direct_chat(other uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; begin
  if other = auth.uid() then raise exception 'Cannot chat with yourself'; end if;
  select c.id into cid from conversations c where c.type = 'direct'
    and exists (select 1 from conversation_members m where m.conversation_id = c.id and m.profile_id = auth.uid())
    and exists (select 1 from conversation_members m where m.conversation_id = c.id and m.profile_id = other) limit 1;
  if cid is null then
    insert into conversations (type, created_by) values ('direct', auth.uid()) returning id into cid;
    insert into conversation_members (conversation_id, profile_id) values (cid, auth.uid()), (cid, other);
  end if; return cid; end $$;

create function ensure_project_chat(pid uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; begin
  if not (is_ceo() or is_project_member(pid)) then raise exception 'Not a member of this project'; end if;
  select id into cid from conversations where type = 'project' and project_id = pid limit 1;
  if cid is null then insert into conversations (type, project_id, title, created_by) select 'project', pid, name, auth.uid() from projects where id = pid returning id into cid; end if;
  insert into conversation_members (conversation_id, profile_id)
    select cid, x from (select profile_id as x from project_members where project_id = pid union select auth.uid() union select id from profiles where role = 'ceo' and is_active) s
    on conflict do nothing;
  return cid; end $$;

create function notify_comment() returns trigger language plpgsql security definer set search_path = public as $$
declare t tasks; begin
  select * into t from tasks where id = new.task_id;
  insert into notifications (recipient_id, type, title, body, entity_type, entity_id)
    select r, case when new.is_blocker then 'blocker' else 'comment' end, case when new.is_blocker then 'Blocker reported: ' else 'New comment on ' end || t.title, left(new.body, 140), 'task', t.id
    from (select t.assignee_id as r union select id from profiles where role = 'ceo' and is_active) s where r is not null and r <> new.author_id;
  return new; end $$;
create trigger trg_comment_notify after insert on task_comments for each row execute function notify_comment();

create function notify_announcement() returns trigger language plpgsql security definer set search_path = public as $$ begin
  insert into notifications (recipient_id, type, title, body, entity_type, entity_id)
    select id, 'announcement', 'Announcement: ' || new.title, left(coalesce(new.body, ''), 140), 'announcement', new.id from profiles where is_active and not is_ai and id <> new.author_id;
  return new; end $$;
create trigger trg_announcement_notify after insert on announcements for each row execute function notify_announcement();

create function notify_project_done() returns trigger language plpgsql security definer set search_path = public as $$ begin
  if new.status = 'completed' and old.status <> 'completed' then
    insert into notifications (recipient_id, type, title, entity_type, entity_id)
      select r, 'project_completed', 'Project completed: ' || new.name, 'project', new.id
      from (select profile_id as r from project_members where project_id = new.id union select id from profiles where role = 'ceo') s;
  end if; return new; end $$;
create trigger trg_project_done after update on projects for each row execute function notify_project_done();

-- Called by clients on load: one overdue notification per task per day.
create function notify_overdue() returns void language plpgsql security definer set search_path = public as $$ begin
  insert into notifications (recipient_id, type, title, entity_type, entity_id)
    select r, 'task_overdue', 'Overdue: ' || t.title, 'task', t.id
    from tasks t, lateral (select t.assignee_id as r union select id from profiles where role = 'ceo' and is_active) s
    where t.status not in ('completed','cancelled') and t.due_date < current_date and r is not null
      and not exists (select 1 from notifications n where n.recipient_id = r and n.type = 'task_overdue' and n.entity_id = t.id and n.created_at::date = current_date);
end $$;

do $$ declare t text; begin
  foreach t in array array['task_comments','projects','project_members','profiles'] loop
    begin execute format('alter publication supabase_realtime add table %I', t); exception when duplicate_object then null; end;
  end loop; end $$;
