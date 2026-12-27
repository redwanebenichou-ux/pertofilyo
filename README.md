# Redouane Benichou — Red1 Studio Portfolio

A complete, multi-page personal portfolio (AR/FR/EN, RTL support, dark/light mode) with a private Supabase-powered admin dashboard.

## What's included

- Public pages: `index.html`, `about.html`, `projects.html`, `project.html` (detail), `services.html`, `technologies.html`, `studio.html`, `experience.html`, `contact.html`
- Private admin: `admin/index.html` (discreet footer link; protected by Supabase Auth + RLS)
- Supabase setup SQL: `supabase/setup.sql` (fresh installs; existing databases run the `supabase/upgrade-*.sql` files in the order documented under “Client workspace” below)
- Local fallback content: `js/data.js` (used when Supabase is not configured)

## 1) Run locally

Use a local static server (recommended, because the site loads JS modules and fetches data).

**Option A — Python (if installed):**
```bash
python -m http.server 5500
```
Then open: `http://localhost:5500/`

**Option B — VS Code:** install the “Live Server” extension and open `index.html`.

> Opening files by double-click may work in some browsers, but a local server is the reliable way.

## 2) Connect Supabase (database + admin + messages)

### Step A — Create project & run SQL
1. Create a project at https://supabase.com
2. Open **SQL Editor** → **New query**
3. Paste the full contents of `supabase/setup.sql` and click **Run**

This creates:
- tables: `settings`, `site_content`, `projects`, `services`, `technologies`, `experiences`, `messages`
- RLS policies (public can read published content; only authenticated admin can manage; anyone can submit a contact message)
- a public Storage bucket named `portfolio` for image uploads

### Step B — Create your admin user
1. In Supabase go to **Authentication → Users → Add user**
2. Create a user with your email + password (this is your admin login)

### Step C — Add your keys to the project
Open `js/config.js` and fill:
```js
window.SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
window.SUPABASE_ANON_KEY = "YOUR_PUBLIC_ANON_KEY";
```
You can find these in Supabase: **Project Settings → API** (use the *Project URL* and *anon/public* key).

### Step D — Use the admin
- Open: `http://localhost:5500/admin/` (or your deployed `/admin/` URL)
- Sign in with the admin user you created
- From there you can edit settings (accent color, socials, about), add projects/services/tech/experience, upload images, and read contact messages

## 3) How the contact form works

- The contact form saves messages into the Supabase `messages` table.
- You can read/reply/delete them from the **Messages** tab in the admin.
- WhatsApp button also lets clients contact you directly.

## 4) Admin privacy note (important)

- The admin page has only a discreet footer link and includes `noindex`.
- **Real security** comes from Supabase Auth + Row Level Security (RLS): only authenticated users can read/manage admin data.
- For stronger “only me” access, you can also protect `/admin` at the hosting level (e.g. Netlify/Vercel access control or a separate protected deployment). The in-app auth/RLS is the main protection.

## 5) Customize

- **Default content (fallback):** `js/data.js`
- **Translations / UI strings:** `js/i18n.js`
- **Colors & theme:** `css/base.css` (also changeable from admin via `accent_color`)
- **Logo:** replace `assets/images/logo.png` (or upload via admin)

## 6) Deploy (Vercel / Netlify)

This is a static site (no build step).

- **Netlify:** drag-and-drop the folder, or connect the repo. Publish directory = project root.
- **Vercel:** import the project as a static site/framework “Other”. Output = project root.

After deploy:
- Make sure `js/config.js` contains your Supabase URL + anon key.
- Access admin at `https://your-domain.com/admin/`

## Project structure

```text
/
  index.html ... contact.html      # public pages
  admin/                           # private admin (not linked publicly)
  assets/images/logo.png
  css/                             # base/layout/components/rtl
  js/                              # config, data, supabase, i18n, main, page scripts
  supabase/setup.sql               # paste into Supabase SQL Editor (fresh install)
  supabase/upgrade-*.sql           # existing-database migrations, in documented order
  supabase/functions/client-files/ # optional private-files Edge Function
``` 

## Notes

- Arabic is fully RTL when selected; language defaults to the visitor’s browser language.
- The 5 sample projects are examples — manage real projects from the admin.
- Built with plain HTML/CSS/JS so it can be extended later (PWA/app/AI assistant). 

## Redesign notes (editorial homepage)

- Homepage, all-projects, project detail, designs, technologies, services, and experience pages use the editorial Red1 design while remaining data-driven from Supabase with `js/data.js` fallback.
- Project fields `download_url` and `video_url`, plus settings `cv_url`, are editable in the admin. For an existing Supabase database, run the idempotent migration lines at the end of the table section in `supabase/setup.sql` (or the whole file) in the SQL Editor:
  `alter table public.settings add column if not exists cv_url text default '';`
  `alter table public.projects add column if not exists download_url text default '';`
  `alter table public.projects add column if not exists video_url text default '';`
- Until that migration runs, admin saves gracefully retry without the new fields; existing content keeps working.

## Simple client portal (portal links, PINs, private files)

The client tracking link is a deliberately simple, mobile-first portal with
only four sections: project information, project stages, the latest developer
update, and invoices with total/paid/remaining and PDF printing. Clients never
read tables directly — the page uses the token(+PIN)-gated, read-only
`get_client_portal(p_token, p_pin)` RPC, whose payload contains only those
four sections for the token's project. The earlier comprehensive workspace
tables and admin tools are preserved in the database/admin, but they are not
requested or rendered by the simplified client page. All workspace tables
remain admin-only under RLS (`is_admin()`).

### Database migration order (exact)

**Existing database** — back up first (Supabase dashboard → Database →
Backups, or `pg_dump`), then run these files in the SQL Editor **in this
exact order**, each one once (all are idempotent and safe to re-run):

1. `supabase/upgrade-portfolio-v2.sql`
2. `supabase/upgrade-tracking.sql`
3. `supabase/upgrade-admin-hardening.sql`
   (seed `admin_users` first if it aborts, and disable public sign-up in
   Authentication settings afterwards)
4. `supabase/upgrade-client-workspace.sql`
5. `supabase/upgrade-simple-client-portal.sql` — **last**

Do **not** re-run `upgrade-tracking.sql` or `upgrade-admin-hardening.sql`
after step 5: they would restore the older token-only legacy RPCs and the
one-active-link-per-project index that the workspace intentionally replaces.
Do not re-run `upgrade-projects.sql` after the hardening step either.

**Fresh install** — run `supabase/setup.sql` only. It already contains the
client-workspace and simple-client-portal sections at the end, so do not run
the upgrade files afterwards.
After creating your admin user, seed the allowlist and disable public
sign-up so only you are admin:

```sql
insert into public.admin_users (email) values ('YOUR_ADMIN_EMAIL')
on conflict do nothing;
```

### Portal links: roles and PINs

Each project can have several active portal links (`portal_tokens`), each
with a `label` and a `role`:

- `owner` — full workspace, including formal decisions (approvals, task
  submissions, quote/change decisions, meeting responses, delivery
  checklist/confirmation, review, file registration).
- `viewer` — read everything; can comment (feedback, change requests,
  support, messages) but cannot make formal decisions.
- `finance` — core project + invoices/installments/payment proofs,
  notifications, message read markers and downloads only. Approvals, tasks,
  feedback, change requests, quotes, meetings, delivery items, support and
  the review are returned empty.

A link may also have a PIN. Only its hash is stored:
`pin_hash = sha256_hex('red1-pin:' || pin)` (the admin UI computes this;
never store the plain PIN). When a PIN is set, the workspace RPCs return
`{"pin_required": true, "locked_until": ...}` until the correct PIN is
supplied; 5 wrong attempts lock PIN entry for 15 minutes.

Legacy behavior: `get_client_project`, `post_client_message` and
`confirm_project_delivery` keep working for owner/viewer links **without**
a PIN. Once a PIN is set — and for finance links — those token-only RPCs
refuse, so a leaked link alone cannot bypass the PIN or the role rules;
the client must use the workspace RPCs.

### Private files (optional Edge Function)

The migration creates a **private** Storage bucket `client-private`
(10 MiB limit, MIME allowlist, no anon policies; the allowlisted admin can
manage objects directly). Clients can only reach it through short-lived
signed URLs issued by the optional Edge Function in
`supabase/functions/client-files/index.ts`, which re-validates the portal
token + PIN server-side before signing. Upload paths are scoped to
`<project_id>/<token_id>/...` and downloads must stay inside
`<project_id>/`, so one client's link cannot reach another project's files.

Deploy it with the Supabase CLI (one time):

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy client-files --no-verify-jwt
```

`--no-verify-jwt` is intentional: clients authenticate with their portal
token + PIN inside the function, not with a Supabase Auth JWT.
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected into Edge
Functions automatically — never commit them, never put the service-role key
in `js/config.js` or any browser code. Optional hardening: restrict CORS to
your site origin:

```bash
supabase secrets set CLIENT_FILES_ALLOWED_ORIGIN=https://your-domain.com
```

Verify in the dashboard: Storage → `client-private` shows as **private**,
and there are no anon policies on it.

**Fallback without the Edge Function:** the workspace still works fully —
files can be shared as external http(s) URLs (or the public `portfolio`
bucket for non-sensitive images) and registered with the `file_register`
action. Only signed private upload/download is unavailable. Never put
sensitive client documents in the public `portfolio` bucket.

### Quick verification after migrating

```sql
-- Workspace tables exist and are RLS-protected
select tablename, rowsecurity from pg_tables
where schemaname = 'public' and tablename in
  ('client_approvals','client_tasks','feedback_comments','change_requests',
   'client_notifications','meetings','quotes','payment_installments',
   'payment_proofs','delivery_items','support_tickets','support_messages',
   'portal_audit_events','satisfaction_reviews');

-- Private bucket really is private
select id, public from storage.buckets where id = 'client-private';

-- Invalid link -> null; PIN link without PIN -> {"pin_required": true, ...}
select public.get_client_workspace('not-a-real-token-0000000000', '');
```
