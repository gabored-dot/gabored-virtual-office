# Gabored Virtual Office

A browser-based 3D office (Three.js) whose people, desks and activity come from **real team records** in Supabase: tasks, projects, work sessions, chat, notifications and performance.
Without Supabase configured it runs a clearly bannered **demo** with scripted sample activity.

Tagline: Build · Ship · Grow

## What you get
Virtual office (orbit, zoom, pan, room focus, click-to-follow) · Dashboard · Tasks (assign, progress, submit, approve, comments, files) · Projects · Team · Performance (measured metrics + manual CEO evaluations, kept separate) · Messages (direct + project chats, attachments) · Notifications · Settings (privacy, password, 3D quality).

## 1. Run it on your computer (demo mode, 2 minutes)
1. Install **Node.js 18+** (nodejs.org) and open the project folder in VS Code.
2. In the terminal: `npm install` then `npm run dev`.
3. Open http://localhost:5173. You will see the demo office (banner says DEMO).

## 2. Set up Supabase (live mode)
You said you already have a project. In it:

**a) Create the database.** Dashboard → SQL Editor → run these files **in order** (paste each, press Run):
1. `supabase/migrations/0001_schema.sql`
2. `supabase/migrations/0002_decisions.sql`
3. `supabase/migrations/0003_live.sql`

**b) Lock down sign-ups (important).** Authentication → Providers → Email → turn **off** "Allow new users to sign up". Only the CEO creates accounts. (Even if someone did sign up, row-level security hides company data from accounts that have no team profile.)

**c) Create the three accounts.** Authentication → Users → Add user → enter email + password, tick **Auto Confirm User**. Do this for Gab, Tintin and Snikie.

**d) Create their profiles.** Open `supabase/seed_team.sql`, replace the three placeholder emails with the real ones, and run it in the SQL Editor. Gab becomes the CEO/admin.

**e) (Optional) "Add employee" button.** Lets the CEO create accounts from inside the app.
`npm i -g supabase`, then `supabase login`, `supabase link --project-ref YOUR_REF`, `supabase functions deploy invite-employee`. Without this you can always add people via steps c and d.

**f) Connect the app.** Copy `.env.example` to `.env` and fill in Project URL and the **anon public** key (Project Settings → API). **Never** use the service_role key in this file.
Run `npm run dev` again and sign in with Gab's account.

## 3. How it behaves (rules built in)
- Avatars sit and type **only** after the person presses **Start working** in "My status" (or you start a task via the status flow). Being online alone shows them as Available.
- Breaks, games, court, walks and meetings are explicit buttons, recorded as self-reported.
- Employees can hide their live activity in Settings; then everyone (including the CEO) sees only "Available".
- Tasks are visible to the assignee, the CEO and project members. Performance numbers are visible to the owner and the CEO. CEO evaluations are visible to the CEO only.
- Employees can set status to in progress / under review / on hold, update progress and blockers, and submit for review. Only the CEO approves (completes) or cancels.
- Team works 24 hours: there are no working-hours rules; "overdue" is based on due dates only.

## 4. Deploy (free) with Cloudflare Pages, private GitHub repo
1. Create a **private** GitHub repo and push this folder (`.env` is git-ignored, so keys are not pushed).
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → choose the repo.
3. Build command `npm run build`, output directory `dist`.
4. Settings → Environment variables: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Deploy. You get `https://<name>.pages.dev`. Share that link with the team.
6. Supabase → Authentication → URL Configuration: set Site URL to your `pages.dev` address.

## 5. Testing
`npm run build` must pass. `tests/` has a smoke test using a fake Supabase client (`python3 tests/smoke.py` after `VITE_SUPABASE_URL=http://fake.local VITE_SUPABASE_ANON_KEY=x VITE_TEST=1 npx vite build --outDir dist-test`; needs `pip install playwright`). It checks that every page renders; it does **not** test your database. After setup, try these by hand: sign in as an employee and confirm you cannot see other people's tasks, cannot approve a task and cannot open the Team edit buttons.

## Troubleshooting
- Blank "Sign in" loop: wrong URL/anon key in `.env`, or restart `npm run dev` after editing it.
- "No profile yet": step d was not run for that email.
- Messages/attachments fail: confirm migrations 0002 and 0003 ran (storage buckets and chat functions).
- Everyone appears offline: Supabase Realtime must be enabled for the project (default on).
- Free Supabase projects pause after a week of inactivity; click Restore in the dashboard.

## Structure
`src/config` rooms, anchors, looks · `src/scene` Three.js · `src/engine` records→avatar behavior · `src/data` Supabase client + API (live) and `demo/` (demo only) · `src/ui` pages · `supabase/` migrations, seed, edge function · `tests/` smoke test.
