# Security Specification: Silver Health Awareness Initiative

## 1. Data Invariants

1. **Public Read Isolation**: Unauthenticated and non-admin visitors may only read published blog posts (`status == 'published'`), published gallery items (`published == true`), and the single public organization settings document (`/settings/organization`). Draft/scheduled posts and private messages/newsletter emails are never readable by the public.
2. **Admin-Only Content Mutations**: Creating, updating, or deleting blog posts, gallery items, organization settings, or admin records strictly requires a verified admin identity (`isAdmin()`).
3. **Public Contact & Newsletter Integrity**: Contact form submissions (`/messages/{messageId}`) must start with `isRead == false`, include exact allowed keys, valid lengths, allowed subject enums, and server timestamps (`createdAt == request.time`). Only admins can read, mark as read, or delete messages.
4. **Immutable Audit Fields**: `createdAt` is immutable on all collections after document creation; `updatedAt` must equal `request.time`.
5. **Path & Volumetric Guards**: Every single-document target enforces `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), every string enforces explicit `.size()` bounds, and every array (`tags`) enforces `.size() <= 10` plus element type validation.
6. **Zero DB Reads in List Queries**: `allow list` rules never invoke `get()` or `exists()`, preventing O(n) read amplification and enforcing `resource.data` filtering directly at the rule layer.

## 2. The Dirty Dozen Adversarial Payloads

1. **Unauthenticated Draft Read**: Public user calls `get` or `list` on `/posts` without filtering `status == 'published'` or requests a `draft` post directly -> `PERMISSION_DENIED`.
2. **Unverified Email Spoofing**: Authenticated user with `email == 'preciousoghene2002@gmail.com'` but `email_verified == false` attempts to write to `/posts` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Post Create**: Admin attempts to create a `/posts/{id}` document with an extra ghost field `isVerified: true` -> `PERMISSION_DENIED`.
4. **Oversized String DoW Attack**: Visitor submits `/messages/{id}` with a 50,000-character `message` -> `PERMISSION_DENIED`.
5. **Pre-Read Message Spoofing**: Public visitor submits `/messages/{id}` with `isRead: true` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Visitor submits `/messages/{id}` with a backdated client `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
7. **PII Leak Attempt**: Signed-in non-admin user attempts `get` or `list` on `/messages` or `/newsletter` -> `PERMISSION_DENIED`.
8. **Invalid Path ID Poisoning**: Attacker attempts to create `/messages/invalid..id$$$...` exceeding 128 chars or containing disallowed characters -> `PERMISSION_DENIED`.
9. **Unauthorized Settings Tampering**: Non-admin user attempts to update `/settings/organization` -> `PERMISSION_DENIED`.
10. **Self-Assigned Admin Escalation**: Signed-in non-admin user attempts to create `/admins/{theirUid}` with `role: 'admin'` -> `PERMISSION_DENIED`.
11. **Array Overflow on Blog Tags**: Admin attempts to save a post with 15 tags (limit is 10) or a non-string first tag -> `PERMISSION_DENIED`.
12. **Immutable Field Mutation**: Admin attempts to alter `createdAt` or `message` body when marking a contact message as read -> `PERMISSION_DENIED`.
