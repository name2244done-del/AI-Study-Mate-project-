import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.describe.configure({ mode: "serial" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SECRET_KEY;
const mailpitUrl = process.env.LOCAL_MAILPIT_URL || "http://127.0.0.1:54324";
const suffix = randomUUID().slice(0, 8);
const password = "Local-Test-Password-2026!";
const fixtures = {
  instituteA: { name: `E2E Institute A ${suffix}`, slug: `e2e-a-${suffix}` },
  instituteB: { name: `E2E Institute B ${suffix}`, slug: `e2e-b-${suffix}` },
  users: {}
};

async function api(path, { method = "GET", key = serviceKey, bearer = key, body, prefer } = {}) {
  const headers = { apikey: key, Authorization: `Bearer ${bearer}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${supabaseUrl}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  return { response, data };
}

async function createUser(label) {
  const email = `e2e-${label}-${suffix}@example.test`;
  const { response, data } = await api("/auth/v1/admin/users", {
    method: "POST", body: { email, password, email_confirm: true, user_metadata: { display_name: label } }
  });
  expect(response.status, JSON.stringify(data)).toBe(200);
  expect(data.id).toBeTruthy();
  const fixtureKey = label.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  fixtures.users[fixtureKey] = { id: data.id, email, password };
  return data.id;
}

async function createInstitute(input) {
  const { response, data } = await api("/rest/v1/institutes?select=id,name,slug", {
    method: "POST", body: input, prefer: "return=representation"
  });
  expect(response.status, JSON.stringify(data)).toBe(201);
  return data[0];
}

async function signIn(email, userPassword = password) {
  const { response, data } = await api("/auth/v1/token?grant_type=password", {
    method: "POST", key: anonKey, bearer: anonKey,
    body: { email, password: userPassword }
  });
  expect(response.status, JSON.stringify(data)).toBe(200);
  return data.access_token;
}

async function mailbox(email) {
  const query = new URLSearchParams({ query: `to:${email}` });
  const response = await fetch(`${mailpitUrl}/api/v1/search?${query}`);
  if (!response.ok) return [];
  const data = await response.json();
  return data.messages || [];
}

async function waitForMail(email, subjectPattern, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const messages = await mailbox(email);
    for (const message of messages) {
      const id = message.ID || message.id;
      if (!id) continue;
      const detailResponse = await fetch(`${mailpitUrl}/api/v1/message/${encodeURIComponent(id)}`);
      if (!detailResponse.ok) continue;
      const detail = await detailResponse.json();
      const raw = JSON.stringify(detail);
      if (subjectPattern.test(raw)) return { message, detail, raw };
    }
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  throw new Error(`No matching local email arrived for ${email}`);
}

function extractActionUrl(raw, type) {
  const candidates = [...raw.matchAll(/https?:\/\/[^"\s<>]+/g)].map(match => match[0].replaceAll("\\/", "/").replaceAll("&amp;", "&"));
  const url = candidates.find(value => value.includes("/auth/v1/verify") && value.includes(`type=${type}`));
  if (!url) throw new Error(`Could not find a ${type} verification URL in the captured email`);
  return url.replaceAll("\\u0026", "&").replaceAll("\\u003d", "=");
}

async function login(page, user) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(dashboard|student|teacher|institute|platform-admin|access-pending)$/);
}

test.beforeAll(async () => {
  expect(supabaseUrl).toMatch(/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
  expect(anonKey).toBeTruthy();
  expect(serviceKey).toBeTruthy();

  const users = {
    studentA: await createUser("student-a"),
    studentB: await createUser("student-b"),
    teacherA: await createUser("teacher-a"),
    adminA: await createUser("admin-a"),
    adminOther: await createUser("admin-other"),
    dual: await createUser("dual"),
    suspended: await createUser("suspended"),
    recovery: await createUser("recovery")
  };
  fixtures.instituteA = await createInstitute(fixtures.instituteA);
  fixtures.instituteB = await createInstitute(fixtures.instituteB);

  const memberships = [
    { institute_id: fixtures.instituteA.id, user_id: users.studentA, role: "student", status: "active" },
    { institute_id: fixtures.instituteB.id, user_id: users.studentB, role: "student", status: "active" },
    { institute_id: fixtures.instituteA.id, user_id: users.teacherA, role: "teacher", status: "active" },
    { institute_id: fixtures.instituteA.id, user_id: users.adminA, role: "admin", status: "active" },
    { institute_id: fixtures.instituteA.id, user_id: users.adminOther, role: "admin", status: "active" },
    { institute_id: fixtures.instituteA.id, user_id: users.dual, role: "student", status: "active" },
    { institute_id: fixtures.instituteB.id, user_id: users.dual, role: "teacher", status: "active" },
    { institute_id: fixtures.instituteA.id, user_id: users.suspended, role: "student", status: "suspended" },
    { institute_id: fixtures.instituteA.id, user_id: users.recovery, role: "student", status: "active" }
  ];
  const membershipInsert = await api("/rest/v1/institute_members", { method: "POST", body: memberships });
  expect(membershipInsert.response.status).toBe(201);

  const profileInsert = await api("/rest/v1/profiles", {
    method: "POST",
    body: Object.values(users).map(user_id => ({ user_id, display_name: "Disposable E2E user" }))
  });
  expect(profileInsert.response.status).toBe(201);

  const usageInsert = await api("/rest/v1/usage_ledger", {
    method: "POST",
    body: [
      { institute_id: fixtures.instituteA.id, user_id: users.studentA, feature: "chat", provider: "test", model: "test", input_tokens: 1, output_tokens: 1 },
      { institute_id: fixtures.instituteB.id, user_id: users.studentB, feature: "chat", provider: "test", model: "test", input_tokens: 1, output_tokens: 1 }
    ]
  });
  expect(usageInsert.response.status).toBe(201);

  const studentToken = await signIn(fixtures.users.studentA.email);
  const membershipLookup = await api(
    `/rest/v1/institute_members?select=id,institute_id,role,status,institutes!institute_members_institute_id_fkey!inner(name,slug,status)&user_id=eq.${users.studentA}&status=eq.active&institutes.status=eq.active`,
    { key: anonKey, bearer: studentToken }
  );
  expect(membershipLookup.response.status, JSON.stringify(membershipLookup.data)).toBe(200);
  expect(membershipLookup.data).toHaveLength(1);

  const adminMembershipService = await api(
    `/rest/v1/institute_members?select=id,institute_id,user_id,role,status&user_id=eq.${users.adminA}`,
    { key: serviceKey, bearer: serviceKey }
  );
  expect(adminMembershipService.response.status, JSON.stringify(adminMembershipService.data)).toBe(200);
  expect(adminMembershipService.data).toHaveLength(1);
  expect(adminMembershipService.data[0].status).toBe("active");

  const adminToken = await signIn(fixtures.users.adminA.email);
  const adminMembershipLookup = await api(
    `/rest/v1/institute_members?select=id,institute_id,role,status,institutes!institute_members_institute_id_fkey!inner(name,slug,status)&user_id=eq.${users.adminA}&status=eq.active&institutes.status=eq.active`,
    { key: anonKey, bearer: adminToken }
  );
  expect(adminMembershipLookup.response.status, JSON.stringify(adminMembershipLookup.data)).toBe(200);
  expect(adminMembershipLookup.data).toHaveLength(1);

  const dualToken = await signIn(fixtures.users.dual.email);
  const dualMembershipLookup = await api(
    `/rest/v1/institute_members?select=id,institute_id,role,status,institutes!institute_members_institute_id_fkey!inner(name,slug,status)&user_id=eq.${users.dual}&status=eq.active&institutes.status=eq.active`,
    { key: anonKey, bearer: dualToken }
  );
  expect(dualMembershipLookup.response.status, JSON.stringify(dualMembershipLookup.data)).toBe(200);
  expect(dualMembershipLookup.data).toHaveLength(2);
});

test("student and teacher role routes are restricted to their own role", async ({ page }) => {
  await login(page, fixtures.users.studentA);
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: "Welcome to AI Study Mate" })).toBeVisible();
  await expect(page.getByText(fixtures.instituteA.name, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "AI Teacher" })).toBeVisible();
  await expect(page.getByText("Privacy before you begin")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enable AI Teacher" })).toBeDisabled();
  await page.getByLabel("I understand and agree to use AI tutoring").check();
  await page.getByRole("button", { name: "Enable AI Teacher" }).click();
  // This fixture intentionally has no active enrolment yet; the API must reject consent.
  await expect(page.getByText("An active student enrollment is required.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Use voice" })).toHaveCount(0);

  await page.goto("/institute");
  await expect(page).toHaveURL(/\/student$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await login(page, fixtures.users.teacherA);
  await expect(page).toHaveURL(/\/teacher$/);
  await expect(page.getByText(fixtures.instituteA.name, { exact: true })).toBeVisible();
  await page.goto("/student");
  await expect(page).toHaveURL(/\/teacher$/);
});

test("institute admin can open invite tools but cannot enter platform admin", async ({ page }) => {
  await login(page, fixtures.users.adminA);
  await expect(page).toHaveURL(/\/institute$/);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.goto("/institute/readiness");
  await expect(page.getByRole("heading", { name: "Pilot readiness" })).toBeVisible();
  await expect(page.getByText("External email delivery")).toBeVisible();
  await expect(page.getByText("AI provider configuration")).toBeVisible();
  await page.goto("/institute/invite");
  await expect(page.getByRole("heading", { name: "Invite a member" })).toBeVisible();
  await page.goto("/platform-admin");
  await expect(page).toHaveURL(/\/institute$/);
});

test("a multi-institute user must select a membership and receives that institute's role", async ({ page }) => {
  await login(page, fixtures.users.dual);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Choose an institute" })).toBeVisible();
  const instituteAForm = page.locator("form").filter({ hasText: fixtures.instituteA.name });
  await instituteAForm.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByText(fixtures.instituteA.name, { exact: true })).toBeVisible();
});

test("multi-institute selection can switch to the second institute and its distinct role", async ({ page }) => {
  await login(page, fixtures.users.dual);
  const instituteBForm = page.locator("form").filter({ hasText: fixtures.instituteB.name });
  await instituteBForm.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/teacher$/);
  await expect(page.getByText(fixtures.instituteB.name, { exact: true })).toBeVisible();
});

test("suspended membership and forged institute cookie do not grant access", async ({ page, browser }) => {
  await login(page, fixtures.users.suspended);
  await expect(page).toHaveURL(/\/access-pending$/);

  const isolatedContext = await browser.newContext({ baseURL: "http://127.0.0.1:3000" });
  try {
    const studentPage = await isolatedContext.newPage();
    await login(studentPage, fixtures.users.studentA);
  await expect(studentPage).toHaveURL(/\/student$/);
    await isolatedContext.addCookies([{
      name: "active-institute",
      value: fixtures.instituteB.id,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax"
    }]);
    await studentPage.goto("/institute");
  await expect(studentPage).toHaveURL(/\/student$/);
    await expect(studentPage.getByText(fixtures.instituteA.name, { exact: true })).toBeVisible();
    await expect(studentPage.getByText(fixtures.instituteB.name)).toHaveCount(0);
  } finally {
    await isolatedContext.close();
  }
});

test("RLS blocks Institute A student from reading or writing Institute B data", async () => {
  const token = await signIn(fixtures.users.studentA.email);
  const checks = [
    `/rest/v1/institutes?select=id&id=eq.${fixtures.instituteB.id}`,
    `/rest/v1/institute_members?select=id&institute_id=eq.${fixtures.instituteB.id}`,
    `/rest/v1/profiles?select=user_id&user_id=eq.${fixtures.users.studentB.id}`,
    `/rest/v1/usage_ledger?select=id&institute_id=eq.${fixtures.instituteB.id}`
  ];
  for (const path of checks) {
    const { response, data } = await api(path, { key: anonKey, bearer: token });
    expect(response.status, path).toBe(200);
    expect(data, path).toEqual([]);
  }

  const write = await api("/rest/v1/institute_members", {
    method: "POST", key: anonKey, bearer: token,
    body: { institute_id: fixtures.instituteB.id, user_id: fixtures.users.studentA.id, role: "admin", status: "active" },
    prefer: "return=representation"
  });
  expect([401, 403]).toContain(write.response.status);
});

test("invite action sends an email to the local inbox and the recipient accepts it", async ({ page }) => {
  const recipientEmail = `e2e-invite-${suffix}@example.test`;
  await login(page, fixtures.users.adminA);
  await page.goto("/institute/invite");
  await page.getByLabel("Full name (optional)").fill("Invited E2E Student");
  await page.getByLabel("Email address").fill(recipientEmail);
  await page.getByLabel("Role").selectOption("student");
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText("If the address is eligible, an invitation has been prepared.")).toBeVisible();

  const mail = await waitForMail(recipientEmail, /invite|invitation|confirm/i);
  const inviteUrl = extractActionUrl(mail.raw, "invite");
  await page.goto(inviteUrl);
  await expect(page).toHaveURL(/\/auth\/accept-invite/);
  await page.getByLabel("Create password").fill("New-Invite-Password-2026!");
  await page.getByLabel("Confirm password").fill("New-Invite-Password-2026!");
  await page.getByRole("button", { name: "Accept invitation" }).click();
  await expect(page).toHaveURL(/\/(student|dashboard)$/);
  await expect(page.getByText(fixtures.instituteA.name, { exact: true })).toBeVisible();
});

test("existing account receives a secure invitation link and accepts without a duplicate Auth account", async ({ page }) => {
  const existing = fixtures.users.studentB;
  await login(page, fixtures.users.adminA);
  await page.goto("/institute/invite");
  await page.getByLabel("Full name (optional)").fill("Existing Institute Student");
  await page.getByLabel("Email address").fill(existing.email);
  await page.getByLabel("Role").selectOption("student");
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText("If the address is eligible, an invitation has been prepared.")).toBeVisible();

  const mail = await waitForMail(existing.email, /magic|sign in|login|invitation/i);
  const inviteUrl = extractActionUrl(mail.raw, "magiclink");
  await page.goto(inviteUrl);
  await expect(page).toHaveURL(/\/auth\/accept-invite/);
  await page.getByLabel("Create password").fill("Existing-Invite-Password-2026!");
  await page.getByLabel("Confirm password").fill("Existing-Invite-Password-2026!");
  await page.getByRole("button", { name: "Accept invitation" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Choose an institute" })).toBeVisible();

  const instituteAForm = page.locator("form").filter({ hasText: fixtures.instituteA.name });
  await instituteAForm.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByText(fixtures.instituteA.name, { exact: true })).toBeVisible();
});
test("password recovery sends a local email and completes the browser callback", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email address").fill(fixtures.users.recovery.email);
  await page.getByRole("button", { name: "Send recovery link" }).click();
  await expect(page.getByText("If an account matches that address, a recovery email will be sent. Check your inbox and spam folder.")).toBeVisible();

  const mail = await waitForMail(fixtures.users.recovery.email, /reset|recover|password/i);
  const recoveryUrl = extractActionUrl(mail.raw, "recovery");
  await page.goto(recoveryUrl);
  await expect(page).toHaveURL(/\/reset-password/);
  await page.getByLabel("New password").fill("Updated-Recovery-Password-2026!");
  await page.getByLabel("Confirm password").fill("Updated-Recovery-Password-2026!");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page).toHaveURL(/\/(student|dashboard)$/);
});

// Keep assertions tied to the exact success text and form control to avoid global UI status collisions.
test("institute admin can manage institute-scoped people, academics and enrolments", async ({ page }) => {
  const yearName = `E2E Academic Year ${suffix}`;
  const courseName = `E2E Course ${suffix}`;
  const className = `E2E Class ${suffix}`;
  const batchName = `E2E Batch ${suffix}`;
  const subjectName = `E2E Subject ${suffix}`;
  const topicName = `E2E Topic ${suffix}`;

  await login(page, fixtures.users.adminA);
  await expect(page).toHaveURL(/\/institute$/);

  await page.goto("/institute/people");
  await expect(page.getByRole("heading", { name: "People & access" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent activity" })).toBeVisible();

  const otherAdminLookup = await api(`/rest/v1/institute_members?select=id&institute_id=eq.${fixtures.instituteA.id}&user_id=eq.${fixtures.users.adminOther.id}`);
  const otherAdminMembershipId = otherAdminLookup.data[0].id;
  await expect(page.locator(`input[name="member_id"][value="${otherAdminMembershipId}"]`)).toHaveCount(0);

  const studentMembershipLookup = await api(`/rest/v1/institute_members?select=id&institute_id=eq.${fixtures.instituteA.id}&user_id=eq.${fixtures.users.studentA.id}`);
  const studentMembershipId = studentMembershipLookup.data[0].id;
  const studentMembershipForm = page.locator("form").filter({
    has: page.locator(`input[name="member_id"][value="${studentMembershipId}"]`)
  });
  await studentMembershipForm.getByRole("button", { name: "Suspend" }).click();
  await expect(studentMembershipForm.getByRole("button", { name: "Reactivate" })).toBeVisible();
  const reactivatedForm = page.locator("form").filter({
    has: page.locator(`input[name="member_id"][value="${studentMembershipId}"]`)
  });
  await reactivatedForm.getByRole("button", { name: "Reactivate" }).click();
  await expect(reactivatedForm.getByRole("button", { name: "Suspend" })).toBeVisible();

  await page.goto("/institute/academics");
  await expect(page.getByRole("heading", { name: "Academic structure" })).toBeVisible();
  await page.getByLabel("Year name").fill(yearName);
  await page.getByLabel("Start date").fill("2026-04-01");
  await page.getByLabel("End date").fill("2027-03-31");
  await page.getByRole("button", { name: "Add year" }).click();
  await expect(page.getByText("Record created.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Set active" }).click();
  await expect(page.getByRole("button", { name: "Deactivate" })).toBeVisible();

  await page.getByLabel("Course name").fill(courseName);
  await page.getByLabel("Course code (optional)").fill(`C-${suffix}`);
  await page.getByRole("button", { name: "Add course" }).click();
  await expect(page.getByText(courseName)).toBeVisible();
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByRole("button", { name: "Restore" })).toBeVisible();
  await page.getByRole("button", { name: "Restore" }).click();

  await page.getByLabel("Class name").fill(className);
  const yearOption = page.locator('select[name="academic_year_id"] option').filter({ hasText: yearName }).first();
  const yearOptionValue = await yearOption.getAttribute("value");
  expect(yearOptionValue).toBeTruthy();
  await page.locator('select[name="academic_year_id"]').selectOption(yearOptionValue);
  await expect(page.locator('select[name="academic_year_id"]')).toHaveValue(yearOptionValue);
  await page.getByRole("button", { name: "Add class" }).click();
  await expect(page.getByText("Record created.", { exact: true })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: className })).toBeVisible();

  await page.getByLabel("Batch name").fill(batchName);
  await page.getByLabel("Class").last().selectOption({ label: className });
  await page.getByRole("button", { name: "Add batch" }).click();
  await expect(page.getByText(batchName)).toBeVisible();

  await page.getByLabel("Subject name").fill(subjectName);
  await page.getByRole("button", { name: "Add subject" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: subjectName })).toBeVisible();
  const subjectOptionValue = await page.locator('select[name="subject_id"] option').filter({ hasText: subjectName }).first().getAttribute("value");
  expect(subjectOptionValue).toBeTruthy();

  await page.getByLabel("Topic title").fill(topicName);
  await page.locator('select[name="subject_id"]').selectOption({ label: subjectName });
  await page.getByRole("button", { name: "Add topic" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: topicName })).toBeVisible();

  await page.goto("/institute/enrolments");
  await expect(page.getByRole("heading", { name: "Student enrolment" })).toBeVisible();
  await page.locator('select[name="student_user_id"]').selectOption(fixtures.users.studentA.id);
  await page.locator('select[name="academic_year_id"]').selectOption({ label: yearName });
  const classOption = page.locator('select[name="class_id"] option').filter({ hasText: className }).first();
  const classOptionValue = await classOption.getAttribute("value");
  expect(classOptionValue).toBeTruthy();
  await page.locator('select[name="class_id"]').selectOption(classOptionValue);
  const batchOption = page.locator('select[name="batch_id"] option').filter({ hasText: batchName }).first();
  const batchOptionValue = await batchOption.getAttribute("value");
  expect(batchOptionValue).toBeTruthy();
  await page.locator('select[name="batch_id"]').selectOption(batchOptionValue);
  await page.getByRole("button", { name: "Enrol student" }).click();
  await expect(page.getByText("Student enrolled successfully.", { exact: true })).toBeVisible();
  await expect(page.locator("section").filter({ has: page.getByRole("heading", { name: "Current enrolments" }) }).getByText(yearName, { exact: false })).toBeVisible();

  const assignmentInsert = await api("/rest/v1/teacher_assignments", {
    method: "POST",
    body: {
      institute_id: fixtures.instituteA.id, teacher_user_id: fixtures.users.teacherA.id,
      class_id: classOptionValue, batch_id: batchOptionValue, subject_id: subjectOptionValue,
      created_by: fixtures.users.adminA.id
    },
    prefer: "return=representation"
  });
  expect(assignmentInsert.response.status, JSON.stringify(assignmentInsert.data)).toBe(201);
  const assignmentId = assignmentInsert.data[0].id;

  await page.goto("/institute");
  await page.getByRole("button", { name: "Sign out" }).click();
  await login(page, fixtures.users.teacherA);
  await page.goto("/teacher/assessments");
  await page.getByLabel("Teaching assignment").selectOption(assignmentId);
  await page.getByLabel("Assessment title").fill(`E2E Maths Quiz ${suffix}`);
  await page.getByLabel("Question").fill("What is 2 + 2?");
  await page.getByRole("textbox", { name: "Option 1" }).fill("3");
  await page.getByRole("textbox", { name: "Option 2" }).fill("4");
  await page.getByRole("textbox", { name: "Option 3" }).fill("5");
  await page.getByRole("textbox", { name: "Option 4" }).fill("6");
  await page.getByLabel("Correct option").selectOption("1");
  await page.getByLabel("Explanation shown after submission (optional)").fill("Adding two and two gives four.");
  await page.getByRole("button", { name: "Publish assessment" }).click();
  await expect(page.getByRole("status")).toContainText("Assessment published. It is now available to students in the assigned class.");

  await page.getByRole("button", { name: "Sign out" }).click();
  await login(page, fixtures.users.studentA);
  await page.goto("/student");
  await page.getByLabel("I understand and agree to use AI tutoring").check();
  await page.getByRole("button", { name: "Enable AI Teacher" }).click();
  await expect(page.getByRole("button", { name: "Use voice" })).toBeDisabled();
  await expect(page.getByText("Your browser may process speech; this app does not save audio.")).toBeVisible();
  await page.goto("/student/assessments");
  await expect(page.getByRole("heading", { name: "Practice & assessments" })).toBeVisible();
  await expect(page.getByText("What is 2 + 2?")).toBeVisible();
  await page.locator('input[type="radio"]').nth(1).check();
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByText("1 / 1", { exact: true })).toBeVisible();
  await expect(page.getByText("Adding two and two gives four.")).toBeVisible();

  await page.goto("/student/progress");
  await expect(page.getByRole("heading", { name: "My learning progress" })).toBeVisible();
  await expect(page.getByText("E2E Maths Quiz " + suffix)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await login(page, fixtures.users.teacherA);
  await page.goto("/teacher/assessments/results");
  await expect(page.getByRole("heading", { name: "Class progress overview" })).toBeVisible();
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
});

test("student can withdraw AI tutoring consent and verify it is revoked", async ({ page }) => {
  await login(page, fixtures.users.studentA);
  await page.goto("/student");
  await expect(page.getByRole("button", { name: "Withdraw consent" })).toBeVisible();
  await page.getByRole("button", { name: "Withdraw consent" }).click();
  await expect(page.getByText("Privacy before you begin")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enable AI Teacher" })).toBeVisible();

  const consent = await api(
    `/rest/v1/consent_records?select=status,withdrawn_at&institute_id=eq.${fixtures.instituteA.id}&user_id=eq.${fixtures.users.studentA.id}&consent_type=eq.ai_tutoring&order=recorded_at.desc&limit=1`
  );
  expect(consent.response.status, JSON.stringify(consent.data)).toBe(200);
  expect(consent.data[0]?.status).toBe("withdrawn");
  expect(consent.data[0]?.withdrawn_at).toBeTruthy();

  await page.reload();
  await expect(page.getByText("Privacy before you begin")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send question" })).toHaveCount(0);
});
