# Room Signal

Mobile-first, event-scoped networking over the web that recommends who to meet, opens a private conversation, and records introductions that happened in person.

## What is implemented

- Next.js 16 App Router and TypeScript
- Installable PWA manifest, icons, safe-area support, and offline shell
- Persistent anonymous Supabase sessions with optional email account claiming
- QR-compatible join route at `/join/[code]`
- Four mobile surfaces: Signal, People, Messages, You
- Realtime-ready private direct messaging with optimistic UI
- Live room-member, match, conversation, and message loading when Supabase is configured
- Credential-free demo adapter for local visual development
- Postgres schema with RLS, hot-path indexes, private Broadcast authorization, blocking, reporting, retention metadata, and transactional conversation creation

## Run locally

```bash
npm install
npm run dev
```

Without environment variables the app clearly runs in `demo` mode and stores a device identifier locally.

## Connect Supabase

1. Create a Supabase project in the region nearest the first events.
2. Apply `supabase/migrations/202607130001_initial_schema.sql` with the Supabase CLI or SQL editor.
3. In Authentication settings, enable anonymous sign-ins and manual identity linking.
4. Enable CAPTCHA/Turnstile for anonymous sign-in abuse protection.
5. Copy `.env.example` to `.env.local` and enter the project URL and publishable key.
6. Create a permanent host account, then seed an event using the SQL comment at the end of the migration.
7. Restart the app and open `/join/ROSARIO-26` (or your event code).

Never expose the Supabase service-role key to the browser or prefix it with `NEXT_PUBLIC_`.

## Deploy on Vercel

1. Push this directory to a Git repository.
2. Import it as a Next.js project in Vercel.
3. Add the three variables from `.env.example` to Production and Preview environments.
4. Set `NEXT_PUBLIC_SITE_URL` to the production HTTPS origin.
5. Add the production origin and `/auth/**` callback paths to the Supabase redirect allow list.
6. Deploy, then test anonymous join, email claiming, two-device messaging, block/report, and event expiration using real phones.

## Production checks before the first public event

- Add a scheduled cleanup job for anonymous users and expired event data.
- Configure email templates and a custom SMTP provider.
- Add host-only event creation and moderation screens.
- Add delivery monitoring and alerting for Realtime connection failures.
- Load-test the expected concurrent attendance, especially Presence event rates.
- Publish privacy, deletion, acceptable-use, and organizer data-processing terms.

## Commands

```bash
npm run lint
npm run build
npm start
```

Both lint and the production build pass in the current workspace.
