# Phase 8 — Pilot readiness & operations

Last updated: 2026-12-19  
Branch: `phase-8-pilot-readiness`  
Hosted migrations: none added.  
Paid services: none enabled.

## Implemented in code

- Institute owner/admin pilot readiness page at `/institute/readiness`.
- Server-side counts for active teachers, active students, active enrolments, teacher assignments, published learning resources and published assessments.
- Server-side detection of whether the AI Gateway key and model are present; no key value is displayed.
- Explicit pending gates for external SMTP verification and institute pilot approval.
- Readiness checklist is linked from desktop and mobile institute navigation.
- Checklist does not send invitations, change settings, enable providers or deploy anything.

## Operations documentation

- `docs/PILOT-OPERATIONS-RUNBOOK.md` covers institute onboarding, SMTP, AI provider cost approval, privacy/consent, support, incident handling, backups/restore and release gates.

## Validation and remaining gates

- Lint, TypeScript, unit tests and production build passed on the Phase 8 branch.
- Browser E2E for the readiness page is pending; the final workflow run is still validating the disposable local Supabase startup and browser suite.
- Real SMTP, real institute/student pilot, provider billing and backup/restore cannot be verified from local CI alone.
- Institute-level AI budget limits, verified cost metering and automated chat-retention schedules remain open.
- Hosted Phase 6 schema migration has not been applied.
- No main merge or Production deployment.
