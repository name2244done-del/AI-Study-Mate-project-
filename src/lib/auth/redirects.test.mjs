import assert from "node:assert/strict";
import { test } from "node:test";
import { getRoleHome, getSafeAuthNext } from "./redirects.ts";
import { canInviteRole } from "./permissions.ts";

test("maps institute roles to their intended dashboards", () => {
  assert.equal(getRoleHome("owner"), "/institute");
  assert.equal(getRoleHome("admin"), "/institute");
  assert.equal(getRoleHome("teacher"), "/teacher");
  assert.equal(getRoleHome("student"), "/student");
  assert.equal(getRoleHome("unknown"), "/access-pending");
});

test("only permits fixed internal auth callback destinations", () => {
  assert.equal(getSafeAuthNext("/auth/accept-invite"), "/auth/accept-invite");
  assert.equal(getSafeAuthNext("/reset-password"), "/reset-password");
  assert.equal(getSafeAuthNext("https://attacker.example"), "/dashboard");
  assert.equal(getSafeAuthNext("//attacker.example"), "/dashboard");
  assert.equal(getSafeAuthNext(null), "/dashboard");
});

test("enforces invitation role boundaries", () => {
  assert.equal(canInviteRole("owner", "student"), true);
  assert.equal(canInviteRole("owner", "teacher"), true);
  assert.equal(canInviteRole("owner", "admin"), true);
  assert.equal(canInviteRole("admin", "student"), true);
  assert.equal(canInviteRole("admin", "teacher"), true);
  assert.equal(canInviteRole("admin", "admin"), false);
  assert.equal(canInviteRole("teacher", "student"), false);
  assert.equal(canInviteRole("student", "teacher"), false);
  assert.equal(canInviteRole("platform_admin", "owner"), false);
});
