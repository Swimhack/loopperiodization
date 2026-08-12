# LoopPeriodization

The public website and first-party content management system for
[loopperiodization.com](https://loopperiodization.com).

## Local development

```sh
npm install
npm run dev
```

The Vite development server listens on `127.0.0.1:8080`.

## Content management

The administrator interface is available at `/admin`. Published content is
public; drafts, revisions, media uploads, and publishing are protected by
Supabase authentication and a database-backed administrator allowlist.

Apply the migrations in `supabase/migrations` before using the CMS:

```sh
npx supabase db push
```

The checked-in default content is rendered whenever Supabase is unavailable, so
a database outage or an unapplied migration cannot blank the public site.

See `docs/cms.md` for authentication, first deployment, AI editing, and rollback
procedures.

## Commands

```sh
npm run dev        # local development
npm run build      # production build
npm run lint       # ESLint
npm test           # unit and schema tests
```

## Stack

Vite, React, TypeScript, Tailwind CSS, shadcn/ui, and Supabase.
