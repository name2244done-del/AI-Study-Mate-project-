import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const baseUrl = (process.env.SUPABASE_URL || process.env.API_URL || "").replace(/\/$/, "");
const anonKey = process.env.SUPABASE_ANON_KEY || process.env.ANON_KEY || "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY || "";

assert.ok(baseUrl, "Missing local Supabase API URL (SUPABASE_URL/API_URL)");
assert.ok(anonKey, "Missing local Supabase anon key (SUPABASE_ANON_KEY/ANON_KEY)");
assert.ok(serviceKey, "Missing local Supabase service role key (SUPABASE_SERVICE_ROLE_KEY/SERVICE_ROLE_KEY)");
assert.match(baseUrl, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/, "Refusing to run Auth integration tests against a non-local URL");

const email = `phase2-${randomUUID()}@example.test`;
const initialPassword = `Initial-${randomUUID()}-Aa9!`;
const invitedPassword = `Invited-${randomUUID()}-Bb8!`;
const recoveredPassword = `Recovered-${randomUUID()}-Cc7!`;

async function request(path, { method = "GET", key = anonKey, bearer, body, expected = [200] } = {}) {
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = { raw }; }
  assert.ok(expected.includes(response.status),
    `${method} ${path}: expected HTTP ${expected.join("/")} but received ${response.status}: ${JSON.stringify(data)}`);
  return { response, data };
}

async function generateLink(type) {
  const { data } = await request("/auth/v1/admin/generate_link", {
    method: "POST",
    key: serviceKey,
    body: {
      type,
      email,
      password: type === "invite" ? undefined : undefined,
      options: { redirectTo: "http://localhost:3000/auth/callback" }
    }
  });
  const tokenHash = data?.properties?.hashed_token || data?.hashed_token;
  assert.ok(tokenHash, `Local Auth did not return a hashed token for ${type}`);
  return tokenHash;
}

async function verifyToken(type, tokenHash) {
  const { data } = await request("/auth/v1/verify", {
    method: "POST",
    body: { type, token_hash: tokenHash }
  });
  assert.ok(data.access_token, `${type} verification did not return an access token`);
  assert.ok(data.user?.id, `${type} verification did not return a user`);
  return data;
}

async function updatePassword(accessToken, password) {
  await request("/auth/v1/user", {
    method: "PUT",
    bearer: accessToken,
    body: { password }
  });
}

let userId;
try {
  console.log("1/7 Generate a local invite token through the Auth admin API");
  const inviteHash = await generateLink("invite");

  console.log("2/7 Verify the invitation token and establish a session");
  const invited = await verifyToken("invite", inviteHash);
  userId = invited.user.id;

  console.log("3/7 Set the invited user's password and authenticate");
  await updatePassword(invited.access_token, invitedPassword);
  const signedIn = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password: invitedPassword }
  });
  assert.equal(signedIn.data.user?.id, userId, "Password login returned a different user");

  console.log("4/7 Confirm invalid credentials are rejected");
  await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password: "Definitely-Wrong-Password-123!" },
    expected: [400, 401]
  });

  console.log("5/7 Generate and verify a local password-recovery token");
  const recoveryHash = await generateLink("recovery");
  const recovered = await verifyToken("recovery", recoveryHash);
  assert.equal(recovered.user.id, userId, "Recovery token resolved to a different user");

  console.log("6/7 Update password after recovery and sign in with the new password");
  await updatePassword(recovered.access_token, recoveredPassword);
  const recoveredSignIn = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password: recoveredPassword }
  });
  assert.equal(recoveredSignIn.data.user?.id, userId, "Recovered login returned a different user");

  console.log("7/7 Sign out and verify unauthenticated user lookup is rejected");
  await request("/auth/v1/logout", {
    method: "POST",
    bearer: recoveredSignIn.data.access_token,
    expected: [204]
  });
  await request("/auth/v1/user", { expected: [401, 403] });

  console.log("PASS: local Supabase Auth invite-token, token-verification, password-login, invalid-login, recovery, password-update, and sign-out checks.");
  console.log("NOTE: tokens were generated through the local Auth admin API; external SMTP/inbox delivery was not tested.");
} finally {
  if (userId) {
    await request(`/auth/v1/admin/users/${userId}`, {
      method: "DELETE",
      key: serviceKey,
      expected: [200, 204]
    }).catch((error) => {
      console.error("WARNING: unable to remove disposable local Auth user:", error.message);
    });
  }
}
