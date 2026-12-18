# Oakwood Hair Appointments

A simple website for requesting hair appointments at the nursing home. Nurses (or residents themselves) fill in one short form; the visiting stylist logs in, sees every request and marks each one done.

- **Large, high-contrast design.** Big text (Atkinson Hyperlegible, a typeface made for low vision), big buttons, a **Text size** switch on every page, and clear error messages that move the cursor to whatever needs fixing.
- **Two passwords, no accounts.**
  - The **site password** opens the site. Anyone who has it can request appointments, but **can't see any requests**. After sending one, they see what they sent on the "Request sent!" page (only in that browser, for 15 minutes).
  - The **staff password** turns on *staff mode*, which shows the request list, with **Mark as done**, **Undo** and **Delete** buttons. Mark as done and Delete open a pop-up that asks for the stylist's initials first. Stylists can log in from the "Stylist or staff? Log in here" link at the bottom of the page, or type the staff password on the first screen to do both steps at once.
  - Staff mode turns itself off after 12 hours (in case it's left on at a shared tablet). The site password is remembered on a device for 90 days.
  - Changing either password signs everyone out of that level.

## What a request asks for

1. Resident's name
2. Service(s): Haircut, Wash & Set, Shampoo & Blow Dry, Color, Perm, Beard Trim, Other
3. Hall
4. Week (optional): "Any week", or one of the next 6 Monday–Friday weeks
5. Repeat (optional): Just once, every week, every 2 weeks, every 4 weeks, or every 6 weeks
6. Notes (optional)

Waiting requests are grouped by week (soonest first, "Any week" last). A week that has already passed gets a yellow warning. The list refreshes by itself every minute.

## Searching

The **Search** box above the Waiting / Done tabs filters both lists as you type. The tab counts show how many match.

- **Name, service or hall:** every word must match, so `mary color` finds Mary's color appointments. Capitals and accents don't matter.
- **A date:** `12/21`, `Dec 21`, `December 21, 2026` or `2026-12-21` finds requests for the week that date falls in, plus anything requested or finished that day. With no year, it picks the closest one (in December, `1/4` means next January).
- **Words for weeks:** `this week`, `next week`, `any week`, or a month name like `january`.

The search stays in the page address, so it survives the auto-refresh and switching tabs. **Clear** empties it.

## Stylist initials and deleted requests

- **Mark as done** and **Delete** both open a pop-up asking for the stylist's initials (1–4 letters; "a.d." is saved as "AD").
- Finished requests show who finished them, for example "Done Wed, Dec 16 at 2:30 PM by AD". Undo clears the initials.
- **Deleted requests aren't erased.** They disappear from the site for everyone, but stay in the database with who deleted them and when (the `deleted_by` and `deleted_at` columns). You can see them in Supabase's Table Editor.
- To remove one for good, delete the row in Supabase.

## Repeating requests

Only one copy of a repeating request is ever on the list, so the list never fills up with future weeks.

- When the stylist marks it **done**, the next one is added automatically, with the same resident, services, hall and notes.
- The next one is placed N weeks after **whichever is later**: the week it was requested for, or the week it was actually done. A late visit doesn't leave the next one already overdue, and an early visit doesn't put the next one in the same week.
- In staff mode, each repeating request says which week the next one will land in before you mark it done.
- **Undo** on a finished repeat also removes the copy it added, as long as that copy is still waiting.
- **Stop repeating** (staff only) keeps the current request but adds no more. **Delete** removes it, which also ends the series.

## Run it on your computer

```bash
npm install
cp .env.example .env.local   # then edit the passwords in .env.local
npm run dev
```

Open http://localhost:3000.

## Settings (`.env.local`, or your host's environment variables)

| Variable | Needed? | What it does |
| --- | --- | --- |
| `SITE_PASSWORD` | Yes | Opens the site. If it's missing, the site stays locked. |
| `STAFF_PASSWORD` | Yes | Turns on staff mode. Use a different password from the site one. |
| `SESSION_SECRET` | Recommended | Long random string that signs login cookies. Make one with `openssl rand -base64 32`. |
| `DATABASE_URL` | For hosting | The Supabase connection string (see below). Without it, requests are saved to `data/hair-requests.json` on the computer running the app. |
| `TIME_ZONE` | No | Defaults to `America/Chicago` (Central time). Decides what "this week" means. |

## Where requests are saved

Requests live in the Supabase project **Oakwood TC Salon** (ref `wvqfxkkpxxhxxegqryld`), in the `hair_requests` table. The table is already created there, from [`supabase/migrations/`](supabase/migrations/).

- Only the website's server can use the table. Row level security is on, and the public API roles (`anon`, `authenticated`) have no access, so the project's public key can't read resident names.
- The database itself refuses bad data. For example, a week that doesn't start on a Monday is rejected, and a finished request can only add one repeat.

**To connect the site to it**, set `DATABASE_URL`:

1. In the Supabase dashboard, open the project and click **Connect**.
2. Choose **Transaction pooler** (port 6543) and copy the URI.
3. Replace `[YOUR-PASSWORD]` with the database password. If you don't know it, reset it under **Project Settings → Database**.
4. Paste it as `DATABASE_URL` in `.env.local` (and in Vercel's environment variables), then restart `npm run dev`.

Without `DATABASE_URL`, requests are saved to `data/hair-requests.json` instead. That's fine for trying things out; delete the file to start fresh.

Any other Postgres works too: run the SQL files in `supabase/migrations/` on it first, oldest first.

## Putting it online (Vercel)

1. Push this folder to a GitHub repository and import it in Vercel.
2. Copy the Supabase connection string (see "Where requests are saved").
3. In the Vercel project's **Settings → Environment Variables**, add `SITE_PASSWORD`, `STAFF_PASSWORD`, `SESSION_SECRET` and `DATABASE_URL`.
4. Deploy. Vercel can't keep files between visits, so `DATABASE_URL` is required there.

## Changing services, the site name, and more

Everything most people will want to change is in [`src/lib/config.ts`](src/lib/config.ts): the site name, the list of services, the repeat choices, the time zone, how many weeks to offer, and how long logins last.

## How it's built

Next.js 16 (App Router) with Tailwind CSS 4.

| File | Purpose |
| --- | --- |
| `src/proxy.ts` | Sends anyone without the site password to `/login`. |
| `src/lib/auth.ts`, `src/lib/tokens.ts` | Signed, expiring login cookies for the two passwords. |
| `src/app/actions.ts` | Server Actions: log in, send a request, mark done / undo / delete. Each one checks the passwords again on its own. |
| `src/lib/store/` | Saves requests to Supabase (Postgres) or to a local JSON file. |
| `src/lib/recurrence.ts` | The repeat rules: when the next copy is due and what it copies. |
| `src/lib/search.ts` | Search matching, including reading dates like "12/21" or "Dec 21". |
| `supabase/migrations/` | The database table and its changes, as SQL, in order. |
| `src/components/initials-dialog.tsx` | The pop-up that asks for the stylist's initials. |
| `src/lib/weeks.ts` | Monday–Friday week math in the facility's time zone. |
| `src/app/page.tsx` | Request list with Waiting / Done tabs (staff mode only; everyone else sees just the booking button). |
| `src/app/book/` | The booking form and the "Request sent!" page. |
