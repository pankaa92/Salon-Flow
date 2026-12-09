# SalonFlow Firestore Security Specification

## Data Invariants
1. Customer PII (`appointments`, `customers`, `payments`, `appointment_events`, `notifications`, `staff_leaves`) is strictly unreadable by unauthenticated visitors or non-admin users.
2. Public slot availability checks read only non-PII `slot_locks` and `staff_blocks` documents.
3. Public appointment creation must set `status == 'pending'`, `paymentStatus == 'unpaid'`, `paidAmount == 0`, `source == 'online'`, valid `staffId` existing in `/staff`, and exact `request.time` timestamps.
4. Overlapping stylist bookings are prevented atomically via `slot_locks/{lockId}` create rules (`!exists(...)` on deterministic `{staffId}_{dateStr}_{startMinutes}` lock keys).
5. Only verified admin/owner accounts (`request.auth.token.email_verified == true` matching bootstrapped owner or active `/profiles/{uid}`) can mutate salon catalog, staff, pricing, payment status, or appointment status.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/list on `/appointments` -> Denied.
2. Unauthenticated read/list on `/customers` -> Denied.
3. Unauthenticated read/list on `/payments` -> Denied.
4. Public appointment create with `status: "confirmed"` or `paymentStatus: "paid"` -> Denied.
5. Public appointment create with shadow field `isVipApproved: true` -> Denied.
6. Public appointment create with oversized 20KB `specialRequests` string -> Denied.
7. Public appointment create referencing non-existent `staffId: "fake_stylist"` -> Denied.
8. Concurrent/duplicate `slot_locks` create on an already-locked `{staffId}_{dateStr}_{startMinutes}` -> Denied.
9. Unverified email spoofing admin email (`email_verified: false`) attempting write on `/services` -> Denied.
10. Signed-in non-admin user attempting self-promotion via `/profiles/{uid}` with `role: "owner"` -> Denied.
11. Public read of inactive service (`isActive: false`) in `/services` -> Denied.
12. Public update or delete of `/salon_settings/main` -> Denied.
