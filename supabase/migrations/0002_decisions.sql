-- Decisions from the Phase 0 Q&A: AI slot, status privacy, own-metrics only, file storage.
alter table profiles add column is_ai boolean not null default false;
alter table profiles add column show_activity boolean not null default true; -- employee may hide their live activity; CEO sees what they see
alter table profiles add constraint ai_is_employee check (not is_ai or role = 'employee');

-- AI assistant must never author or approve task work.
create function block_ai_authors() returns trigger language plpgsql as $$ begin
  if exists (select 1 from profiles where id = new.created_by and is_ai) then raise exception 'AI profiles cannot create tasks'; end if; return new; end $$;
create trigger trg_tasks_no_ai before insert on tasks for each row execute function block_ai_authors();

-- Metrics: owner and CEO only, humans only, measured data only.
drop view v_employee_metrics;
create view v_employee_metrics with (security_invoker = true) as
select p.id as profile_id, p.display_name,
  count(t.*) as assigned,
  count(t.*) filter (where t.status = 'completed') as completed,
  count(t.*) filter (where t.status in ('pending','in_progress','under_review','on_hold')) as open,
  count(t.*) filter (where t.status not in ('completed','cancelled') and t.due_date < current_date) as overdue,
  avg(extract(epoch from (t.completed_at - t.created_at)) / 3600) filter (where t.status = 'completed') as avg_completion_hours
from profiles p left join tasks t on t.assignee_id = p.id
where not p.is_ai and (p.id = auth.uid() or is_ceo())
group by p.id, p.display_name;

-- Storage (chat + task attachments private; avatars public read). Path convention: <conversation_id|task_id|user_id>/<file>
insert into storage.buckets (id, name, public) values ('task-attachments','task-attachments',false),('chat-attachments','chat-attachments',false),('avatars','avatars',true) on conflict do nothing;
create policy chat_files_read on storage.objects for select to authenticated using (bucket_id = 'chat-attachments' and is_conv_member(((storage.foldername(name))[1])::uuid));
create policy chat_files_add on storage.objects for insert to authenticated with check (bucket_id = 'chat-attachments' and is_conv_member(((storage.foldername(name))[1])::uuid));
create policy task_files_read on storage.objects for select to authenticated using (bucket_id = 'task-attachments' and can_see_task(((storage.foldername(name))[1])::uuid));
create policy task_files_add on storage.objects for insert to authenticated with check (bucket_id = 'task-attachments' and can_see_task(((storage.foldername(name))[1])::uuid));
create policy avatar_read on storage.objects for select using (bucket_id = 'avatars');
create policy avatar_write on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatar_update on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
