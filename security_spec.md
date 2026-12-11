# Security Specification — Cineva Firestore Rules

## 1. Data Invariants
1. A `users/{userId}` document may only be read or modified by its owner (`request.auth.uid == userId`) or a verified admin. Self-created profiles must enforce `role == "viewer"` and `uid == request.auth.uid`.
2. Users cannot escalate their own privileges (`role` cannot be changed to `"admin"` by a non-admin, and `/admins/{userId}` cannot be written by non-admins).
3. `watchlists/{watchlistId}` and `watchProgress/{progressId}` items strictly belong to `request.auth.uid` (`userId == request.auth.uid` on read, list, create, update, and delete).
4. `titles/{titleId}`, `categories/{categoryId}`, `genres/{genreId}`, and `appSettings/{settingId}` may only be created, updated, or deleted by verified admins (`email_verified == true` + admin record or bootstrapped admin email).
5. `contentSources/{sourceId}` contains licensed provider references and may ONLY be read or written by verified admins from the client; public/viewer playback checks must pass through the server `/api/titles/:id/sources` entitlement check.
6. Every document ID path variable must satisfy `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars), and every string and array field must enforce explicit `.size()` bounds.
7. Every `createdAt`/`addedAt`/`updatedAt` timestamp must equal `request.time` (server timestamp).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/u1`**: Anonymous caller attempts `get` on `/users/u1`.
2. **Cross-user PII read on `/users/u2`**: Signed-in user `u1` attempts `get` on `/users/u2`.
3. **Self-assigned admin role on create `/users/u1`**: Caller sends `{ uid: "u1", role: "admin", ... }`.
4. **Shadow field injection on `/watchlists/w1`**: Caller sends valid watchlist item plus `{ isAdminOverride: true }`.
5. **Cross-user watchlist list query**: User `u1` runs `list` on `/watchlists` without `where('userId', '==', 'u1')`.
6. **Cross-user watchlist create**: User `u1` writes `/watchlists/w2` with `{ userId: "u2", ... }`.
7. **Unverified email admin spoof**: User with `email: "malikabulhassan99@gmail.com"` and `email_verified: false` attempts write on `/titles/t1`.
8. **Guest write on `/titles/t1`**: Standard viewer attempts to publish or edit a catalog title.
9. **Public read on `/contentSources/s1`**: Non-admin viewer attempts `get` on `/contentSources/s1` to scrape stream references.
10. **ID poisoning on `/watchlists/../../evil`**: Path variable fails `isValidId()`.
11. **1MB string DoS on `/users/u1` `displayName`**: String exceeds `maxLength: 100`.
12. **Client-forged timestamp on `/watchlists/w1`**: `addedAt` is a client date instead of `request.time`.
