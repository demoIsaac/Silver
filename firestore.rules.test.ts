/**
 * Security Rule Verification Specification (Dirty Dozen Test Matrix)
 * Verifies every adversarial payload defined in security_spec.md against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const dirtyDozenSecurityTests: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Draft Post Read',
    collection: '/posts/draft-post-1',
    operation: 'get',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'existing().status == "published" || isAdmin()',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoofing',
    collection: '/posts/spoof-post',
    operation: 'create',
    auth: { uid: 'spoof1', email: 'preciousoghene2002@gmail.com', email_verified: false },
    payload: { title: 'Spoofed' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Post Create',
    collection: '/posts/shadow-1',
    operation: 'create',
    auth: { uid: 'admin1', email: 'preciousoghene2002@gmail.com', email_verified: true },
    payload: { title: 'Valid', isVerified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly([...]) inside isValidPost()',
  },
  {
    id: 4,
    name: 'Oversized Message String DoW Attack',
    collection: '/messages/msg-dow',
    operation: 'create',
    auth: null,
    payload: { message: 'x'.repeat(50000), isRead: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'data.message.size() >= 10 && data.message.size() <= 4000',
  },
  {
    id: 5,
    name: 'Pre-Read Message Spoofing',
    collection: '/messages/msg-preread',
    operation: 'create',
    auth: null,
    payload: { name: 'Ada', email: 'ada@example.com', subject: 'Volunteer', message: 'Hello team, I want to volunteer.', isRead: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().isRead == false',
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery on Message',
    collection: '/messages/msg-time',
    operation: 'create',
    auth: null,
    payload: { createdAt: '2020-01-01T00:00:00Z', isRead: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
  },
  {
    id: 7,
    name: 'Non-Admin PII Read Attempt on Messages',
    collection: '/messages',
    operation: 'list',
    auth: { uid: 'user123', email: 'visitor@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if isBootstrappedAdmin()',
  },
  {
    id: 8,
    name: 'Invalid Path ID Poisoning',
    collection: '/messages/' + 'a'.repeat(200),
    operation: 'create',
    auth: null,
    payload: { isRead: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(messageId)',
  },
  {
    id: 9,
    name: 'Unauthorized Organization Settings Update',
    collection: '/settings/organization',
    operation: 'update',
    auth: { uid: 'user123', email: 'visitor@example.com', email_verified: true },
    payload: { phone: '+234000000000' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin()',
  },
  {
    id: 10,
    name: 'Self-Assigned Admin Privilege Escalation',
    collection: '/admins/user123',
    operation: 'create',
    auth: { uid: 'user123', email: 'visitor@example.com', email_verified: true },
    payload: { email: 'visitor@example.com', role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isBootstrappedAdmin()',
  },
  {
    id: 11,
    name: 'Array Overflow on Post Tags',
    collection: '/posts/tag-overflow',
    operation: 'create',
    auth: { uid: 'admin1', email: 'preciousoghene2002@gmail.com', email_verified: true },
    payload: { tags: Array.from({ length: 15 }, (_, i) => `tag-${i}`) },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'data.tags.size() <= 10',
  },
  {
    id: 12,
    name: 'Immutable Message Body Mutation on Read Toggle',
    collection: '/messages/msg-1',
    operation: 'update',
    auth: { uid: 'admin1', email: 'preciousoghene2002@gmail.com', email_verified: true },
    payload: { isRead: true, message: 'Tampered content' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().diff(existing()).affectedKeys().hasOnly(["isRead"])',
  },
];
