# Development log

## Rules
Never fake live activity. Demo data lives only in `src/data/demo` and is bannered in the UI. Avatars sit and type only for an explicit work activity (not merely being online). Service-role key never in frontend. Test each phase before the next.

## Done (v1.0)
- Phase 1-2: 3D office, procedural avatars, animated work screens, room focus, follow cam, work/roam demo cycle.
- Phase 3: Supabase client, email/password auth, profile gate, RLS (members only), realtime with reconnect + presence, edge function for creating employees.
- Phase 4: tasks (create/assign/edit, employee progress and blockers, submit, approve/request changes, comments, attachments) and projects (members, progress, archive, project chat).
- Phase 5: office avatars driven only by explicit activity records; My status panel; activity feed; hide-my-activity privacy setting.
- Phase 6: direct and project chat with attachments, task comments, announcements, notifications (assignment, status, comments, blockers, overdue, announcements, project completion).
- Phase 7: measured performance (SQL view, weekly/monthly charts, project contributions) separate from manual CEO evaluations.
- Phase 8 (partial): responsive shell, quality setting, build verified, deploy docs for Cloudflare Pages.

## Known limitations / next
- NOT tested against a real Supabase project (only a fake client smoke test). Run the manual checks in README section 5 first.
- Routing uses door/corridor waypoints, not A* (fine for current layout).
- Two employees in the same department share one desk unless a desk is chosen in Team > Edit (only 4 desks exist).
- Stale "working" state is cleared at next login; presence loss hides the avatar immediately.
- No unread-message badges, no per-person time zones, no rigged GLB characters yet.
- Future AI assistant slot exists (`profiles.is_ai`) but no UI.

## Decisions
- Vite + vanilla ES modules; hash routing planned; `profiles.id = auth.users.id` (no separate employees table).
- Procedural characters for now (open question Q8); can swap to GLB later.
- Activity is visible to all signed-in teammates (Q2, to confirm). Reviews are CEO-only (Q7, to confirm).

## Decisions confirmed (Phase 0 Q&A)
- Tagline: Build · Ship · Grow. Hosting: Cloudflare Pages, private repo, *.pages.dev. Vite. English only. Procedural characters (Tintin female; Gab and Snikie male-presenting).
- 24-hour team: no working-hours logic; overdue uses due dates only. Explicit Start/Stop work sessions.
- Employees may hide/edit self-reported status (`profiles.show_activity`). Tasks: assignee, CEO, project members. Performance: owner and CEO. Employees cannot see CEO evaluations.
- Chat/task attachments in v1 (private buckets). `is_ai` reserved on profiles; AI never authors tasks and is excluded from avatars and metrics (needs its own auth user when added).

## Open items
- Supabase project URL and anon key needed for Phase 3.
- Answers to the Phase 0 questions (tagline overlap, consent/visibility, repo visibility, characters, Supabase project).
- Phase 1 polish: more props and detail, visual review with the owner.
- Phase 2: nav grid + A* (current routing is door/corridor waypoints), real profile data, status indicators.
- Phase 3+: auth, repositories, realtime with reconnect, task/project UI, work-session controls, chat, performance pages, RLS tests, responsive polish.
- Nav items other than Virtual Office are placeholders.
