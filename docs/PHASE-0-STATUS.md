# Phase 0 — Infrastructure & Project Setup

## Approved product foundation

- Product: AI Study Mate
- Audience: school, college and competitive-exam students
- Languages: English, Hindi and Odia initially; extensible
- Experience: text and voice AI teacher (voice is a later phase)
- Access model: institute-issued student accounts
- Pilot: one institute
- GitHub: private repository
- Supabase: Mumbai region (ap-south-1)

## Infrastructure

- GitHub repository: name2244done-del/AI-Study-Mate-project-
- Default branch: main
- Supabase project ref: izbawwjygjxrdbgkqteg
- Supabase project URL: https://izbawwjygjxrdbgkqteg.supabase.co
- Supabase region: ap-south-1
- Supabase status verified: ACTIVE_HEALTHY

## Application stack

- Next.js App Router 16.5.3
- React 19.3.1
- TypeScript 5.9.3 with strict mode
- Tailwind CSS 4
- ESLint flat configuration
- Node.js 22 baseline

## Security decisions

- Never commit .env files or credentials.
- Only the Supabase publishable key may be used in browser-exposed variables.
- Never expose service-role keys or AI provider secrets to the browser.
- Institute isolation and RLS must be designed before student data tables are introduced.
- Student privacy, age-appropriate safeguards and consent are required design constraints.

## Phase 0 scope — COMPLETE

- [x] Confirm private GitHub repository and main branch
- [x] Confirm Supabase project is healthy
- [x] Add initial Next.js application structure
- [x] Add strict TypeScript configuration
- [x] Add Tailwind CSS/PostCSS configuration
- [x] Add ESLint configuration
- [x] Add environment variable template
- [x] Add starter responsive homepage
- [x] Generate and commit package-lock.json
- [x] Verify reproducible dependency installation with npm ci
- [x] Pass lint checks
- [x] Pass TypeScript checks
- [x] Pass production build

Latest verified CI: run #6, commit 82794679b8acd233ad24418ca87770ff43a6c0f8 — success.

## Explicitly not done in Phase 0

- No database tables or migrations created
- No authentication configured
- No student or institute records created
- No AI provider credentials configured
- No Vercel project/deployment created; production deployment was intentionally not part of the approved Phase 0 work

## Exit criteria

Phase 0 is complete. The repository has a committed npm lockfile and the clean-install CI pipeline (npm ci, lint, TypeScript check and production build) passed.

## Next phase

Phase 1 — Database & Security. Review the schema, tenant isolation model, RLS policies, audit requirements and migration plan before applying any database changes.
