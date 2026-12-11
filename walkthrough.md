# Security Summary

**Reviewed Files**: 26
**Issues Resolved**: 7

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Admin Email in Client Code | `src/services/profileService.ts` | 19 | The primary administrator email was embedded in frontend profile creation code to pre-label new profiles as admin. | Medium | Fixed | Removed `BOOTSTRAP_ADMIN_EMAIL` from the client bundle; self-created profiles now default to `viewer`, while administrator checks remain enforced exclusively on the server (`/api/profile` and `requireAdmin`) and in Firestore security rules. |
| Permissive Stream & Media URL Checks | `server/routes/api.ts`, `server/services/entitlementService.ts` | 388, 97 | Stream references and catalog media/trailer fields previously relied on basic length or `https://` prefix checks without blocking credentials or loopback/private network hosts. | High | Fixed | Added `isSafeExternalHttpsUrl` and `isSafeMediaReference` in `server/utils/security.ts` using strict `URL` parsing to require `https:`, reject embedded credentials, and block loopback/private/link-local hosts across server APIs, entitlement checks, `AuthorizedPlayer.tsx`, `TrailerModal.tsx`, and `src/utils/media.ts`. |
| Missing Same-Origin Check on Mutating APIs | `server/routes/api.ts` | 29 | State-changing `/api/*` endpoints accepted browser requests without verifying `Origin` / `Sec-Fetch-Site` consistency against the trusted host. | Medium | Fixed | Added `requireSameOrigin` middleware across `apiRouter` so cross-origin `POST`, `PUT`, `PATCH`, and `DELETE` requests from untrusted origins are rejected with `403 ORIGIN_FORBIDDEN`. |
| Missing CSP, HSTS & Framework Banner Suppression | `server.ts`, `api/index.ts`, `vercel.json` | 14, 15 | Express exposed `X-Powered-By`, and responses lacked a `Content-Security-Policy` (CSP), `Cross-Origin-Opener-Policy`, and production `Strict-Transport-Security`. | Medium | Fixed | Disabled `x-powered-by`, reduced JSON payload limit from `512kb` to `128kb`, and enforced CSP, `COOP: same-origin-allow-popups`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and production HSTS/`X-Frame-Options: DENY`. |
| Unbounded Rate-Limiter & Cache Maps / Missing Catalog Route Limits | `server/services/authMiddleware.ts`, `server/services/tmdbService.ts`, `server/routes/api.ts` | 110, 19 | Rate-limiter buckets and TMDB cache maps grew without eviction bounds, and `/api/titles/:id/sources` plus catalog listing endpoints lacked request throttling. | Medium | Fixed | Added capacity-bounded pruning to `rateBucket` (`MAX_RATE_ENTRIES = 5000`) and TMDB cache (`MAX_CACHE_ENTRIES = 500`), added `X-RateLimit-*` / `Retry-After` headers, and applied `rateLimit` middleware to `/artwork`, `/home`, `/titles`, `/categories`, and `/titles/:id/sources`. |
| AI Prompt Hygiene & Output Bounds | `server/services/recommendationService.ts`, `server/routes/api.ts` | 148, 462 | Chat prompts and language parameters allowed control characters and lacked explicit prompt-boundary isolation and response field clamping. | Medium | Fixed | Stripped ASCII control characters on inputs and outputs via `stripControlChars`, validated `preferredLanguage` against ISO language codes, capped conversation context to the latest 12 turns, strengthened `systemInstruction` boundaries, and clamped model output lengths/years. |
| Firestore URL Schema & PII Error Logging | `firestore.rules`, `src/services/firebase.ts` | 49, 48 | Firestore rules checked string length on URL fields (`photoURL`, `posterPath`, `backdropPath`, `trailerUrl`, `sourceReference`) without HTTPS/media-path pattern checks, and client error payloads included user email addresses in production. | Medium | Fixed | Added `isSafeHttpsUrl`, `isSafeMediaRef`, `watchProgress` numeric upper bounds (`<= 86400`), and email identity verification in `firestore.rules`; redacted raw email PII in `handleFirestoreError` for production builds. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/services/tmdbService.ts`, `server/services/recommendationService.ts` | `GEMINI_API_KEY`, `TMDB_API_KEY`, and `TMDB_READ_ACCESS_TOKEN` are read strictly from server `process.env` and never bundled into browser code. |
| Authentication & Admin RBAC | `server/services/authMiddleware.ts` | Every protected/admin route verifies Firebase ID tokens via `firebase-admin/auth` (`verifyIdToken`) and checks verified admin emails (`ADMIN_EMAILS`). |
| Database Access Control | `firestore.rules` | Default-deny catch-all rule, strict owner isolation (`users`, `watchlists`, `watchProgress`), admin-only write gates, email-verified user requirement, and ESLint security rules verification (`npx eslint firestore.rules`). |
| Licensed Playback Gating | `server/services/entitlementService.ts`, `src/components/movies/AuthorizedPlayer.tsx` | Full video playback remains disabled unless a licensed, non-expired, territory-matched, public HTTPS stream URL is verified server-side and re-checked client-side before mounting `Hls` or `<video>`. |
| Safe React Rendering | `src/components/**` | All catalog titles, overviews, search queries, and AI Concierge replies render through React's built-in text escaping with zero raw HTML injection sinks. |
| Dependency Hygiene | `package.json`, `bun.lock` | Audited 507 resolved dependencies via `bun audit` with zero known vulnerabilities reported. |

---

## PoC Verification

### 1. Cross-Origin State-Changing API Request Blocking
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Origin Verification on Mutating Endpoints |
| Impact | Medium |
| Affected File | `server/utils/security.ts`, `server/routes/api.ts:29` |
| Test Scenario | `POST /api/recommendations/chat` sent with spoofed cross-site header `Origin: https://evil.example` |

#### How It Was Fixed
Added `requireSameOrigin` middleware to `apiRouter` before all route handlers so mutating methods (`POST`, `PUT`, `PATCH`, `DELETE`) verify `Sec-Fetch-Site` and compare `Origin` against the request host and configured trusted site URLs.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/recommendations/chat` enters `apiRouter.use(requireSameOrigin)` (`server/routes/api.ts:29`). | Request intercepted |
| 2 | `requireSameOrigin` (`server/utils/security.ts`) parses `Origin: https://evil.example` and checks `getTrustedOriginHosts(req)`. | Host `evil.example` is not in trusted hosts |
| 3 | Middleware responds with HTTP `403` and `{ code: "ORIGIN_FORBIDDEN" }` without reaching Gemini handlers. | **Blocked Safely** |

#### Conclusion
**Fix Verified** - Cross-origin state-changing requests to `/api/*` are rejected before executing route handlers or consuming upstream AI quota.

---

### 2. Stream & Media URL Origin Confinement
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated External Stream / Media URLs |
| Impact | High |
| Affected File | `server/utils/security.ts`, `server/routes/api.ts`, `server/services/entitlementService.ts`, `src/components/movies/AuthorizedPlayer.tsx` |
| Test Scenario | Admin source payload containing `sourceReference: "http://169.254.169.254/latest/meta-data/"` or `https://user:pass@localhost/stream.m3u8` |

#### How It Was Fixed
Replaced prefix-only `.startsWith('https://')` checks with `isSafeExternalHttpsUrl`, enforcing `https:`, forbidding embedded URL credentials, and rejecting loopback, private IPv4/IPv6 ranges, link-local addresses, and single-label internal hostnames across API validation, entitlement checks, Firestore rules, and the client player.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives at `POST /api/admin/sources` (`server/routes/api.ts`) after `requireAdmin` verifies the admin token. | Admin-authenticated payload enters Zod schema |
| 2 | `sourceReference` runs `isSafeExternalHttpsUrl(...)` (`server/utils/security.ts`). | Fails `protocol === 'https:'` or triggers `isPrivateOrLocalHostname("169.254.169.254")` |
| 3 | Request returns HTTP `400` (`INVALID_BODY`); even in `verifyPlaybackEntitlement` or `AuthorizedPlayer.tsx`, non-public or credentialed URLs are denied. | **Blocked Safely** |

#### Conclusion
**Fix Verified** - Private-network, non-HTTPS, and malformed URLs are rejected across backend APIs, Firestore validation rules, and browser media players.

---

### 3. Protected Admin Access & AI Prompt Sanitization
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthenticated Admin Access & Unsanitized Prompt Control Characters |
| Impact | High / Medium |
| Affected File | `server/services/authMiddleware.ts`, `server/routes/api.ts`, `server/services/recommendationService.ts` |
| Test Scenario | (A) Unauthenticated `GET /api/admin/summary`; (B) `POST /api/recommendations/chat` containing ASCII control characters or invalid `preferredLanguage` |

#### How It Was Fixed
`requireAdmin` verifies Firebase ID tokens via `firebase-admin/auth` before serving `/api/admin/*`, and `/api/recommendations/chat` strips control characters with `stripControlChars`, validates `preferredLanguage` with a strict language-code regex, enforces prompt isolation rules, and bounds response strings.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/admin/summary` without a Bearer token enters `requireAdmin` -> `requireAuth` (`server/services/authMiddleware.ts:48`). | Missing `Authorization: Bearer` header detected -> HTTP `401` |
| 2 | `POST /api/recommendations/chat` with `messages: [{ role: "user", text: "\u0000\u0007" }]` enters `chatSchema.safeParse` (`server/routes/api.ts`). | `stripControlChars` yields `""`, failing `.min(1)` -> HTTP `400` |
| 3 | Valid user prompts are stripped of control chars, bounded to 600 chars across the latest 12 turns, and isolated inside `recommendationService.ts`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Protected admin endpoints enforce server-side token verification, and AI recommendation prompts reject control-character payloads while keeping output bounds tight.
