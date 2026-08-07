# Watchlist

A movie/TV watchlist that pulls details from OMDb and stores your list in Supabase. Plain HTML/CSS/JS — no build step, no npm install required.

```
index.html          entry point
css/style.css        all styles
js/config.js          Supabase URL + anon key (fill in below)
js/supabaseClient.js  Supabase reads/writes
js/omdb.js            OMDb fetch logic
js/filters.js         filtering + sorting
js/render.js          DOM rendering
js/main.js            state + event wiring
supabase/schema.sql    table setup + your 108 seeded titles
```

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign up (free tier is enough).
2. Click **New project**. Pick any name/region, set a database password (you won't need it again — the app uses the API key, not this password).
3. Once the project finishes provisioning, open **SQL Editor** in the left sidebar, click **New query**, paste in the entire contents of [supabase/schema.sql](supabase/schema.sql), and click **Run**. This creates the `movies` and `settings` tables and loads your existing 108 titles.
4. Open **Project Settings -> API**. Copy the **Project URL** and the **anon public** key.

## 2. Connect the app to Supabase

Open [js/config.js](js/config.js) and paste in the two values from step 1.4:

```js
export const SUPABASE_URL = 'https://xxxxxxxx.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJ...';
```

This key is meant to be public (it ships in the browser bundle) — your data is protected by the Row Level Security policies in `schema.sql`, not by keeping this key secret. Note those policies currently allow anyone with your URL to read/write the list (there's no login screen), which is fine for a personal, unlisted app. If you ever want a login gate, that's a follow-up (Supabase Auth).

## 3. Try it locally (optional)

No build step needed — any static file server works:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173`. Click **Settings**, paste an OMDb API key (free at [omdbapi.com/apikey.aspx](https://www.omdbapi.com/apikey.aspx) — check your email to activate it), then **Fetch movie data**.

## 4. Push to GitHub

```bash
git init
git add .
git commit -m "Watchlist app with Supabase backend"
```

Create a new empty repo at [github.com/new](https://github.com/new) (don't initialize it with a README), then:

```bash
git remote add origin <your-repo-url>
git branch -M main
git push -u origin main
```

## 5. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com), sign up with your GitHub account.
2. Click **Add New -> Project**, select your watchlist repo, and click **Deploy**. No configuration needed — Vercel serves it as a static site automatically.
3. Once deployed, Vercel gives you a URL like `watchlist-yourname.vercel.app`. Open it on your iPhone (Safari -> share icon -> **Add to Home Screen** for an app-like icon).

Any time you `git push` to `main`, Vercel redeploys automatically.

## Notes

- `js/config.js` is checked into git with your real Supabase URL/anon key in it — that's intentional (see step 2), not a leak.
- Your OMDb API key is stored in the `settings` table in Supabase, so it's shared across every device that opens the app.
- The "Original order" sort uses each row's `position` column; new titles you add get a position before the lowest existing one, so they show up first, matching the original app's behavior.
