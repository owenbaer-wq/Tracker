# Tracker

A personal tracker for iPhone: tasks, gym, mornings and nights. Plain HTML and JavaScript, no build step.

- `index.html`: the whole app
- `cloud.js`: copies entries to Supabase. The phone is always saved first, and the newest edit wins.
- `config.js`: the Supabase address and publishable key. Both are safe to be public.
- `supabase.sql`: the one table it uses. Each signed-in person can only reach their own rows.
- `sw.js`: lets it open offline. Online, it picks up new files by itself.

**Never add to this repo:** the Supabase secret key, the database password, or `my-guy.png`. The site is public.

## On the iPhone
Open the site in Safari, tap Share, then Add to Home Screen. In the app, tap the gear, sign in, and load `my-guy.png`.
