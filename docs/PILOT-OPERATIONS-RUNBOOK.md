# AI Study Mate — Pilot Operations Runbook

Last updated: 2026-12-21  
Scope: controlled single-institute pilot. This runbook is not a declaration that the service is production-ready.

## 1. Institute onboarding

1. Create the institute through the platform-admin workflow.
2. Verify the institute owner and at least one institute admin.
3. Configure academic year, courses/classes, batches and subjects.
4. Invite teachers and confirm their accounts become active.
5. Assign teachers to the correct class, batch and subject.
6. Invite students and verify active enrolments match their class/batch.
7. Publish at least one learning resource and one assessment.
8. Use synthetic test accounts first; do not upload real student records until the privacy and security gates are signed off.

## 2. Email delivery

- The hosted Supabase free email service is not a substitute for a verified production SMTP setup.
- Configure an approved SMTP provider in Supabase Auth settings.
- Verify invitation, confirmation, password reset and recovery messages end-to-end.
- Confirm sender domain authentication, delivery and bounce handling.
- Do not mark email delivery as complete based only on a successful API response.

## 3. AI provider activation and cost control

- AI Teacher is text-first and uses a server-side Google Gemini Developer API integration.
- Configure `GEMINI_API_KEY` and optional `GEMINI_MODEL` only in Vercel Preview server-side environment settings. Never expose the key in `NEXT_PUBLIC_*`, browser payloads, chat or screenshots.
- Never place provider keys in browser variables, source files, logs or client payloads.
- The current per-student daily question limit is 20. Institute-level budgets and verified cost metering are still open gates.
- Before enabling a paid model, record the selected model, input/output pricing, expected pilot volume, hard budget cap, alert threshold and who is responsible for billing.
- Obtain explicit approval for any paid API or plan. A Google AI Studio key may have free-tier access, but quotas and availability depend on Google's current terms; any billing-enabled use or paid API must be explicitly approved. No production provider activation is declared by this branch.
- Test prompt safety, multilingual quality, response accuracy, latency and failure handling with synthetic content.

## 4. Student privacy and consent

- Students must see and accept the AI tutoring notice before using AI Teacher.
- Student chat history is private to the student. Institute staff do not have a policy to read individual chat content.
- Students can delete an individual private chat. Automated retention/deletion schedules still need a formal decision and implementation.
- Do not put chat prompts, answers or voice audio into institute audit logs.
- Browser voice input is optional, explicitly started by the student, and may be processed by the browser vendor. The app does not store audio.
- Publish a student-facing privacy notice, support contact, data-retention schedule and deletion request process before live use.
- Confirm institute obligations for students/minors, guardians and applicable education/privacy rules before inviting real learners.

## 5. Support and incident handling

- Assign a named institute contact and a platform operations contact before the pilot.
- Triage sign-in, invitation, enrollment and content-access issues without asking students to share passwords.
- For suspected account compromise: disable the affected membership, revoke active sessions where supported, rotate exposed secrets and review audit/security events.
- For suspected cross-institute data exposure: pause the affected feature, preserve non-content security logs, notify the platform owner and investigate tenant RLS before resuming.
- Do not copy student chat content into support tickets unless the student explicitly shares the specific content for support.
- Record incident date, affected feature/tenant, containment, remediation and follow-up review.

## 6. Backups, monitoring and recovery

- Before launch, verify the active Supabase plan's backup and point-in-time recovery availability; do not assume a backup feature exists on a free tier.
- Perform a restore rehearsal in a non-production project and record the recovery procedure.
- Monitor Supabase Auth/database health, Vercel deployment health, API errors, provider failures and usage/cost.
- Keep a rollback target for each release and document the person authorized to initiate rollback.
- Recheck RLS, tenant isolation and secret exposure after schema or role-policy changes.

## 7. Release gates

A live pilot is blocked until all are verified:

- [ ] External SMTP invitation and recovery delivery tested.
- [ ] Real institute owner/admin, teacher and student flows tested.
- [ ] Tenant isolation and role boundaries verified against hosted data.
- [ ] AI provider/model and expected cost approved; budget controls and metering verified.
- [ ] Student privacy notice, consent, retention and deletion process approved.
- [ ] Backup/restore capability and rollback procedure verified.
- [ ] Support and incident contacts assigned.
- [ ] Institute explicitly approves the pilot cohort and start date.

## 8. Not performed by this branch

- No hosted Phase 5 or Phase 6 schema migration was applied.
- No SMTP provider was configured.
- No live Gemini response has been verified in this run; key presence in Vercel Preview must be confirmed without revealing its value. No paid API usage was authorized.
- No production deployment, main merge or real student data import was performed.
