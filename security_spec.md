# Dompet Detective Security Specification (Phase 0 TDD)

## 1. Security Architecture & Privacy Invariants

1. **Offline-First Financial Vault Isolation**:
   - All personal financial records (account balances, transaction amounts, transaction notes, savings goals, category budgets, debts/receivables) remain locally in IndexedDB/localStorage and optionally inside the authenticated user's own private **Google Drive** backup file.
   - Firestore NEVER stores transaction amounts, balances, notes, debts, or goal target amounts.
2. **In-Memory Google OAuth Access Tokens**:
   - Google Drive OAuth access tokens obtained via Firebase `GoogleAuthProvider` (`signInWithPopup`) live strictly in JavaScript memory and are cleared immediately on sign-out via `onAuthStateChanged`.
   - Tokens are NEVER persisted to `localStorage`, `sessionStorage`, IndexedDB, URL fragments, or Firestore.
3. **Explicit User Confirmation Before Mutating Google Drive / Local State**:
   - Overwriting an existing Google Drive backup (`PATCH`), restoring a backup over local offline data, or deleting a Drive backup (`DELETE`) always requires confirmation in an in-app modal dialog.
4. **Verified Identity & Zero Self-Escalation**:
   - Every Firestore access requires `request.auth != null && request.auth.token.email_verified == true`.
   - Self-created `/users/{userId}` documents must strictly assert `role == 'user'`; `role` and `uid` and `createdAt` are immutable to owners.
   - Founder Admin privileges require either `/admins/{uid}` document or verified email `kontakcuya@gmail.com` (`email_verified == true`).
5. **Strict Temporal Integrity & Schema Validation**:
   - All `createdAt` and `updatedAt` timestamps must equal `request.time`.
   - Every document path enforces `hasOnly` and `hasAll` field whitelists, regex-checked document IDs, string length limits, and bounded integer counts.

---

## 2. Adversarial Test Matrix ("The Dirty Dozen")

1. **Privilege Escalation on Signup**:
   - *Attack*: User creates `/users/{myUid}` with `{ role: 'admin' }`.
   - *Rule Defense*: `isValidUserCreate()` asserts `data.role == 'user'`. -> **DENY**
2. **Shadow Role Promotion on Update**:
   - *Attack*: User updates `/users/{myUid}` adding or modifying `role: 'admin'`.
   - *Rule Defense*: `isValidUserUpdate()` asserts `affectedKeys().hasOnly(...)` excluding `role`, and `data.role == resource.data.role`. -> **DENY**
3. **Cross-Tenant Profile Read / Enumeration**:
   - *Attack*: Signed-in user runs `list` on `/users` or `get` on `/users/{otherUid}`.
   - *Rule Defense*: `allow list: if false;` and `allow get: if isOwner(userId) || isAdmin();`. -> **DENY**
4. **Unverified Email Token Bypass**:
   - *Attack*: User authenticates with an unverified provider claim where `email_verified == false` and tries to write `/feedback` or impersonate admin.
   - *Rule Defense*: `isSignedIn()` requires `request.auth.token.email_verified == true`. -> **DENY**
5. **Financial Data Leakage into `/feedback`**:
   - *Attack*: Compromised client posts `{ balance: 500000, transactions: [...] }` inside `/feedback/{id}`.
   - *Rule Defense*: `isValidFeedbackCreate()` checks `keys().hasOnly([...])` excluding all financial fields. -> **DENY**
6. **Non-Admin Announcement Spoofing**:
   - *Attack*: Regular user calls `create`/`update`/`delete` on `/announcements/{id}`.
   - *Rule Defense*: Only `isAdmin()` may mutate `/announcements`. -> **DENY**
7. **Timestamp Spoofing / Backdating**:
   - *Attack*: Client supplies arbitrary past/future `createdAt` or `updatedAt` timestamps.
   - *Rule Defense*: `createdAt == request.time` on create; `createdAt == resource.data.createdAt` and `updatedAt == request.time` on update. -> **DENY**
8. **Payload Bloat / Storage Exhaustion**:
   - *Attack*: Client sends a 50KB `displayName`, 10MB `message`, or negative/huge `transactionCount` in `driveBackups`.
   - *Rule Defense*: Strict `.size()` limits on every string (`displayName <= 120`, `message <= 2000`, `fileName <= 160`) and bounded `int` ranges (`0..1000000`). -> **DENY**
9. **Path Traversal / Malformed Document ID**:
   - *Attack*: Client writes document with ID containing `/`, spaces, or >128 chars.
   - *Rule Defense*: `isValidId(id)` enforces `^[a-zA-Z0-9_.-]+$` and `1..128` length, plus `data.id == docId`. -> **DENY**
10. **Immortal Ownership Tampering on Update**:
    - *Attack*: Client attempts to reassign `ownerId` on `/users/{uid}/driveBackups/{id}` or `uid` on `/users/{uid}`.
    - *Rule Defense*: `ownerId` and `uid` and `createdAt` are absent from `affectedKeys().hasOnly(...)` and asserted equal to `resource.data`. -> **DENY**
11. **Insecure `photoURL` Injection (`javascript:` / `data:`)**:
    - *Attack*: User sets `photoURL: "javascript:alert(1)"` in `/users/{uid}`.
    - *Rule Defense*: `isValidUrl()` enforces `https://.*` or `""`. -> **DENY**
12. **Wildcard Open Catch-All Probe**:
    - *Attack*: Client attempts to read/write `/unknownCollection/doc1` or `/test/connection`.
    - *Rule Defense*: `match /{document=**} { allow read, write: if false; }`. -> **DENY**
