# hellostranger

A Next.js starter for an anonymous, text-only chat concept.

## Important
This is a **visual starter/demo**, not a working random-chat service. Stranger matching, participant authentication, message authorization, reporting workflow, rate limits, moderation, and abuse prevention must be implemented and security-reviewed before public launch.

## Browser-based setup
1. Create a GitHub repository.
2. Upload the project files while preserving the folder structure shown below.
3. Import the repository into Vercel.
4. Add environment variables only after creating a Supabase project:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## File structure
- `app/` — pages and styling
- `lib/` — Supabase client
- `supabase/` — starter SQL schema

## Local development
Requires Node.js. Run `npm install` and `npm run dev`.
