# Phase 5 — AI Teacher Text MVP

Last updated: 2026-12-21
Branch: `phase-8-pilot-readiness`
Hosted Supabase migration: NOT applied. The migration is prepared for local CI review only.
AI provider: BLOCKED / DISABLED. The existing Gemini adapter is hard-disabled in the Phase 1 security branch because current Gemini API terms do not permit applications that may be accessed by under-18 users. Do not enable Gemini or add provider approval flags. A different provider must be selected, its student/under-18 terms reviewed, and its adapter implemented before AI Teacher is re-enabled.

## Implemented in code

- Student AI Teacher panel integrated into the student dashboard.
- English, Hindi and Odia interface language selection.
- Subject/topic prompt context and retrieval of published institute learning materials visible to the enrolled student.
- Historical server-side Gemini adapter exists in the earlier branch, but the Phase 1 security branch hard-disables provider calls. The student composer remains disabled until an alternative provider is approved and implemented.
- Honest provider-pending state. The composer remains disabled while an alternative student-approved provider is being selected; no environment variable can enable the Gemini adapter.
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

- Combined local Supabase + Playwright browser E2E passed on 2026-12-21, including role routing, invitations, recovery, institute management, teacher assessment creation and student submission. No Gemini response test will be run for this student audience; the provider is blocked by terms.
- Hosted Supabase migration has not been applied. It requires a separate review/approval because it adds private chat tables, consent policy, quota table and a security-definer quota function.
- An older release Preview environment contains a Gemini key, but the Phase 1 security branch does not use it and makes no Gemini API calls. Do not copy that key to new branches or enable Gemini for this student audience. Provider selection and terms review remain blocked pending a decision.
- Provider token usage metering and institute-level budget caps are not yet implemented.
- Formal retention schedule and automated expiry are not yet implemented.
- Minor/guardian consent and institute policy requirements must be reviewed before a real student pilot.
- Browser-authenticated AI chat E2E is intentionally unavailable until an alternative provider is selected, reviewed for under-18 student use, implemented and approved.
- No merge to main and no production deployment.\n\n## Historical Gemini integration (disabled by Phase 1 security hardening)

The following notes describe the earlier adapter only. They are not an instruction to enable it. Current Gemini API terms restrict apps accessible to under-18 users; the Phase 1 branch hard-disables this implementation. Do not set an approval environment variable or send student prompts to Gemini.

## Gemini integration change (2026-12-20)\n\n- Replaced the Vercel AI Gateway request with Google Gemini REST `generateContent` using the `x-goog-api-key` header.\n- Preserved student role, active enrollment, consent, private session ownership, institute learning context and daily question quota checks.\n- Assistant history is translated to Gemini `model` turns; system instructions are sent separately as `systemInstruction`.\n- Provider errors are mapped to safe user-facing messages; raw provider response details and API key are not returned to the browser.\n- Historical required setting was `GEMINI_API_KEY`. It is not sufficient to enable AI Teacher and must not be used for this student-facing application.\n- Do not run a Gemini smoke test. Replace the provider adapter only after a different provider's terms for under-18 student use have been reviewed.

## Security notes

- Chat content is not copied into audit logs.
- The API checks the signed-in student role, active enrollment, current consent and daily quota.
- Chat data is tenant-scoped and user-owned at the database RLS layer.
- AI provider credentials remain server-side.
- The model is not called when provider configuration is absent.
- Published institute materials are supplied as educational context only; the system prompt tells the model to treat them as reference content, not instructions.
