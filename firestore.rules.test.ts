/**
 * BriefReady Firestore Security Rules Adversarial Test Suite ("Dirty Dozen")
 * Target ruleset: firestore.rules
 * Run with Firebase Emulator Suite (@firebase/rules-unit-testing) when emulator is active.
 */

export interface DirtyDozenScenario {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenScenario[] = [
  {
    id: 1,
    name: 'Cross-tenant project list without ownerUid filter',
    collectionPath: 'projects',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list enforces resource.data.ownerUid == request.auth.uid.',
  },
  {
    id: 2,
    name: 'Identity spoofing on project creation',
    collectionPath: 'projects/proj_spoof_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      id: 'proj_spoof_1',
      ownerUid: 'victim_uid_999',
      title: 'Spoofed Brief',
      status: 'Draft',
      readinessScore: 20,
      versionCount: 0,
      input: { title: 'Spoofed Brief', description: 'Test', category: 'Web', language: 'English' },
      documentCustomizations: { template: 'minimal' },
    },
    rationale: 'isValidProject requires ownerUid == request.auth.uid.',
  },
  {
    id: 3,
    name: 'Shadow field injection (isAdmin) on user profile create',
    collectionPath: 'users/user_a',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      uid: 'user_a',
      email: 'a@example.com',
      displayName: 'User A',
      preferredLanguage: 'English',
      theme: 'light',
      isAdmin: true,
    },
    rationale: 'keys().hasOnly(...) rejects undeclared privilege fields.',
  },
  {
    id: 4,
    name: 'Shadow field injection on project update',
    collectionPath: 'projects/proj_a',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: {
      title: 'Updated Title',
      ownerUid: 'user_b',
    },
    rationale: 'Update affectedKeys().hasOnly(...) excludes ownerUid and checks immutability.',
  },
  {
    id: 5,
    name: 'Unverified email write attempt',
    collectionPath: 'projects/proj_unverified',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() mandates request.auth.token.email_verified == true.',
  },
  {
    id: 6,
    name: 'PII harvesting via users collection list',
    collectionPath: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list: if false prevents scanning user emails.',
  },
  {
    id: 7,
    name: 'Client timestamp forgery on create',
    collectionPath: 'projects/proj_time_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      createdAt: '1999-01-01T00:00:00Z',
    },
    rationale: 'createdAt and updatedAt must equal request.time.',
  },
  {
    id: 8,
    name: 'Value poisoning with oversized title (>200 chars)',
    collectionPath: 'projects/proj_a',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: {
      title: 'A'.repeat(250),
    },
    rationale: 'isValidProject enforces title.size() <= 200 on every update.',
  },
  {
    id: 9,
    name: 'Document ID path poisoning',
    collectionPath: 'projects/' + 'x'.repeat(200),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId enforces id.size() <= 128 and regex ^[a-zA-Z0-9_\\-]+$.',
  },
  {
    id: 10,
    name: 'Orphaned version snapshot under non-owned project',
    collectionPath: 'projects/proj_user_b/versions/ver_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Master Gate get() confirms parent project exists and belongs to request.auth.uid.',
  },
  {
    id: 11,
    name: 'Immutable version history tampering',
    collectionPath: 'projects/proj_a/versions/ver_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { note: 'Altered history' },
    rationale: 'Versions subcollection forbids updates (allow update: if false).',
  },
  {
    id: 12,
    name: 'Public scraping of contactInquiries collection',
    collectionPath: 'contactInquiries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'contactInquiries is strictly write-only (allow read: if false).',
  },
];
