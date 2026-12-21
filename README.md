# AI Study Mate

AI Study Mate is a multilingual learning platform for institutes, teachers and students. It provides institute-issued access, role-based workspaces, shared learning materials, assessments and an optional AI tutor.

## Product areas

- Platform Admin — platform-level institute and operational controls.
- Institute Owner/Admin — manage members, invitations, academic structure, enrolments, teacher assignments and pilot readiness.
- Teacher — work with assigned classes, publish learning materials and create assessments.
- Student — view published resources, practise, track progress and use AI tutoring when enabled and consented.

Access is invitation-based. Public self-registration is intentionally disabled. Users can belong to more than one institute, with roles scoped to each membership.

## Technology

- Next.js App Router, React and TypeScript
- Supabase Auth, PostgreSQL, Row Level Security and Storage
- Google Gemini API through server-side routes
- Tailwind CSS
- GitHub Actions for lint, typecheck, unit, database and browser E2E checks
- Vercel for Preview and Production deployments

## Local development

Requirements: Node.js 22 or later, npm 10 or later, Docker, and Supabase CLI for database/browser integration tests.

~~~bash
npm ci
cp .env.example .env.local
npm run dev
~~~

Set the environment variables below in .env.local using your own project credentials. Never commit .env.local or paste secret values into issues, pull requests or chat.

## Environment variables

| Variable | Purpose | Exposure |
|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Supabase project URL | Public |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Supabase publishable key | Public |
| NEXT_PUBLIC_SITE_URL | Canonical application URL | Public |
| SUPABASE_SECRET_KEY | Server-only privileged Supabase access | Secret |
| GEMINI_API_KEY | Server-side Gemini API access | Secret |
| GEMINI_MODEL | Optional Gemini model override | Server config |

Do not add SUPABASE_SECRET_KEY or GEMINI_API_KEY to any NEXT_PUBLIC_* variable.

## Quality checks

~~~bash
npm run lint
npm run typecheck
npm test
npm run build
~~~

For local Supabase integration and browser tests:

~~~bash
supabase start
supabase db reset
supabase test db
npx playwright install --with-deps chromium
npx playwright test
~~~

The GitHub Actions workflow runs Application Checks and a disposable local Supabase + Playwright browser suite on release branches. A successful Vercel build alone does not prove live email, live AI provider access or hosted tenant isolation.

## Database safety

- Migrations are the source of truth.
- Test migrations with supabase db reset and supabase test db before any hosted application.
- Inspect the current hosted schema, migration history, RLS, privileges and advisor findings before proposing a hosted migration.
- Do not apply hosted or production migrations without explicit approval.
- Never bypass RLS or weaken authorization to make a test pass.

## Privacy and student safety

AI tutoring is opt-in and requires recorded consent. Students can withdraw AI tutoring consent. Chat content is private to the student by default; voice input is optional and browser speech processing is not stored by this application. The AI tutor is instructed to keep responses age-appropriate and avoid harmful guidance. Institutes must complete their own privacy, safeguarding, consent and support review before inviting real learners.

## Deployment

- Feature and release branches create Vercel Preview deployments.
- main is connected to Vercel Production.
- Do not merge to main, promote a Preview to Production, or change hosted Supabase until the release gates and explicit approvals are satisfied.
- Keep Preview and Production secrets separate.

## Current release state

See the master roadmap, Phase 8 status and pilot operations runbook for verified status and remaining external gates.