# AI Study Mate — Master Roadmap

Last revised: 2026-12-21
Repository: `name2244done-del/AI-Study-Mate-project-`
Current working branch: `release/production-ready-experience` (latest code commit `f6e9b5e35926bc0396be2f0eaef1b40f96ce766f`); consolidated main commit: `0ee1d4df591c31b197b2f9aeb73269bd50662251`
Supabase project: `izbawwjygjxrdbgkqteg` (Mumbai, `ap-south-1`), Free plan
Deployment policy: PR #3 already merged the Phase 1–8 implementation to `main`, which Vercel automatically deployed to Production. The current release branch is Preview-only. Further main merges or Production changes require explicit approval.

This roadmap is the single planning reference. It separates completed implementation from external pilot checks and proposed future phases. A phase is not considered fully closed merely because its pages load or its code builds.

## Product vision and fixed decisions

AI Study Mate is a multilingual AI learning platform offered through schools, colleges, coaching centres and other institutes. The initial pilot is one institute. Students use institute-issued accounts; public self-registration is disabled. The platform is intended for both web and mobile access.

- Initial languages: English, Hindi and Odia; architecture should allow more.
- Learning experience: AI teacher with text first; voice is a later feature.
- Account access: institute-issued invitations; email + password.
- Roles: Platform Admin, Institute Owner, Institute Admin, Teacher, Student.
- A user may belong to multiple institutes and hold a different role in each.
- Institute owners/admins are limited to their own institute. Platform Admin is a separate global role.
- GitHub repository is private. Supabase and hosting must stay on free tiers unless the user explicitly approves a cost.
- Student privacy, age-appropriate safeguards, minimal data collection, consent and retention controls are required.
- AI prompts/responses are private to the student by default. Staff get aggregate analytics only unless a separately approved, disclosed and consented feature says otherwise.
- Voice recordings are not retained by default.
- Never expose Supabase secret/service credentials or AI provider keys to the browser or repository.

## Phase 0 — Infrastructure & project setup

Status: COMPLETE.

- Private GitHub repository, Next.js App Router, React, strict TypeScript, Tailwind, ESLint and lockfile.
- Supabase project created in Mumbai.
- Reproducible install, lint, typecheck and production build validated in CI.
- No student data or AI features introduced.

## Phase 1 — Database foundation & security

Status: Schema and local validation completed; hosted schema was subsequently applied during the implementation workflow. Keep future schema changes gated by review and explicit approval.

Foundation includes profiles, institutes, memberships, institute settings, academic years, courses, classes, batches, subjects, topics, student enrolments, consent records, audit logs and usage ledger, plus private platform-admin and invitation rate-limit structures.

Security principles:
- RLS enabled and tested; default deny.
- Institute-owned data is tenant-scoped.
- Composite tenant-aware relationships prevent cross-institute references.
- Roles come from database-controlled membership rows, not user-editable metadata.
- Platform admins are held separately in a private registry.
- Service credentials are server-only.
- Audit logs must not contain passwords, tokens, secrets or AI conversation content.

Before any later migration: inspect current hosted schema, migration history, RLS and Supabase advisor findings; create and test a migration locally; review impact; ask for approval before applying it to hosted Supabase.

## Phase 2 — Authentication & multi-institute access

Status: CORE LOGIN AND PLATFORM-ADMIN ACCESS VERIFIED BY USER; remaining external/pilot gates are tracked separately.

Implemented:
- Email/password sign-in and sign-out.
- Password recovery/reset and invite callback handling.
- No public signup.
- Institute-issued invitation/provisioning flow.
- Existing-account pending membership acceptance.
- Multiple institute memberships and active-institute context.
- Server-side role checks and protected routes for student, teacher, institute and platform admin.
- Server-only privileged actions and platform-admin bootstrap.
- Automated CI and browser E2E suite passed on 2026-12-21; latest Application Checks and local Supabase + Playwright browser E2E both succeeded on commit `ac82a56f7aede6c7273f3d881a97a6d28c3d2e1f`.
- User confirmed login success and Super Admin panel access on 2026-12-19.

Still to verify before a real institute pilot:
- Real invitation and recovery email delivery to intended inboxes (SMTP/provider configuration may be limited on free Supabase email service).
- Full end-to-end acceptance of a new invitation and existing-account membership invitation using disposable pilot accounts.
- Cross-tenant ID-tampering and suspended/removed membership denial in the hosted pilot environment; automated local tests are not proof of hosted pilot isolation.
- Confirm current security-advisor warning for the boolean-only `public.is_platform_admin()` SECURITY DEFINER function and retain only the minimum required execute permissions.

Do not represent HTTP 200, a successful build, or login alone as proof of every tenant-isolation and email-delivery gate.

## Phase 3 — Institute Admin Dashboard

Status: CORE INSTITUTE WORKSPACE, PEOPLE/INVITATIONS, ACADEMIC MANAGEMENT AND STUDENT ENROLMENT FLOWS IMPLEMENTED. Local authenticated browser, invitation/recovery, role-routing, academic/enrolment/assessment and cross-tenant checks passed in GitHub Actions on 2026-12-21; real hosted institute pilot validation remains pending.

Goal: Give institute owners and institute admins a responsive, secure workspace for their own institute.

### 3A — Institute workspace
Status: IMPLEMENTED IN CODE; validation pending.
- Active institute name and role context, responsive desktop sidebar and mobile navigation.
- Overview cards for active students, teachers, institute admins, academic years and courses; unavailable counts show as a dash rather than a misleading zero.
- Quick-start guidance and a link to the existing invite flow.
- Reads use the signed-in Supabase session and are explicitly scoped to the verified active institute; RLS remains the final boundary.
- Existing sign-out, role gate and active-institute selection are preserved.
- No schema or hosted Supabase changes were made. No Preview deployment was initiated.

### 3B — People and invitations
- Search/filter institute members.
- Invite students, teachers and (owner-only) institute admins.
- Pending invitations and membership states.
- Suspend/reactivate/remove membership with audit events.
- No owner creation or platform-admin promotion by ordinary institute admins.

### 3C — Academic management
- Academic years.
- Courses/programmes, classes, batches, subjects and topic hierarchy.
- Validated relationships and institute-scoped operations.
- Archive rather than destructive delete when records are referenced.

### 3D — Student enrolment
- Enrol active student members into academic year/class/batch.
- Class and batch rosters scoped to the institute.
- Prevent cross-institute or non-student enrolment.

### 3E — Activity, permissions and quality
- Safe audit/activity history for authorized institute roles.
- Mobile and desktop QA, accessibility, validation and error handling.
- Owner/admin/teacher/student permission matrix tested with disposable accounts.

Exit gates: RLS and server-side authorization for every operation; tenant isolation; no secret exposure; tests pass; design and browser flows reviewed. No hosted migration, Preview deployment, main merge or Production deployment without the relevant separate approval.

## Phase 4 — Teacher Workspace & Learning Content

Status: COMPLETE for implementation and automated verification. Latest Phase 4 application checks and local Supabase + Playwright browser E2E both passed on commit `3b3d21485a13b31a3011ff2c7728616312f3aadd`. Hosted SMTP and real institute pilot acceptance remain final external gates.

- Teacher dashboard and assigned class/batch/subject context.
- Institute owner/admin can assign active teachers to institute-scoped classes, optional batches and subjects.
- Teachers can create, edit, version, publish and archive text-based study materials and topic outlines.
- Editing a published item returns it to draft.
- Students see published materials only when they are enrolled in the matching class/batch.
- Composite tenant-aware foreign keys, RLS and scoped audit policies protect assignments, materials and profile display names.
- Private learning-resource uploads support PDF/JPEG/PNG/WebP/TXT up to 10 MB, with storage RLS and signed access for authorized teachers and enrolled students; authenticated flows remain to be validated. See `docs/PHASE-4-TEACHER-WORKSPACE-STATUS.md`.
- Authenticated role-matrix/browser tests and cross-tenant negative tests passed in the latest local CI run. Real hosted institute acceptance remains a pilot gate.

## Phase 5 — AI Teacher (text-first MVP)

Status: IMPLEMENTED IN CODE ON `phase-8-pilot-readiness`; application checks, local migrations/RLS tests and combined browser E2E PASS on 2026-12-21. Hosted Phase 5 migration and live Gemini provider verification remain approval-gated.

- Student chat interface linked to institute/course/subject/topic context.
- Safe tutoring: explain concepts, ask guiding questions, examples and revision support; avoid simply doing assessed work dishonestly.
- English, Hindi and Odia language support.
- Server-side AI gateway/provider abstraction; do not lock the app to one provider.
- Usage limits and cost metering per institute/student; enforce free-tier budgets and hard stop limits.
- Prompt-injection resistance, content safety, abuse controls and privacy boundaries.
- Private AI sessions/messages with student-only RLS, explicit AI tutoring consent, student-initiated chat deletion, and an atomic per-student 20-question daily quota. Retention automation and formal retention schedule remain to be completed.
- No teacher/admin access to individual conversation contents by default.
- Evaluate answer quality, latency, safety and cost before pilot rollout.
- The provider is not configured. No paid model/API call has been made; cost metering and institute-level budget caps remain open.
- See `docs/PHASE-5-AI-TEACHER-STATUS.md` for implementation and validation gates.

## Phase 6 — Assessments, quizzes & progress

Status: IMPLEMENTED IN CODE ON `phase-8-pilot-readiness`; application checks and local authenticated browser coverage for teacher quiz creation, student submission and progress PASS on 2026-12-21. Hosted Phase 6 migration remains approval-gated.

- Teacher assessment builder for assigned classes, batches and subjects.
- Multiple-choice questions, options, point values and post-submission explanations.
- English, Hindi and Odia assessment language metadata.
- Teacher-configured attempt limits from 1–5.
- Database validation before publication; published question content and answer keys are locked against edits.
- Correct answer keys are stored separately and cannot be queried by students.
- Server-side grading and attempt-limit enforcement through a security-definer RPC.
- Student sees only published assessments for the active enrolled class/batch.
- Student assessment history and points summary.
- Teacher class progress view is aggregate only.
- Cross-tenant RLS, answer-key privacy, scoring and attempt-limit tests are prepared.
- No paid AI provider is needed for this phase. Hosted migration has not been applied.
- See `docs/PHASE-6-ASSESSMENTS-STATUS.md`.

## ## Phase 7 — Voice AI

Status: IMPLEMENTED IN CODE ON `phase-8-pilot-readiness`; app checks PASS. Browser route/consent controls are covered; real-device speech API support still requires device testing.

- Browser-native speech-to-text input for English, Hindi and Odia.
- Microphone permission only after explicit student action.
- Transcript is inserted into editable draft text and is not sent automatically.
- Browser speech synthesis can read AI Teacher responses aloud.
- Audio is not recorded or stored by the app; browser speech processing is disclosed.
- Voice controls remain disabled until the AI provider is configured and AI tutoring consent is active.
- No paid voice service has been activated.
- See `docs/PHASE-7-VOICE-AI-STATUS.md`.

## ## Phase 8 — Pilot readiness & operations

Status: IMPLEMENTED IN CODE ON `phase-8-pilot-readiness`; latest app checks and browser E2E PASS on 2026-12-21. Real pilot readiness remains externally gated.

- Institute owner/admin readiness page with verified server-side counts for teachers, students, enrolments, assignments, published resources and assessments.
- Gemini provider configuration status is shown without exposing secret values; readiness checks `GEMINI_API_KEY` and optional `GEMINI_MODEL`.
- External SMTP verification and institute pilot approval remain explicit pending gates.
- Operations runbook covers onboarding, SMTP, AI costs, privacy/consent, support, incidents, backups/restore and release gates.
- No hosted schema changes, paid provider activation, real student data import, main merge or Production deployment.
- See `docs/PHASE-8-PILOT-READINESS-STATUS.md` and `docs/PILOT-OPERATIONS-RUNBOOK.md`.


## Cross-phase non-negotiable gates

1. Work in a dedicated feature branch; preserve previous phase branches and commits.
2. No merge to `main` or Production deployment without explicit user approval.
3. No paid plan, paid AI model, SMTP provider or external service without explicit cost approval. Prefer free local testing and document free-tier limits.
4. No hosted schema/config/auth change without explaining impact and receiving approval.
5. Every tenant-owned query and mutation must enforce active institute membership server-side and via RLS.
6. Test role boundaries and cross-tenant access, not only page rendering.
7. Keep secrets out of chat, logs, source control and browser bundles.
8. Use synthetic/disposable student accounts for testing; minimize real student personal data.
9. For each phase, publish scope, decisions, tests, known gaps and next phase in this roadmap and its phase-specific status document.
10. A phase may be marked complete only when its acceptance criteria pass or the user explicitly accepts documented external limitations.

## Immediate next actions

1. Current branch `phase-8-pilot-readiness` has passing Application Checks and local Supabase + Playwright browser E2E on commit `ac82a56f7aede6c7273f3d881a97a6d28c3d2e1f`.
2. Phase 5 student chat, consent, private history, deletion, multilingual UI and atomic daily quota are implemented on `phase-5-ai-teacher-text-mvp`.
3. Local database migrations and RLS/privilege tests passed in the latest CI run; hosted Supabase still has only Phase 1–4 migrations applied.
4. Keep live AI provider activation gated until Preview key presence, live Gemini response, model selection and expected cost are verified and explicitly approved.
5. Hosted Phase 5 and Phase 6 migrations require separate security review and approval after local tests pass.
6. Continue with Phase 6 assessments and progress after Phase 5 acceptance gates; no main merge or Production deployment without separate approval.

## Explicitly not authorized by this roadmap

This roadmap does not authorize a hosted migration, paid subscription/service, production deployment, merge to `main`, real student data import, or access to student AI conversations by staff. Each requires a separate review and explicit approval.
