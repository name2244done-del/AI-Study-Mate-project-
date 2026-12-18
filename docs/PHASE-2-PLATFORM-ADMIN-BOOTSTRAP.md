# Platform administrator bootstrap and access

## Security model

- Platform administrator membership is stored only in `private.platform_admins`.
- No browser role, user metadata field, URL parameter, or institute role grants platform-wide access.
- The app checks the signed-in user's identity through `public.is_platform_admin()`, which returns only a boolean.
- The private table remains inaccessible to browser clients. Do not add public read or write policies.
- There is intentionally no self-service platform-admin promotion endpoint.

## First administrator bootstrap

This is a one-time operator procedure after the Phase 1 schema and Phase 2 function migration have been reviewed and applied to the intended environment:

1. Create/invite the intended operator account in Supabase Authentication.
2. Confirm the operator has verified access to that email account.
3. In the Supabase SQL Editor, run the following after replacing the placeholder with the exact Auth user UUID from the Auth Users page:

```sql
insert into private.platform_admins (user_id, granted_by)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid, null)
on conflict (user_id) do nothing;
```

4. Verify the row exists using the SQL Editor. Never expose this table through the public API.
5. Sign in as that operator and open `/platform-admin`. The page must deny access to every non-platform-admin account.

To revoke access, delete only the intended row from `private.platform_admins` through the SQL Editor. Record the operator, reason, and time in the organization's change log.

## Environment boundary

Do not run this procedure against production until the owner explicitly approves the hosted migration and identifies the initial operator account. Do not paste service-role keys or passwords into chat, source code, GitHub issues, or logs.


## Required Auth configuration before pilot

These are manual environment gates; they have not been changed in the hosted Supabase project:

1. Disable public sign-ups in Supabase Authentication settings. Keep administrator-issued invitations enabled.
2. Set the Auth Site URL to the approved application origin.
3. Allow only the exact application callback URLs required for invite and recovery flows.
4. Configure reliable email delivery/SMTP and verify invite and recovery templates use the callback route.
5. Set the public Supabase URL/publishable key and server-only Supabase secret in the hosting provider's environment settings. Never place the secret in a NEXT_PUBLIC_ variable or source control.
6. Test invitation and recovery emails using disposable accounts before a pilot.

Do not apply these settings until the owner approves the target environment and pilot window.
