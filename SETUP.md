# hellostranger — setup without installing anything locally

This is the first deployable starter project. You can do the setup from a browser using GitHub, Supabase and Vercel.

## 1. Create the Supabase backend
1. Create a project at https://supabase.com/dashboard
2. Open Authentication → Sign In / Providers (or Sign In Methods) and enable **Anonymous Sign-Ins**.
3. Open SQL Editor → New query.
4. Paste all of `supabase/schema.sql` and run it.
5. Open Project Settings → API. Copy the Project URL and the anon/public key.

## 2. Put the project on GitHub (browser only)
1. Create a GitHub account at https://github.com if needed.
2. Create a new repository named `hellostranger`.
3. Extract this ZIP on your phone/computer.
4. In the repository, use Add file → Upload files and upload the project files/folders. Commit changes.

## 3. Deploy on Vercel
1. Open https://vercel.com/new and import your `hellostranger` GitHub repository.
2. Add these Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon/public key
3. Click Deploy. Vercel will give you a live `*.vercel.app` URL.

## 4. Important MVP limitation
The first version includes the landing page, chat UI, anonymous Supabase session, database schema, message realtime subscription, report submission, and a database matchmaking RPC.

For a production-ready public launch, add:
- A server-side queue polling/realtime notification flow so a waiting browser learns when it has been matched. The initial starter returns “waiting” but does not yet subscribe to a match event.
- Transaction-safe matchmaking with a dedicated advisory lock or queue-lock strategy and automated concurrency tests.
- Server-side report review/admin tooling, rate limits, CAPTCHA/anti-bot controls, abuse monitoring and retention/deletion rules.
- Stronger room lifecycle handling, heartbeat/presence and stale-room cleanup.
- 18+ age gate and clear privacy/community policies.

Do not put a Supabase service-role key in browser environment variables. Only the anon/public key belongs in `NEXT_PUBLIC_...`.

## 5. Test
Open your Vercel URL on two separate browsers/devices. Anonymous chat sessions should be distinct. Use the chat page to test session setup and message flow after matching is completed.
