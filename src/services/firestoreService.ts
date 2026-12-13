import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  ActivityEntry,
  DocumentCustomizations,
  ExportLogEntry,
  ProjectRecord,
  ProjectVersion,
  UserSettings,
} from '../types/briefready';
import { DEFAULT_CUSTOMIZATIONS, DEFAULT_SETTINGS } from './storageService';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeFirestoreId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  if (cleaned && VALID_ID_REGEX.test(cleaned)) return cleaned;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Timestamp)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function clampString(val: string | undefined, maxLen: number, fallback = ''): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export async function getOrCreateUserProfile(
  user: User,
  fallbackSettings: UserSettings = DEFAULT_SETTINGS
): Promise<UserSettings> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        displayName: String(data.displayName || user.displayName || fallbackSettings.displayName),
        organization: String(data.organization ?? fallbackSettings.organization),
        roleTitle: String(data.roleTitle ?? fallbackSettings.roleTitle),
        preferredLanguage: data.preferredLanguage || fallbackSettings.preferredLanguage,
        theme: data.theme === 'dark' ? 'dark' : 'light',
        defaultReportType: data.defaultReportType || fallbackSettings.defaultReportType,
        defaultTemplate: data.defaultTemplate || fallbackSettings.defaultTemplate,
        includeCoverPage:
          typeof data.includeCoverPage === 'boolean'
            ? data.includeCoverPage
            : fallbackSettings.includeCoverPage,
        includeToc:
          typeof data.includeToc === 'boolean' ? data.includeToc : fallbackSettings.includeToc,
        compactTables:
          typeof data.compactTables === 'boolean'
            ? data.compactTables
            : fallbackSettings.compactTables,
      };
    }

    const email = clampString(user.email || `${user.uid}@briefready.local`, 254);
    const displayName = clampString(user.displayName || fallbackSettings.displayName, 120, 'Product Lead');

    await setDoc(ref, {
      uid: user.uid,
      email,
      displayName,
      organization: clampString(fallbackSettings.organization, 160),
      roleTitle: clampString(fallbackSettings.roleTitle, 120),
      preferredLanguage: fallbackSettings.preferredLanguage,
      theme: fallbackSettings.theme,
      defaultReportType: fallbackSettings.defaultReportType,
      defaultTemplate: fallbackSettings.defaultTemplate,
      includeCoverPage: Boolean(fallbackSettings.includeCoverPage),
      includeToc: Boolean(fallbackSettings.includeToc),
      compactTables: Boolean(fallbackSettings.compactTables),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      ...fallbackSettings,
      displayName,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfileSettings(
  user: User,
  settings: UserSettings
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const payload = {
      email: clampString(user.email || `${user.uid}@briefready.local`, 254),
      displayName: clampString(settings.displayName, 120, 'Product Lead'),
      organization: clampString(settings.organization, 160),
      roleTitle: clampString(settings.roleTitle, 120),
      preferredLanguage: settings.preferredLanguage,
      theme: settings.theme,
      defaultReportType: settings.defaultReportType,
      defaultTemplate: settings.defaultTemplate,
      includeCoverPage: Boolean(settings.includeCoverPage),
      includeToc: Boolean(settings.includeToc),
      compactTables: Boolean(settings.compactTables),
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        uid: user.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserProjects(uid: string): Promise<ProjectRecord[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    const records: ProjectRecord[] = await Promise.all(
      snap.docs.map(async (docSnap) => {
        const d = docSnap.data();
        const projectId = docSnap.id;
        let versions: ProjectVersion[] = [];
        try {
          const vQ = query(
            collection(db, `projects/${projectId}/versions`),
            where('ownerUid', '==', uid),
            limit(25)
          );
          const vSnap = await getDocs(vQ);
          versions = vSnap.docs
            .map((vs) => {
              const vd = vs.data();
              return {
                versionId: String(vd.versionId || vs.id),
                versionNumber: Number(vd.versionNumber || 1),
                createdAt: timestampToIso(vd.createdAt),
                note: String(vd.note || 'Snapshot'),
                analysis: vd.analysis,
              } as ProjectVersion;
            })
            .sort((a, b) => a.versionNumber - b.versionNumber);
        } catch (vErr) {
          handleFirestoreError(vErr, OperationType.LIST, `projects/${projectId}/versions`);
        }

        return {
          id: projectId,
          ownerUid: String(d.ownerUid || uid),
          input: d.input,
          status: d.status || 'Draft',
          analysis: d.analysis ?? null,
          originalGeneratedAnalysis: d.originalGeneratedAnalysis ?? null,
          documentCustomizations: {
            ...DEFAULT_CUSTOMIZATIONS,
            ...(d.documentCustomizations || {}),
          } as DocumentCustomizations,
          versions,
          chatHistory: Array.isArray(d.chatHistory) ? d.chatHistory : [],
          shareToken: typeof d.shareToken === 'string' ? d.shareToken : undefined,
          shareEnabled: Boolean(d.shareEnabled),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        } as ProjectRecord;
      })
    );

    return records.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProjectToFirestore(
  uid: string,
  project: ProjectRecord
): Promise<void> {
  const projectId = sanitizeFirestoreId(project.id, 'proj');
  const path = `projects/${projectId}`;
  const ref = doc(db, 'projects', projectId);

  try {
    const existingSnap = await getDoc(ref).catch(() => null);
    const exists = Boolean(existingSnap && existingSnap.exists());

    const title = clampString(
      project.analysis?.projectTitle || project.input.title || 'Untitled Project Brief',
      200,
      'Untitled Project Brief'
    );
    const readinessScore = Math.max(
      0,
      Math.min(100, Math.round(project.analysis?.readinessAssessment?.score ?? 0))
    );
    const boundedChat = (project.chatHistory ?? []).slice(-50);

    const basePayload = stripUndefined({
      title,
      status: project.status,
      readinessScore,
      versionCount: Math.min(1000, project.versions?.length ?? 0),
      input: project.input,
      analysis: project.analysis ?? null,
      originalGeneratedAnalysis: project.originalGeneratedAnalysis ?? null,
      documentCustomizations: project.documentCustomizations,
      chatHistory: boundedChat,
      shareToken: project.shareToken ? sanitizeFirestoreId(project.shareToken, 'share') : '',
      shareEnabled: Boolean(project.shareEnabled),
      updatedAt: serverTimestamp(),
    });

    if (exists) {
      await updateDoc(ref, basePayload);
    } else {
      await setDoc(ref, {
        id: projectId,
        ownerUid: uid,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }

    // Persist any version snapshots not yet saved in subcollection (immutable create-only)
    if (project.versions && project.versions.length > 0) {
      for (const v of project.versions) {
        const versionId = sanitizeFirestoreId(v.versionId || `ver-${v.versionNumber}`, 'ver');
        const verPath = `projects/${projectId}/versions/${versionId}`;
        const verRef = doc(db, 'projects', projectId, 'versions', versionId);
        const verSnap = await getDoc(verRef).catch(() => null);
        if (!verSnap || !verSnap.exists()) {
          try {
            await setDoc(
              verRef,
              stripUndefined({
                versionId,
                projectId,
                ownerUid: uid,
                versionNumber: v.versionNumber,
                note: clampString(v.note, 500, `Version ${v.versionNumber}`),
                analysis: v.analysis,
                createdAt: serverTimestamp(),
              })
            );
          } catch (vErr) {
            handleFirestoreError(vErr, OperationType.CREATE, verPath);
          }
        }
      }
    }

    // Sync public shared report document if sharing is enabled
    if (project.shareEnabled && project.shareToken && project.analysis) {
      const token = sanitizeFirestoreId(project.shareToken, 'share');
      if (token.length >= 8) {
        const shareRef = doc(db, 'sharedReports', token);
        const shareSnap = await getDoc(shareRef).catch(() => null);
        const sharePayload = stripUndefined({
          status: project.status,
          input: project.input,
          analysis: project.analysis,
          documentCustomizations: project.documentCustomizations,
          updatedAt: serverTimestamp(),
        });
        if (shareSnap && shareSnap.exists()) {
          await updateDoc(shareRef, sharePayload);
        } else {
          await setDoc(shareRef, {
            shareToken: token,
            projectId,
            ownerUid: uid,
            ...sharePayload,
            createdAt: serverTimestamp(),
          });
        }
      }
    } else if (!project.shareEnabled && project.shareToken) {
      const token = sanitizeFirestoreId(project.shareToken, 'share');
      if (token.length >= 8) {
        const shareRef = doc(db, 'sharedReports', token);
        await deleteDoc(shareRef).catch(() => undefined);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProjectFromFirestore(
  uid: string,
  project: ProjectRecord
): Promise<void> {
  const projectId = sanitizeFirestoreId(project.id, 'proj');
  const path = `projects/${projectId}`;
  try {
    const vQ = query(
      collection(db, `projects/${projectId}/versions`),
      where('ownerUid', '==', uid),
      limit(100)
    );
    const vSnap = await getDocs(vQ);
    const batch = writeBatch(db);
    vSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'projects', projectId));
    if (project.shareToken && project.shareToken.length >= 8) {
      batch.delete(doc(db, 'sharedReports', sanitizeFirestoreId(project.shareToken, 'share')));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSharedReportFromFirestore(token: string): Promise<ProjectRecord | null> {
  const safeToken = sanitizeFirestoreId(token, 'share');
  const path = `sharedReports/${safeToken}`;
  try {
    const snap = await getDoc(doc(db, 'sharedReports', safeToken));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: String(d.projectId),
      input: d.input,
      status: d.status,
      analysis: d.analysis,
      originalGeneratedAnalysis: d.analysis,
      documentCustomizations: {
        ...DEFAULT_CUSTOMIZATIONS,
        ...(d.documentCustomizations || {}),
      },
      versions: [],
      shareToken: safeToken,
      shareEnabled: true,
      createdAt: timestampToIso(d.createdAt),
      updatedAt: timestampToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadUserActivities(uid: string): Promise<ActivityEntry[]> {
  const path = 'activity';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          projectId: String(data.projectId),
          projectTitle: String(data.projectTitle),
          action: String(data.action),
          timestamp: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logActivityToFirestore(
  uid: string,
  projectId: string,
  projectTitle: string,
  action: string
): Promise<ActivityEntry> {
  const id = sanitizeFirestoreId(`act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'act');
  const path = `activity/${id}`;
  try {
    await setDoc(doc(db, 'activity', id), {
      id,
      ownerUid: uid,
      projectId: sanitizeFirestoreId(projectId, 'proj'),
      projectTitle: clampString(projectTitle, 200, 'Untitled Project'),
      action: clampString(action, 240, 'Updated project'),
      createdAt: serverTimestamp(),
    });
    return {
      id,
      projectId,
      projectTitle,
      action,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserExports(uid: string): Promise<ExportLogEntry[]> {
  const path = 'exports';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          projectId: String(data.projectId),
          projectTitle: String(data.projectTitle),
          format: data.format,
          reportType: data.reportType,
          template: data.template,
          timestamp: timestampToIso(data.createdAt),
        } as ExportLogEntry;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logExportToFirestore(
  uid: string,
  entry: Omit<ExportLogEntry, 'id' | 'timestamp'>
): Promise<ExportLogEntry> {
  const id = sanitizeFirestoreId(`exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'exp');
  const path = `exports/${id}`;
  try {
    await setDoc(doc(db, 'exports', id), {
      id,
      ownerUid: uid,
      projectId: sanitizeFirestoreId(entry.projectId, 'proj'),
      projectTitle: clampString(entry.projectTitle, 200, 'Untitled Project'),
      format: entry.format,
      reportType: entry.reportType,
      template: entry.template,
      createdAt: serverTimestamp(),
    });
    return {
      ...entry,
      id,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitContactInquiry(data: {
  name: string;
  email: string;
  organization?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = sanitizeFirestoreId(`inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'inq');
  const path = `contactInquiries/${id}`;
  try {
    await setDoc(doc(db, 'contactInquiries', id), {
      id,
      name: clampString(data.name, 120),
      email: clampString(data.email, 254),
      organization: clampString(data.organization, 160),
      subject: clampString(data.subject, 200),
      message: clampString(data.message, 4000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
