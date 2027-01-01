# JARVIS AI Firestore Security Spec (Phase 0)

## 1. Data Invariants
1. **Owner-Only User Profiles (`/users/{userId}`)**: A signed-in, email-verified user can only read, create, update, or delete their own profile where `userId == request.auth.uid` and `incoming().ownerId == request.auth.uid`. Ordinary users cannot list all users or read anyone else's profile/PII.
2. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never change after creation. `createdAt` and `updatedAt` must equal `request.time`.
3. **Daily Mission Claims (`/users/{userId}/dailyClaims/{dateKey}`)**: Claims require the parent `/users/{userId}` document to exist, `dateKey` must strictly match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, `xpBonus` must be bounded (`10 <= xpBonus <= 250`), and claims cannot be overwritten or deleted by players to farm XP.
4. **System Evolution Updates (`/evolutionUpdates/{dateKey}`)**: Publicly readable (`get` and bounded `list`), strictly non-writable by ordinary users. Only a verified admin (`email_verified == true` and present in `/admins/{uid}` OR bootstrapped owner email with `email_verified == true`) can create or update evolution records.
5. **Private Admin Registry (`/admins/{adminUid}`)**: Never writable from client SDKs (`allow write: if false`). Ordinary users cannot read or list `/admins`.
6. **Zero Shadow Fields & Bounded Strings**: Every write enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, type checks, and strict length caps matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. **Identity Spoofing on Profile Create**: User `alice` writes `/users/bob` with `{ ownerId: "bob", ... }`.
2. **Owner Field Hijack on Profile Update**: User `alice` updates `/users/alice` changing `ownerId` to `"admin"`.
3. **Shadow Field Injection (Privilege Escalation)**: User `alice` writes `/users/alice` with extra ghost field `{ isAdmin: true, role: "owner" }`.
4. **Client-Forged Timestamp**: User `alice` writes `/users/alice` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
5. **Value Poisoning on XP**: User `alice` updates `/users/alice` with `xp: 999999999` (exceeds max bound `500000`) or `xp: "lots"`.
6. **Oversized Memory String (Denial of Wallet)**: User `alice` writes `memory` with 10,000 characters (limit `1500`).
7. **Unverified Admin Email Spoof**: Attacker signs in with `kahandawalapulaja@gmail.com` where `email_verified == false` and tries to write `/evolutionUpdates/2026-12-24`.
8. **Ordinary User System Update Write**: Regular verified user tries to `create` or `update` `/evolutionUpdates/2026-12-24`.
9. **Client Admin Registry Write**: Verified user tries to create `/admins/<theirUid>` with `{ uid: "<theirUid>", active: true }`.
10. **Daily Claim XP Farming**: User `alice` writes `/users/alice/dailyClaims/2026-12-24` with `xpBonus: 5000` (exceeds `250`) or tries to `delete` and re-claim.
11. **ID Poisoning on Path Variable**: User `alice` attempts to read/write `/users/../../../invalid!id` or a 1,500-char doc ID.
12. **Blanket User List Scraping**: Signed-in user runs `getDocs(collection(db, "users"))` or `getDocs(collection(db, "admins"))`.

## 3. Red Team Verification Checklist
- Global default deny rule placed first (`match /{document=**}`).
- Zero uses of `incoming()` inside `allow read` or `allow delete`.
- Every `allow update` calls `isValid[Entity](incoming())` first.
- All IDs checked with `isValidId()` on single-doc operations.
- ESLint `@firebase/eslint-plugin-security-rules` clean with zero errors.
