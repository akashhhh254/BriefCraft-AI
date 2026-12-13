import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertTriangle, FileCheck2, FileText, Lock, Sparkles } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import {
  REPORT_TYPE_META,
  type ActivityEntry,
  type AnalysisData,
  type ChatMessage,
  type ClientQuestion,
  type DocumentCustomizations,
  type ExportLogEntry,
  type ProjectInput,
  type ProjectRecord,
  type ProjectVersion,
  type UserSettings,
} from './types/briefready';
import {
  clearAllLocalData,
  DEFAULT_CUSTOMIZATIONS,
  loadActivities,
  loadExportHistory,
  loadLocalProjects,
  loadSettings,
  recordActivity,
  recordExportLog,
  SAMPLE_PROJECT_INPUTS,
  saveLocalProjects,
  saveSettings,
} from './services/storageService';
import {
  analyzeProjectRequest,
  checkHealth,
  deleteServerProject,
  fetchServerProjects,
  reanalyzeProjectRequest,
  regenerateSectionRequest,
  saveServerProject,
} from './services/apiService';
import {
  deleteProjectFromFirestore,
  getOrCreateUserProfile,
  loadUserActivities,
  loadUserExports,
  loadUserProjects,
  logActivityToFirestore,
  logExportToFirestore,
  saveProjectToFirestore,
  saveUserProfileSettings,
} from './services/firestoreService';
import { LandingPage } from './components/LandingPage';
import { AppShell, type WorkspaceRoute } from './components/AppShell';
import { AuthModal } from './components/AuthModal';
import { BriefReviewView } from './components/BriefReviewView';
import { DashboardView } from './components/DashboardView';
import { NewAnalysisView } from './components/NewAnalysisView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { EvidenceExplorerView } from './components/EvidenceExplorerView';
import { ClientQuestionsView } from './components/ClientQuestionsView';
import { ReportWorkspaceView } from './components/ReportWorkspaceView';
import { ProjectsView } from './components/ProjectsView';
import { VersionHistoryView } from './components/VersionHistoryView';
import { SettingsView, type SettingsSectionId } from './components/SettingsView';
import { SharedReportView } from './components/SharedReportView';
import { AnalystChatView } from './components/AnalystChatView';
import { RiskAndDependencyView } from './components/RiskAndDependencyView';
import { ExportHistoryView } from './components/ExportHistoryView';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { ConfirmDialog } from './components/ConfirmDialog';

const OWNER_UID_STORAGE_KEY = 'briefready_owner_uid';

const PROJECT_SCOPED_ROUTES: WorkspaceRoute[] = [
  'analysis',
  'evidence-explorer',
  'analyst-chat',
  'versions',
  'risk-analysis',
  'questions',
  'report',
  'client-reports',
  'technical-reports',
];

const PROTECTED_WORKSPACE_ROUTES: WorkspaceRoute[] = [
  'dashboard',
  'new-analysis',
  'document-analyzer',
  'projects',
  'recent-projects',
  'saved-reports',
  'export-history',
  ...PROJECT_SCOPED_ROUTES,
];

interface ErrorBoundaryProps {
  onResetHome: () => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class WorkspaceErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BriefReady UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] p-8 text-center space-y-4 shadow-sm">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-[#B42318] dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="br-btn-primary px-4 py-2 text-sm"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  this.props.onResetHome();
                }}
                className="br-btn-secondary px-4 py-2 text-sm"
              >
                Return to Home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function getSettingsSectionFromRoute(route: WorkspaceRoute): SettingsSectionId {
  switch (route) {
    case 'settings-profile':
      return 'profile';
    case 'settings-account':
      return 'account';
    case 'settings-appearance':
      return 'appearance';
    case 'settings-language':
      return 'language';
    case 'settings-help':
      return 'help';
    default:
      return 'preferences';
  }
}

export default function App() {
  const { user, authReady, isVerified } = useAuth();

  const shareTokenFromUrl = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('share');
  }, []);

  const [activeShareToken, setActiveShareToken] = useState<string | null>(shareTokenFromUrl);
  const [route, setRoute] = useState<WorkspaceRoute>('landing');
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [projects, setProjects] = useState<ProjectRecord[]>(() => loadLocalProjects());
  const [activities, setActivities] = useState<ActivityEntry[]>(() => loadActivities());
  const [exportLogs, setExportLogs] = useState<ExportLogEntry[]>(() => loadExportHistory());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [prefillInput, setPrefillInput] = useState<ProjectInput | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [pdfEngine, setPdfEngine] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [isRegeneratingSection, setIsRegeneratingSection] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const hydratedUidRef = useRef<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    destructive: false,
    onConfirm: () => {},
  });

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  // Synchronize light/dark theme class on <html> and persist settings locally
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    saveSettings(settings);
  }, [settings]);

  // Check backend AI & PDF health once on mount
  useEffect(() => {
    checkHealth()
      .then((h) => {
        setAiConfigured(h.aiConfigured);
        setPdfEngine(h.pdfEngine);
      })
      .catch(() => {
        setAiConfigured(false);
      });
  }, []);

  // User-isolated Firestore + local/server hydration
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      if (hydratedUidRef.current !== null || localStorage.getItem(OWNER_UID_STORAGE_KEY)) {
        hydratedUidRef.current = null;
        localStorage.removeItem(OWNER_UID_STORAGE_KEY);
        const preservedTheme = settings.theme;
        clearAllLocalData();
        const resetSettings = { ...loadSettings(), theme: preservedTheme };
        saveSettings(resetSettings);
        setSettings(resetSettings);
        setProjects([]);
        setActivities([]);
        setExportLogs([]);
        setActiveProjectId(null);
      }
      return;
    }

    if (!isVerified) {
      // Signed in via Email/Password before email verification: keep local state isolated per UID
      const storedOwner = localStorage.getItem(OWNER_UID_STORAGE_KEY);
      if (storedOwner && storedOwner !== user.uid) {
        const preservedTheme = settings.theme;
        clearAllLocalData();
        const resetSettings = { ...loadSettings(), theme: preservedTheme };
        saveSettings(resetSettings);
        setProjects([]);
        setActivities([]);
        setExportLogs([]);
        setActiveProjectId(null);
      }
      localStorage.setItem(OWNER_UID_STORAGE_KEY, user.uid);
      return;
    }

    if (hydratedUidRef.current === user.uid) return;
    hydratedUidRef.current = user.uid;

    let cancelled = false;
    const storedOwner = localStorage.getItem(OWNER_UID_STORAGE_KEY);
    const allowLocalMerge = !storedOwner || storedOwner === user.uid;
    localStorage.setItem(OWNER_UID_STORAGE_KEY, user.uid);

    if (!allowLocalMerge) {
      const preservedTheme = settings.theme;
      clearAllLocalData();
      saveSettings({ ...loadSettings(), theme: preservedTheme });
      setProjects([]);
      setActivities([]);
      setExportLogs([]);
      setActiveProjectId(null);
    }

    (async () => {
      try {
        const [profileSettings, remoteProjects, remoteActivities, remoteExports] = await Promise.all([
          getOrCreateUserProfile(user, settings),
          loadUserProjects(user.uid),
          loadUserActivities(user.uid),
          loadUserExports(user.uid),
        ]);

        if (cancelled) return;

        setSettings(profileSettings);

        const localSeed = allowLocalMerge ? loadLocalProjects() : [];
        let serverSeed: ProjectRecord[] = [];
        try {
          serverSeed = allowLocalMerge ? await fetchServerProjects() : [];
        } catch {
          serverSeed = [];
        }

        const mergedMap = new Map<string, ProjectRecord>();
        for (const p of localSeed) {
          if (!p.ownerUid || p.ownerUid === user.uid) {
            mergedMap.set(p.id, { ...p, ownerUid: user.uid });
          }
        }
        for (const p of serverSeed) {
          if (!p.ownerUid || p.ownerUid === user.uid) {
            const existing = mergedMap.get(p.id);
            if (!existing || new Date(p.updatedAt) >= new Date(existing.updatedAt)) {
              mergedMap.set(p.id, { ...p, ownerUid: user.uid });
            }
          }
        }

        const remoteIds = new Set(remoteProjects.map((p) => p.id));
        const unsyncedLocal = Array.from(mergedMap.values()).filter((p) => !remoteIds.has(p.id));

        for (const p of remoteProjects) {
          const existing = mergedMap.get(p.id);
          if (!existing || new Date(p.updatedAt) >= new Date(existing.updatedAt)) {
            mergedMap.set(p.id, p);
          }
        }

        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        saveLocalProjects(merged);
        setProjects(merged);

        if (remoteActivities.length > 0) {
          setActivities(remoteActivities);
        } else if (!allowLocalMerge) {
          setActivities([]);
        }

        if (remoteExports.length > 0) {
          setExportLogs(remoteExports);
        } else if (!allowLocalMerge) {
          setExportLogs([]);
        }

        // Push any unsynced pre-login/same-user local projects to Firestore in background
        for (const draft of unsyncedLocal) {
          saveProjectToFirestore(user.uid, draft).catch(() => undefined);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Firestore hydration error:', err);
          notify('error', 'Could not load cloud workspace data. Using local cache.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, isVerified, notify]);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next: UserSettings = {
        ...prev,
        theme: prev.theme === 'dark' ? 'light' : 'dark',
      };
      if (authReady && user && isVerified) {
        saveUserProfileSettings(user, next).catch(() => undefined);
      }
      return next;
    });
  }, [authReady, user, isVerified]);

  const openAuthModal = useCallback((mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const analyzedProjects = useMemo(() => projects.filter((p) => Boolean(p.analysis)), [projects]);

  const activeProject = useMemo(() => {
    if (activeProjectId) {
      const found = projects.find((p) => p.id === activeProjectId);
      if (found) return found;
    }
    return analyzedProjects[0] || null;
  }, [projects, activeProjectId, analyzedProjects]);

  const handleNavigate = (next: WorkspaceRoute) => {
    if (PROJECT_SCOPED_ROUTES.includes(next) && !activeProject && analyzedProjects.length > 0) {
      setActiveProjectId(analyzedProjects[0].id);
    }
    setRoute(next);
  };

  const persistProject = useCallback(
    async (record: ProjectRecord, activityAction?: string) => {
      const updatedRecord: ProjectRecord = {
        ...record,
        ownerUid: user?.uid || record.ownerUid,
        updatedAt: new Date().toISOString(),
      };
      setProjects((prev) => {
        const exists = prev.some((p) => p.id === updatedRecord.id);
        const next = exists
          ? prev.map((p) => (p.id === updatedRecord.id ? updatedRecord : p))
          : [updatedRecord, ...prev];
        saveLocalProjects(next);
        return next;
      });

      const title = updatedRecord.analysis?.projectTitle || updatedRecord.input.title;
      if (activityAction) {
        setActivities(recordActivity(updatedRecord.id, title, activityAction));
      }
      setHasUnsavedChanges(false);

      if (user && isVerified) {
        try {
          await saveProjectToFirestore(user.uid, updatedRecord);
          if (activityAction) {
            await logActivityToFirestore(user.uid, updatedRecord.id, title, activityAction);
          }
        } catch (err) {
          console.error('Firestore project write failed:', err);
        }
      }

      try {
        await saveServerProject(updatedRecord);
      } catch {
        // Local & Firestore persistence already handled
      }
    },
    [user, isVerified]
  );

  const handleRecordExport = useCallback(
    (entry: Omit<ExportLogEntry, 'id' | 'timestamp'>) => {
      const next = recordExportLog(entry);
      setExportLogs(next);
      const reportLabel = REPORT_TYPE_META[entry.reportType]?.shortLabel || entry.reportType;
      const actionText = `Exported ${reportLabel} ${entry.format}`;
      setActivities(recordActivity(entry.projectId, entry.projectTitle, actionText));

      if (user && isVerified) {
        logExportToFirestore(user.uid, entry).catch(() => undefined);
        logActivityToFirestore(user.uid, entry.projectId, entry.projectTitle, actionText).catch(
          () => undefined
        );
      }
    },
    [user, isVerified]
  );

  const handleSubmitAnalysis = async (input: ProjectInput) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const analysis = await analyzeProjectRequest(input);
      const now = new Date().toISOString();
      const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const openQuestions = analysis.clientQuestions.filter((q) => !q.answered).length;
      const newRecord: ProjectRecord = {
        id,
        ownerUid: user?.uid,
        input,
        status: openQuestions > 0 ? 'Needs Clarification' : 'Analyzed',
        analysis,
        originalGeneratedAnalysis: structuredClone(analysis),
        documentCustomizations: {
          ...DEFAULT_CUSTOMIZATIONS,
          template: settings.defaultTemplate || 'minimal',
          authorName: settings.displayName,
        },
        versions: [
          {
            versionId: `ver-${Date.now()}`,
            versionNumber: 1,
            createdAt: now,
            note: 'Initial AI Analysis',
            analysis: structuredClone(analysis),
          },
        ],
        chatHistory: [],
        createdAt: now,
        updatedAt: now,
      };
      await persistProject(newRecord, 'Completed AI project analysis');
      setActiveProjectId(newRecord.id);
      setPrefillInput(null);
      setRoute('analysis');
      notify('success', 'Project analyzed and saved to workspace');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI analysis failed';
      setAnalysisError(msg);
      notify('error', msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveDraft = async (input: ProjectInput) => {
    const now = new Date().toISOString();
    const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const draft: ProjectRecord = {
      id,
      ownerUid: user?.uid,
      input,
      status: 'Draft',
      analysis: null,
      originalGeneratedAnalysis: null,
      documentCustomizations: {
        ...DEFAULT_CUSTOMIZATIONS,
        template: settings.defaultTemplate || 'minimal',
        authorName: settings.displayName,
      },
      versions: [],
      chatHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    await persistProject(draft, 'Saved draft project');
    setActiveProjectId(draft.id);
    setRoute('dashboard');
    notify('success', 'Draft saved');
  };

  const handleOpenProject = (
    project: ProjectRecord,
    target:
      | 'analysis'
      | 'evidence-explorer'
      | 'questions'
      | 'report'
      | 'analyst-chat'
      | 'risk-analysis' = 'analysis'
  ) => {
    setActiveProjectId(project.id);
    setHasUnsavedChanges(false);
    if (!project.analysis) {
      setPrefillInput(project.input);
      setRoute('new-analysis');
      notify('info', 'Loaded draft project into analyzer');
      return;
    }
    setRoute(target);
  };

  const handleDuplicateProject = async (project: ProjectRecord) => {
    const now = new Date().toISOString();
    const baseTitle = project.analysis?.projectTitle || project.input.title;
    const copy: ProjectRecord = {
      ...structuredClone(project),
      id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ownerUid: user?.uid,
      input: { ...project.input, title: `${project.input.title} (Copy)` },
      analysis: project.analysis
        ? { ...structuredClone(project.analysis), projectTitle: `${baseTitle} (Copy)` }
        : null,
      shareToken: undefined,
      shareEnabled: false,
      createdAt: now,
      updatedAt: now,
    };
    await persistProject(copy, 'Duplicated project');
    notify('success', `Duplicated "${baseTitle}"`);
  };

  const handleDeleteProject = (project: ProjectRecord) => {
    const title = project.analysis?.projectTitle || project.input.title;
    setConfirmState({
      open: true,
      title: `Delete "${title}"?`,
      description:
        'This removes the project, its version history, and exported brief customizations permanently.',
      confirmLabel: 'Delete Project',
      destructive: true,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        setProjects((prev) => {
          const next = prev.filter((p) => p.id !== project.id);
          saveLocalProjects(next);
          return next;
        });
        if (activeProjectId === project.id) {
          setActiveProjectId(null);
          setRoute('dashboard');
        }
        if (user && isVerified) {
          deleteProjectFromFirestore(user.uid, project).catch(() => undefined);
        }
        try {
          await deleteServerProject(project.id);
        } catch {
          // ignore
        }
        notify('info', `Deleted "${title}"`);
      },
    });
  };

  const handleRenameProject = async (id: string, newTitle: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target) return;
    const updated: ProjectRecord = {
      ...target,
      input: { ...target.input, title: newTitle },
      analysis: target.analysis ? { ...target.analysis, projectTitle: newTitle } : null,
    };
    await persistProject(updated, 'Renamed project');
    notify('success', 'Project renamed');
  };

  const handleUpdateAnalysis = (nextAnalysis: AnalysisData, saveImmediate = false) => {
    if (!activeProject) return;
    const updated: ProjectRecord = {
      ...activeProject,
      analysis: nextAnalysis,
    };
    if (saveImmediate) {
      persistProject(updated);
    } else {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setHasUnsavedChanges(true);
    }
  };

  const handleUpdateChatHistory = (projectId: string, messages: ChatMessage[]) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    const updated: ProjectRecord = {
      ...target,
      chatHistory: messages,
    };
    persistProject(updated);
  };

  const handleUpdateQuestions = (questions: ClientQuestion[], saveImmediate = false) => {
    if (!activeProject || !activeProject.analysis) return;
    const nextAnalysis: AnalysisData = {
      ...activeProject.analysis,
      clientQuestions: questions,
    };
    const nextStatus =
      questions.every((q) => q.answered) && activeProject.status === 'Needs Clarification'
        ? 'Analyzed'
        : activeProject.status;

    const updated: ProjectRecord = {
      ...activeProject,
      analysis: nextAnalysis,
      status: nextStatus,
    };

    if (saveImmediate) {
      persistProject(updated, 'Saved client question responses');
      notify('success', 'Client question responses saved');
    } else {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setHasUnsavedChanges(true);
    }
  };

  const handleReanalyzeWithAnswers = async (questions: ClientQuestion[]) => {
    if (!activeProject || !activeProject.analysis) return;
    setIsReanalyzing(true);
    try {
      const updatedAnalysis = await reanalyzeProjectRequest(
        activeProject.input,
        activeProject.analysis,
        questions
      );
      const nextVersionNum =
        (activeProject.versions[activeProject.versions.length - 1]?.versionNumber || 1) + 1;
      const now = new Date().toISOString();
      const updatedProject: ProjectRecord = {
        ...activeProject,
        status:
          updatedAnalysis.clientQuestions.filter((q) => !q.answered).length === 0
            ? 'Finalized'
            : 'Analyzed',
        analysis: updatedAnalysis,
        versions: [
          ...activeProject.versions,
          {
            versionId: `ver-${Date.now()}`,
            versionNumber: nextVersionNum,
            createdAt: now,
            note: `Re-analyzed with ${questions.filter((q) => q.answered && q.answer.trim()).length} client answers`,
            analysis: structuredClone(updatedAnalysis),
          },
        ],
      };
      await persistProject(updatedProject, 'Re-analyzed project with client answers');
      notify('success', 'Project re-analyzed and Version ' + nextVersionNum + ' saved');
      setRoute('analysis');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Re-analysis failed');
    } finally {
      setIsReanalyzing(false);
    }
  };

  const handleRegenerateSection = async (sectionKey: string) => {
    if (!activeProject || !activeProject.analysis) return;
    setIsRegeneratingSection(sectionKey);
    try {
      const patch = await regenerateSectionRequest(
        activeProject.input,
        activeProject.analysis,
        sectionKey
      );
      const updatedAnalysis: AnalysisData = {
        ...activeProject.analysis,
        ...patch,
      };
      await persistProject(
        { ...activeProject, analysis: updatedAnalysis },
        `Regenerated ${sectionKey} section`
      );
      notify('success', 'Section updated with fresh AI analysis');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to regenerate section');
    } finally {
      setIsRegeneratingSection(null);
    }
  };

  const handleUpdateReportDraft = (
    analysis: AnalysisData,
    customizations: DocumentCustomizations,
    status?: ProjectRecord['status']
  ) => {
    if (!activeProject) return;
    const updated: ProjectRecord = {
      ...activeProject,
      analysis,
      documentCustomizations: customizations,
      status: status || activeProject.status,
    };
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setHasUnsavedChanges(true);
  };

  const handleSaveActiveProject = async () => {
    if (!activeProject || !activeProject.analysis) return;
    const nextVersionNum =
      (activeProject.versions[activeProject.versions.length - 1]?.versionNumber || 0) + 1;
    const updated: ProjectRecord = {
      ...activeProject,
      status: 'Finalized',
      versions: [
        ...activeProject.versions,
        {
          versionId: `ver-${Date.now()}`,
          versionNumber: nextVersionNum,
          createdAt: new Date().toISOString(),
          note: 'Saved report edits',
          analysis: structuredClone(activeProject.analysis),
        },
      ],
    };
    await persistProject(updated, 'Saved edited report');
    notify('success', 'Project modifications saved');
  };

  const handleRestoreOriginal = () => {
    if (!activeProject || !activeProject.originalGeneratedAnalysis) return;
    setConfirmState({
      open: true,
      title: 'Restore original AI-generated content?',
      description:
        'This reverts manual edits in the document editor back to the initial generated analysis.',
      confirmLabel: 'Restore Content',
      destructive: true,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const restored: ProjectRecord = {
          ...activeProject,
          analysis: structuredClone(activeProject.originalGeneratedAnalysis!),
          documentCustomizations: {
            ...DEFAULT_CUSTOMIZATIONS,
            template: settings.defaultTemplate || 'minimal',
            authorName: settings.displayName,
          },
        };
        await persistProject(restored, 'Restored original AI content');
        notify('info', 'Original generated content restored');
      },
    });
  };

  const handleRestoreVersion = (version: ProjectVersion) => {
    if (!activeProject) return;
    const restored: ProjectRecord = {
      ...activeProject,
      analysis: structuredClone(version.analysis),
    };
    persistProject(restored, `Restored Version ${version.versionNumber}`);
    notify('success', `Restored Version ${version.versionNumber}`);
    setRoute('analysis');
  };

  const handleToggleShare = async (): Promise<string | null> => {
    if (!activeProject) return null;
    const token =
      activeProject.shareToken ||
      `${activeProject.id.slice(-6)}-${Math.random().toString(36).slice(2, 10)}`;
    const updated: ProjectRecord = {
      ...activeProject,
      shareToken: token,
      shareEnabled: true,
    };
    await persistProject(updated, 'Enabled shareable report link');
    return `${window.location.origin}/?share=${token}`;
  };

  const handleClearHistory = () => {
    setConfirmState({
      open: true,
      title: 'Clear all saved project history?',
      description:
        'All saved projects, analyses, export logs, and activity logs for this workspace will be permanently deleted.',
      confirmLabel: 'Clear Everything',
      destructive: true,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const existingProjects = [...projects];
        const preservedTheme = settings.theme;
        clearAllLocalData();
        saveSettings({ ...settings, theme: preservedTheme });
        setProjects([]);
        setActivities([]);
        setExportLogs([]);
        setActiveProjectId(null);

        for (const proj of existingProjects) {
          if (user && isVerified) {
            deleteProjectFromFirestore(user.uid, proj).catch(() => undefined);
          }
          try {
            await deleteServerProject(proj.id);
          } catch {
            // ignore
          }
        }
        notify('info', 'Workspace history cleared');
      },
    });
  };

  const handleExportWorkspaceBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify({ settings, projects }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `briefready-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify('success', 'Workspace backup JSON exported');
  }, [settings, projects, notify]);

  const renderEmptyAnalyzedState = (featureName: string) => (
    <div className="mx-auto max-w-xl br-card p-10 text-center space-y-4">
      <FileText className="h-9 w-9 text-[#2447A8] dark:text-blue-400 mx-auto" />
      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
        No Analyzed Project Selected
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Create and analyze a project request first to open {featureName}.
      </p>
      <button
        type="button"
        onClick={() => {
          setPrefillInput(null);
          setAnalysisError(null);
          setRoute('new-analysis');
        }}
        className="br-btn-primary px-4 py-2 text-sm"
      >
        <Sparkles className="h-4 w-4" />
        <span>New Analysis</span>
      </button>
    </div>
  );

  const renderAuthGate = () => (
    <div className="mx-auto max-w-xl br-card p-10 text-center space-y-5">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2447A8] dark:text-blue-400">
        <Lock className="h-6 w-6" />
      </div>
      <div className="space-y-2">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Sign in to access your BriefReady workspace
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Your projects, requirement analyses, version snapshots, and export history are scoped
          privately to your account and synced securely via Cloud Firestore.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => openAuthModal('signin')}
          className="br-btn-primary px-5 py-2.5 text-sm"
        >
          <span>Sign In / Create Account</span>
        </button>
        <button
          type="button"
          onClick={() => setRoute('brief-review')}
          className="br-btn-secondary px-4 py-2.5 text-sm"
        >
          <FileCheck2 className="h-4 w-4" />
          <span>Try Quick Brief Review</span>
        </button>
      </div>
    </div>
  );

  if (activeShareToken) {
    return (
      <SharedReportView
        token={activeShareToken}
        onExitShare={() => {
          window.history.replaceState({}, '', '/');
          setActiveShareToken(null);
          setRoute('dashboard');
        }}
      />
    );
  }

  if (route === 'landing') {
    return (
      <WorkspaceErrorBoundary onResetHome={() => setRoute('landing')}>
        <LandingPage
          projectCount={projects.length}
          userSettings={settings}
          onToggleTheme={handleToggleTheme}
          onOpenAuthModal={openAuthModal}
          onStartAnalyzing={() => {
            setPrefillInput(null);
            setAnalysisError(null);
            setRoute('new-analysis');
          }}
          onOpenBriefReview={() => setRoute('brief-review')}
          onOpenDashboard={() => setRoute('dashboard')}
          onTryExample={() => {
            setPrefillInput(SAMPLE_PROJECT_INPUTS[0].input);
            setAnalysisError(null);
            setRoute('new-analysis');
          }}
          onNotify={notify}
        />
        <AuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => notify('success', 'Signed in — cloud workspace sync enabled')}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </WorkspaceErrorBoundary>
    );
  }

  const requiresAuthGate = authReady && !user && PROTECTED_WORKSPACE_ROUTES.includes(route);
  const isSettingsRoute =
    route === 'settings-profile' ||
    route === 'settings-account' ||
    route === 'settings-appearance' ||
    route === 'settings-language' ||
    route === 'settings-preferences' ||
    route === 'settings-help';

  return (
    <WorkspaceErrorBoundary onResetHome={() => setRoute('landing')}>
      <AppShell
        activeRoute={route}
        onNavigate={handleNavigate}
        activeProject={activeProject}
        analyzedProjects={analyzedProjects}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          setHasUnsavedChanges(false);
        }}
        userSettings={settings}
        onToggleTheme={handleToggleTheme}
        onOpenAuthModal={() => openAuthModal('signin')}
        activities={activities}
        onOpenNotificationsProject={(projectId) => {
          const target = projects.find((p) => p.id === projectId);
          if (target) {
            handleOpenProject(target, 'analysis');
          } else {
            setRoute('dashboard');
          }
        }}
        onExportBackup={handleExportWorkspaceBackup}
        hasUnsavedChanges={hasUnsavedChanges}
      >
        {requiresAuthGate ? (
          renderAuthGate()
        ) : (
          <>
            {route === 'brief-review' && <BriefReviewView onNotify={notify} />}

            {route === 'dashboard' && (
              <DashboardView
                projects={projects}
                activities={activities}
                exportLogs={exportLogs}
                settings={settings}
                onNewAnalysis={() => {
                  setPrefillInput(null);
                  setAnalysisError(null);
                  setRoute('new-analysis');
                }}
                onOpenDocAnalyzer={() => {
                  setPrefillInput(null);
                  setAnalysisError(null);
                  setRoute('document-analyzer');
                }}
                onOpenProject={handleOpenProject}
                onDuplicateProject={handleDuplicateProject}
                onDeleteProject={handleDeleteProject}
                onOpenProjects={() => setRoute('projects')}
                onOpenExportHistory={() => setRoute('export-history')}
              />
            )}

            {(route === 'new-analysis' || route === 'document-analyzer') && (
              <NewAnalysisView
                key={`${route}-${prefillInput?.title || 'blank'}`}
                initialInput={prefillInput}
                defaultLanguage={settings.preferredLanguage}
                aiConfigured={aiConfigured}
                isAnalyzing={isAnalyzing}
                analysisError={analysisError}
                standaloneUploadMode={route === 'document-analyzer'}
                onSubmitAnalysis={handleSubmitAnalysis}
                onSaveDraft={handleSaveDraft}
                onNotify={notify}
              />
            )}

            {route === 'analysis' &&
              (activeProject?.analysis ? (
                <AnalysisResultsView
                  project={activeProject}
                  isRegeneratingSection={isRegeneratingSection}
                  onUpdateAnalysis={handleUpdateAnalysis}
                  onRegenerateSection={handleRegenerateSection}
                  onSaveProject={handleSaveActiveProject}
                  onNavigateEvidenceExplorer={() => setRoute('evidence-explorer')}
                  onNavigateQuestions={() => setRoute('questions')}
                  onNavigateReport={() => setRoute('report')}
                  onNavigateAnalystChat={() => setRoute('analyst-chat')}
                  onNavigateRiskAnalysis={() => setRoute('risk-analysis')}
                  onNotify={notify}
                />
              ) : (
                renderEmptyAnalyzedState('Requirement Analyzer')
              ))}

            {route === 'evidence-explorer' &&
              (activeProject?.analysis ? (
                <EvidenceExplorerView
                  project={activeProject}
                  onUpdateAnalysis={handleUpdateAnalysis}
                  onNotify={notify}
                />
              ) : (
                renderEmptyAnalyzedState('Evidence Explorer')
              ))}

            {route === 'analyst-chat' && (
              <AnalystChatView
                project={activeProject}
                analyzedProjects={analyzedProjects}
                onSelectProject={(id) => setActiveProjectId(id)}
                onUpdateChatHistory={handleUpdateChatHistory}
                onNewAnalysis={() => {
                  setPrefillInput(null);
                  setRoute('new-analysis');
                }}
                onNotify={notify}
              />
            )}

            {route === 'risk-analysis' && (
              <RiskAndDependencyView
                project={activeProject}
                analyzedProjects={analyzedProjects}
                onSelectProject={(id) => setActiveProjectId(id)}
                onUpdateAnalysis={handleUpdateAnalysis}
                onNotify={notify}
              />
            )}

            {route === 'questions' &&
              (activeProject?.analysis ? (
                <ClientQuestionsView
                  projectTitle={activeProject.analysis.projectTitle}
                  questions={activeProject.analysis.clientQuestions}
                  isReanalyzing={isReanalyzing}
                  onUpdateQuestions={handleUpdateQuestions}
                  onReanalyzeWithAnswers={handleReanalyzeWithAnswers}
                />
              ) : (
                renderEmptyAnalyzedState('Client Clarification Q&A')
              ))}

            {(route === 'report' ||
              route === 'client-reports' ||
              route === 'technical-reports') &&
              (activeProject?.analysis ? (
                <ReportWorkspaceView
                  project={activeProject}
                  settings={settings}
                  forcedReportType={
                    route === 'client-reports'
                      ? 'client'
                      : route === 'technical-reports'
                      ? 'developer'
                      : undefined
                  }
                  hasUnsavedChanges={hasUnsavedChanges}
                  onUpdateProjectDraft={handleUpdateReportDraft}
                  onSaveProject={handleSaveActiveProject}
                  onRestoreOriginal={handleRestoreOriginal}
                  onToggleShare={handleToggleShare}
                  onRecordExport={handleRecordExport}
                  onNotify={notify}
                />
              ) : (
                renderEmptyAnalyzedState('Document Studio')
              ))}

            {route === 'versions' && (
              <VersionHistoryView
                project={activeProject}
                analyzedProjects={analyzedProjects}
                onSelectProject={(id) => setActiveProjectId(id)}
                onRestoreVersion={handleRestoreVersion}
              />
            )}

            {(route === 'projects' ||
              route === 'recent-projects' ||
              route === 'saved-reports') && (
              <ProjectsView
                projects={projects}
                filterMode={
                  route === 'recent-projects'
                    ? 'recent'
                    : route === 'saved-reports'
                    ? 'saved-reports'
                    : 'all'
                }
                onNewAnalysis={() => {
                  setPrefillInput(null);
                  setAnalysisError(null);
                  setRoute('new-analysis');
                }}
                onOpenProject={handleOpenProject}
                onRenameProject={handleRenameProject}
                onDuplicateProject={handleDuplicateProject}
                onDeleteProject={handleDeleteProject}
                onRecordExport={handleRecordExport}
                onNotify={notify}
              />
            )}

            {route === 'export-history' && (
              <ExportHistoryView
                logs={exportLogs}
                projects={projects}
                onOpenProjectReport={(proj) => {
                  setActiveProjectId(proj.id);
                  setRoute('report');
                }}
                onNotify={notify}
              />
            )}

            {isSettingsRoute && (
              <SettingsView
                settings={settings}
                projects={projects}
                aiConfigured={aiConfigured}
                pdfEngine={pdfEngine}
                activeSection={getSettingsSectionFromRoute(route)}
                onUpdateSettings={(next) => {
                  setSettings(next);
                  if (authReady && user && isVerified) {
                    saveUserProfileSettings(user, next).catch(() => undefined);
                  }
                  notify('success', 'Settings saved');
                }}
                onOpenAuthModal={() => openAuthModal('signin')}
                onClearHistory={handleClearHistory}
              />
            )}
          </>
        )}
      </AppShell>

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => notify('success', 'Signed in — cloud workspace sync enabled')}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        destructive={confirmState.destructive}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </WorkspaceErrorBoundary>
  );
}
