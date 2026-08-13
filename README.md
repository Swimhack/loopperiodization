# LoopPeriodization

The public website and first-party content management system for
[loopperiodization.com](https://loopperiodization.com).

## Local development

```sh
npm install
npm run dev
```

The Vite development server listens on `127.0.0.1:8080`. Public pages render
the checked-in defaults unless `/content.json` is present.

To exercise `/admin` and the contact form against a local API:

```sh
cd server
cp .env.example .env   # then fill in
npm install
npm start
```

Point `VITE_API_BASE_URL` at `http://127.0.0.1:3106/api` if the frontend and
API are not same-origin.

## Content management

The administrator interface is at `/admin`. Published content is a static
file written at publish time. Drafts, revisions, media uploads, and
publishing go through the API, which authenticates with an `HttpOnly` cookie
and authorizes against `cms_admins`.

See `docs/local-postgres-cms-plan.md` for the design and `docs/cms.md` for
the deployment runbook.

## Commands

```sh
npm run dev        # local development
npm run build      # production build
npm run lint       # ESLint
npm test           # unit and schema tests
cd server && npm test
```

## Stack

Vite, React, TypeScript, Tailwind CSS, shadcn/ui, Node, and PostgreSQL 16.
