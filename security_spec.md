# BriefReady Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Every document path not explicitly matched under `/databases/{database}/documents` MUST be denied (`allow read, write: if false`).
2. **Owner Isolation & PII Protection**:
   - `/users/{userId}` contains user PII (`email`) and MUST only be readable and writable by the authenticated, email-verified user whose `request.auth.uid == userId`. Blanket `list` on `/users` is forbidden.
   - `/projects/{projectId}` MUST have `ownerUid == request.auth.uid` on create, `list`, `get`, `update`, and `delete`. No user can read, list, update, or delete another user's project.
   - `/projects/{projectId}/versions/{versionId}` MUST satisfy the Master Gate: the parent `/projects/{projectId}` document MUST exist and have `ownerUid == request.auth.uid`, and `version.ownerUid == request.auth.uid`. Version snapshots are immutable (`update` denied).
   - `/activity/{activityId}` and `/exports/{exportId}` MUST be owned by `request.auth.uid`, validated on create, strictly immutable (`update` denied), and list-restricted via `resource.data.ownerUid == request.auth.uid`.
   - `/sharedReports/{shareToken}` MUST only allow single-document `get` (never `list`) and MUST enforce `ownerUid == request.auth.uid` plus parent project ownership on `create`, `update`, and `delete`.
   - `/contactInquiries/{inquiryId}` is strictly write-only (`create` allowed with strict field/length/email validation; `get`, `list`, `update`, `delete` denied) to prevent harvesting visitor emails.
3. **Immutability & Temporal Integrity**:
   - `createdAt` MUST equal `request.time` on creation and MUST remain unchanged (`incoming().createdAt == existing().createdAt`) on updates.
   - `updatedAt` MUST equal `request.time` on both creation and updates.
   - `uid`, `id`, `ownerUid`, and `projectId` MUST remain immutable across updates.
4. **Anti-Shadow-Field & Size Bounds**:
   - Every collection MUST use `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update` alongside `isValid[Entity](incoming())`.
   - Every string field MUST enforce `.size()` limits and regex ID validation (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Tenant Project Read/List**: User B executes `getDocs(collection(db, 'projects'))` or `getDoc(doc(db, 'projects', 'proj-user-a'))` -> DENIED (`ownerUid != request.auth.uid`).
2. **Identity Spoofing on Project Create**: User A tries to create `/projects/proj-99` with `{ ownerUid: "user-b", ... }` -> DENIED (`incoming().ownerUid != request.auth.uid`).
3. **Ghost / Shadow Field Injection on Create**: User A creates `/projects/proj-99` with valid fields plus `{ isAdmin: true, role: "superadmin" }` -> DENIED (`keys().hasOnly(...)` rejects ghost fields).
4. **Ghost / Shadow Field Injection on Update**: User A updates `/projects/proj-1` with `{ title: "New", role: "admin" }` -> DENIED (`affectedKeys().hasOnly(...)` & `isValidProject`).
5. **Unverified Email Spoofing**: User with `email_verified: false` attempts to write `/users/{uid}` or `/projects/{id}` -> DENIED (`request.auth.token.email_verified == true` check fails).
6. **PII Harvesting via User List**: Authenticated User A executes `getDocs(collection(db, 'users'))` -> DENIED (`allow list: if false` on `/users`).
7. **Timestamp Forgery on Create**: User A creates `/projects/proj-1` with `{ createdAt: Timestamp.fromMillis(0) }` -> DENIED (`incoming().createdAt == request.time`).
8. **Ownership Hijack on Update**: User A updates `/projects/proj-1` trying to change `ownerUid` to `"user-b"` -> DENIED (`affectedKeys().hasOnly(...)` & `incoming().ownerUid == existing().ownerUid`).
9. **ID Poisoning (Denial of Wallet)**: User A writes `/projects/` with a 500-char ID or invalid characters `../bad$id` -> DENIED (`isValidId(projectId)` fails).
10. **Orphaned Version Snapshot**: User A creates `/projects/nonexistent/versions/v1` or under User B's project -> DENIED (Master Gate `get()` parent check fails).
11. **Version History Tampering**: User A attempts `updateDoc` on `/projects/proj-1/versions/v1` -> DENIED (`allow update: if false`).
12. **Contact Inquiry Scraping**: Authenticated or anonymous visitor runs `getDocs(collection(db, 'contactInquiries'))` -> DENIED (`allow read: if false`).
