# Security Specification — Robur Jiu Jitsu Social

## 1. Access Control & Roles
- **Super Administrator (`isSuperAdmin`)**: Bootstrapped via verified email `alemqsantos@gmail.com`. Only the Super Administrator can create or delete documents in `/admins/{uid}` (granting or revoking administrator privileges).
- **Administrator (`isAdmin`)**: Any user who is `isSuperAdmin()` OR has an existing document `/admins/$(request.auth.uid)`. Administrators can moderate posts, stories, training schedules, and athlete belts/profiles, but cannot revoke another administrator's role.
- **Authenticated Athlete (`isAuthenticated`)**: Signed-in user with a valid Firebase Auth UID.

## 2. Collection Policies & Invariants
1. **`/test/{testId}`**:
   - Read-only connectivity probe document (`/test/connection`) used by `testConnection()` on boot. No writes allowed (`allow write: if false;`).
2. **`/admins/{uid}`**:
   - Read: Any authenticated user.
   - Create/Update/Delete: Strictly `isSuperAdmin()` with full field & length validation.
3. **`/athletes_public/{athleteId}`**:
   - Public athlete profile containing zero PII (no `email` or `password` fields allowed in `hasOnly`).
   - Read: Authenticated users.
   - Create: Owner (`request.resource.data.uid == request.auth.uid`) or `isAdmin()`.
   - Update: Owner (cannot change `uid` or `unit` once created — Sede is permanently locked after registration, nor self-promote `isAdmin`) or `isAdmin()`.
   - Delete: `isAdmin()`.
4. **`/users_private/{uid}`**:
   - Contains private email and Gmail verification status.
   - Read/Create/Update: Strictly `isOwner(uid)` or `isAdmin()`.
   - Delete: `isSuperAdmin()`.
5. **`/posts/{postId}` & `/stories/{storyId}`**:
   - Read: Authenticated users.
   - Create: Authenticated user where `request.resource.data.authorUid == request.auth.uid`.
   - Update: Author (`resource.data.authorUid == request.auth.uid`), `isAdmin()`, or authenticated community interaction (likes/comments/reactions while keeping `authorUid`, `id`, and `unit` immutable).
   - Delete: Author (`resource.data.authorUid == request.auth.uid`) or `isAdmin()`.
6. **`/schedule_sessions/{sessionId}`**:
   - Read: Authenticated users.
   - Create/Delete: `isAdmin()`.
   - Update: `isAdmin()` or authenticated athlete performing a check-in (`id`, `unit`, `title`, `instructor`, `dayOfWeek`, `timeRange` remain immutable).
