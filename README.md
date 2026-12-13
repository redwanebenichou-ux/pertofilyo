# Redouane Benichou — Red1 Studio Portfolio

A complete, multi-page personal portfolio (AR/FR/EN, RTL support, dark/light mode) with a private Supabase-powered admin dashboard.

## What's included

- Public pages: `index.html`, `about.html`, `projects.html`, `project.html` (detail), `services.html`, `technologies.html`, `studio.html`, `experience.html`, `contact.html`
- Private admin: `admin/index.html` (discreet footer link; protected by Supabase Auth + RLS)
- Supabase setup SQL: `supabase/setup.sql`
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
  supabase/setup.sql               # paste into Supabase SQL Editor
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
