# Sunny Planner — Security Specification (Phase 0)

## Data Invariants
1. Every document across all 11 subcollections lives strictly under `/users/{userId}/...` and belongs to exactly one owner (`ownerId == userId == request.auth.uid`).
2. Every write requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
3. Every single-document ID path variable passes `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length 1–128).
4. Every `create` verifies exact required + allowed keys (`hasAll` + `hasOnly`), `createdAt == request.time`, `updatedAt == request.time` (settings only tracks `updatedAt == request.time`), strict field types, enums, regexes, numeric bounds, and string/array length limits.
5. Every `update` begins with `isValid[Entity](incoming())`, locks `ownerId` and `createdAt` immutable, requires `updatedAt == request.time`, and restricts changed fields via `incoming().diff(existing()).affectedKeys().hasOnly([...])`.
6. Every `list` rule enforces `resource.data.ownerId == request.auth.uid` and `isOwner(userId)` — never delegating query filtering to the client.
7. Default-deny catch-all closes every unspecified path (`match /{document=**} { allow read, write: if false; }`).

## Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Cross-user read: User A reads `/users/{userB}/tasks/t1`.
2. Spoofed owner on create: User A writes `/users/{userA}/tasks/t1` with `ownerId: userB`.
3. Shadow field injection: Adding `isAdmin: true` to a `Task` create or update.
4. Unverified email write: Authenticated user with `email_verified: false` creates a `JournalEntry`.
5. ID poisoning: Document ID containing spaces, slashes, or >128 chars.
6. Client-forged timestamp: Setting `createdAt` or `updatedAt` to a past timestamp instead of `request.time`.
7. Owner mutation on update: Changing `ownerId` during a `Plan` update.
8. Invalid enum value: Writing `status: "hacked"` to a `Plan` or `skyMode: "lava"` to `PlannerSettings`.
9. Denial-of-wallet string overflow: Writing a 10,000-character string to `Task.title` or `JournalEntry.body`.
10. Unbounded array abuse: Writing 100 entries into `JournalEntry.tags` (max 6) or `Plan.milestones` (max 10).
11. Unauthenticated list scrape: Reading `/users/{userA}/transactions` without auth.
12. Value poisoning on allowed key: Setting `Task.completed` to `"yes"` or `Transaction.amount` to `-500`.
