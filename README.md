# RUDO - Classic Ludo

A classic 4-player Ludo game built with React, Vite, Tailwind CSS v4 and Supabase.

- **vs Computer** and **Pass & Play** work fully offline (the app can be installed on a phone).
- **Play Online** with friends: rooms with invite codes, bots, chat, and the server checks every move.
- **Top 100** leaderboard, Google / email sign-in, an Admin Panel for the music, and 12 themes
  (the default, "Living Elements", has walking character pieces).

## Run it

```bash
npm install
npm run dev
```

Online play, sign-in, music and the Top 100 need Supabase. Create a `.env` file next to `package.json`:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

Without it, vs Computer and Pass & Play still work.

## Supabase setup (once)

In the Supabase dashboard, **SQL Editor**, run these files in this order:

1. `supabase/schema.sql` - rooms, moves and chat
2. `supabase/music.sql` - music table and the `music` storage bucket
3. `supabase/rules.sql` - server-side game rules and the Top 100

Then, in **Authentication**:

- **Sign In / Providers**: turn on **Anonymous sign-ins** (guests play online with a hidden account),
  **Email**, and **Google** (with your Google Cloud OAuth client ID and secret).
- **Database > Publications** (or Replication): make sure `rooms`, `game_moves` and `messages` are in
  `supabase_realtime`. `schema.sql` already tries to add them.

## Publishing checklist

1. **Build**: `npm run build` creates the `dist` folder. Host it on any static host
   (Netlify, Vercel, Cloudflare Pages...). Publish it at the **root of a domain**
   (`https://rudo.example.com/`), not in a sub-folder: the offline mode and the app icons expect `/`.
2. **Environment variables**: if your host builds the app (for example from GitHub), add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's settings. The `.env` file is often not uploaded.
   The anon key is meant to be public; never put the `service_role` key in the app.
3. **Supabase URLs**: Authentication > **URL Configuration**:

   - **Site URL**: your published address, for example `https://rudo.example.com`
   - **Redirect URLs**: add the same address (keep your StackBlitz / localhost address too if you still test there).

   Without this, Google sign-in, email confirmation and "forgot password" links send people back to the wrong site.

4. **Google sign-in**: in Google Cloud, the OAuth client's **Authorized redirect URI** must be
   `https://YOUR-PROJECT.supabase.co/auth/v1/callback` (the Supabase callback, not your site).
5. **Email**: the built-in Supabase email sender is only for testing and allows very few emails per hour.
   For real players, set up your own SMTP server in Authentication > **Emails**.
6. **Test on a phone** after publishing: install it (Add to Home Screen), play offline,
   play one online game with a friend, and sign in with Google.

## Updating the app later

Visitors get new versions automatically. If you change `public/sw.js`, raise its `VERSION`
(`rudo-v2` -> `rudo-v3`) so phones replace the saved offline copy.

## Project layout

```
public/            icons, manifest, service worker (offline mode)
src/screens/       Home, Game, Online lobby + match, Settings, Top 100, Admin
src/components/    Board, Dice, CharacterToken (walking figures), MusicPlayer, chat, sign-in...
src/game/          rules (logic.js), computer player (ai.js), themes, sounds
src/hooks/         settings, local game, online game sync
supabase/          the SQL to run in your Supabase project
```
