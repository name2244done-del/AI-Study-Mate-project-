# Phase 5 — AI Teacher Text MVP

Last updated: 2026-12-19
Branch: `phase-5-ai-teacher-text-mvp`
Hosted Supabase migration: NOT applied. The migration is prepared for local CI review only.
AI provider: NOT configured. No provider API key has been added and no paid AI request has been made.

## Implemented in code

- Student AI Teacher panel integrated into the student dashboard.
- English, Hindi and Odia interface language selection.
- Subject/topic prompt context and retrieval of published institute learning materials visible to the enrolled student.
- Server-side AI Gateway-compatible chat endpoint. Provider key and model are read only from server environment variables; no browser key or repository secret.
- Honest configuration-needed state. The composer stays disabled until both `AI_GATEWAY_API_KEY` and `AI_GATEWAY_MODEL` are configured.
- Explicit student AI-tutoring consent record before chat use.
- Private chat sessions and messages with RLS restricted to the owning active student and active enrollment.
- Teacher and institute admin roles have no policy to read individual AI chat sessions or messages.
- Student can delete the current private chat; deleting chat history does not reset the daily quota.
- Atomic per-student daily question allowance of 20, enforced atomically by a security-definer database function whose execute permission is limited to authenticated users.
- Prompt instructions favour age-appropriate explanations, step-by-step learning, privacy and safe tutoring.
- Database tests cover student ownership, cross-student isolation, institute-admin denial, exact 20-question daily quota and cross-institute quota denial.
- Workflow updated to run local Supabase + Playwright checks on this Phase 5 branch.

## Verification evidence

- GitHub Application Checks run `50490036609` on commit `1b4bb141e7cc9a8b90dff5782490dda521589c9c`: lint, TypeScript, unit tests and production build all PASS.
- GitHub Local Supabase + Playwright run `50490036615`: running; migration, database RLS and browser results are not yet confirmed.

## Not yet complete / blocked

- Phase 5 migration and RLS tests must pass in GitHub Actions before the phase can be closed.
- Hosted Supabase migration has not been applied. It requires a separate review/approval because it adds private chat tables, consent policy, quota table and a security-definer quota function.
- AI Gateway model/key are not configured. A paid provider or model may incur usage charges; no provider should be activated until the cost and model are reviewed and separately approved.
- Provider usage cost metering and institute-level budget caps are not yet implemented.
- Formal retention schedule and automated expiry are not yet implemented.
- Minor/guardian consent and institute policy requirements must be reviewed before a real student pilot.
- Browser-authenticated AI chat E2E against the hosted provider is intentionally unavailable until the provider is approved/configured.
- No merge to main and no production deployment.

## Security notes

- Chat content is not copied into audit logs.
- The API checks the signed-in student role, active enrollment, current consent and daily quota.
- Chat data is tenant-scoped and user-owned at the database RLS layer.
- AI provider credentials remain server-side.
- The model is not called when provider configuration is absent.
- Published institute materials are supplied as educational context only; the system prompt tells the model to treat them as reference content, not instructions.
