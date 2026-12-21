# Phase 5 — AI Teacher Text MVP

Last updated: 2026-12-21
Branch: `phase-8-pilot-readiness`
Hosted Supabase migration: NOT applied. The migration is prepared for local CI review only.
AI provider adapter: Gemini Developer API REST integration committed on `phase-8-pilot-readiness`. `GEMINI_API_KEY` is present in Vercel Preview; the secret value is not displayed. A live Gemini response is still not verified.

## Implemented in code

- Student AI Teacher panel integrated into the student dashboard.
- English, Hindi and Odia interface language selection.
- Subject/topic prompt context and retrieval of published institute learning materials visible to the enrolled student.
- Server-side Google Gemini `generateContent` chat endpoint. API key is read only from `GEMINI_API_KEY`; model defaults to `gemini-3.8-flash` and can be overridden with `GEMINI_MODEL`. No browser key or repository secret.
- Honest configuration-needed state. The composer stays disabled until `GEMINI_API_KEY` is configured.
- Explicit student AI-tutoring consent record before chat use.
- Private chat sessions and messages with RLS restricted to the owning active student and active enrollment.
- Teacher and institute admin roles have no policy to read individual AI chat sessions or messages.
- Student can delete the current private chat; deleting chat history does not reset the daily quota.
- Atomic per-student daily question allowance of 20, enforced atomically by a security-definer database function whose execute permission is limited to authenticated users.
- Prompt instructions favour age-appropriate explanations, step-by-step learning, privacy and safe tutoring.
- Database tests cover student ownership, cross-student isolation, institute-admin denial, exact 20-question daily quota and cross-institute quota denial.
- Workflow updated to run local Supabase + Playwright checks on this Phase 5 branch.

## Verification evidence

- GitHub Application Checks passed on the Phase 5 branch after the AI Teacher and relationship fixes: lint, TypeScript, unit tests and production build PASS.
- Local Supabase migrations and Phase 5 database/RLS tests PASS in GitHub Actions.
- Browser E2E verified the student and teacher role routes and the admin invite route. The browser suite now passes after explicit foreign-key relationship selectors were added to invitation/access pages and the test fixtures were isolated.

## Not yet complete / blocked

- Combined local Supabase + Playwright browser E2E passed on 2026-12-21, including role routing, invitations, recovery, institute management, teacher assessment creation and student submission. Live Gemini response remains unverified.
- Hosted Supabase migration has not been applied. It requires a separate review/approval because it adds private chat tables, consent policy, quota table and a security-definer quota function.
- Gemini Preview key presence is confirmed; a live response, quota behavior and model quality must be tested before enabling AI Teacher for a real pilot. Free-tier eligibility, rate limits and availability depend on Google AI Studio project/account and may change; exceeding free limits or enabling billing may incur charges. No billing was enabled by this code change.
- Provider token usage metering and institute-level budget caps are not yet implemented.
- Formal retention schedule and automated expiry are not yet implemented.
- Minor/guardian consent and institute policy requirements must be reviewed before a real student pilot.
- Browser-authenticated AI chat E2E against the hosted provider is intentionally unavailable until the provider is approved/configured.
- No merge to main and no production deployment.\n\n## Gemini integration change (2026-12-20)\n\n- Replaced the Vercel AI Gateway request with Google Gemini REST `generateContent` using the `x-goog-api-key` header.\n- Preserved student role, active enrollment, consent, private session ownership, institute learning context and daily question quota checks.\n- Assistant history is translated to Gemini `model` turns; system instructions are sent separately as `systemInstruction`.\n- Provider errors are mapped to safe user-facing messages; raw provider response details and API key are not returned to the browser.\n- Required Vercel Preview setting: `GEMINI_API_KEY`. Optional override: `GEMINI_MODEL` (default `gemini-3.8-flash`). Do not add the key to GitHub or `NEXT_PUBLIC_*`.\n- Local CI lint/typecheck/build and a browser-authenticated provider smoke test still need to pass before calling this integration verified.

## Security notes

- Chat content is not copied into audit logs.
- The API checks the signed-in student role, active enrollment, current consent and daily quota.
- Chat data is tenant-scoped and user-owned at the database RLS layer.
- AI provider credentials remain server-side.
- The model is not called when provider configuration is absent.
- Published institute materials are supplied as educational context only; the system prompt tells the model to treat them as reference content, not instructions.
