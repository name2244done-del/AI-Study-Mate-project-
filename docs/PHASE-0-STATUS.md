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
- Supabase status at Phase 0 setup: ACTIVE_HEALTHY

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

## Phase 0 scope

- [x] Confirm private GitHub repository and main branch
- [x] Confirm Supabase project is healthy
- [x] Add initial Next.js application structure
- [x] Add strict TypeScript configuration
- [x] Add Tailwind CSS/PostCSS configuration
- [x] Add ESLint configuration
- [x] Add environment variable template
- [x] Add starter responsive homepage
- [x] Run dependency installation in GitHub Actions
- [x] Pass lint, TypeScript and production build checks (CI run #3)
- [ ] Generate and commit npm lockfile from CI

## Explicitly not done in Phase 0

- No database tables or migrations created
- No authentication configured
- No student or institute records created
- No AI provider credentials configured
- No production deployment created

## Next checkpoint

Commit the generated package-lock.json, verify the resulting repository state and repeat CI against the lockfile before marking Phase 0 complete.
