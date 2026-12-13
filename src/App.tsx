import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ActivityEntry,
  AnalysisData,
  ClientQuestion,
  DocumentCustomizations,
  ProjectInput,
  ProjectRecord,
  ProjectVersion,
  UserSettings,
} from './types/briefready';
import {
  clearAllLocalData,
  DEFAULT_CUSTOMIZATIONS,
  loadActivities,
  loadLocalProjects,
  loadSettings,
  recordActivity,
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
import { LandingPage } from './components/LandingPage';
import { AppShell, type WorkspaceRoute } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { NewAnalysisView } from './components/NewAnalysisView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { ClientQuestionsView } from './components/ClientQuestionsView';
import { ReportWorkspaceView } from './components/ReportWorkspaceView';
import { ProjectsView } from './components/ProjectsView';
import { VersionHistoryView } from './components/VersionHistoryView';
import { SettingsView } from './components/SettingsView';
import { SharedReportView } from './components/SharedReportView';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { ConfirmDialog } from './components/ConfirmDialog';

export default function App() {
  const shareTokenFromUrl = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('share');
  }, []);

  const [activeShareToken, setActiveShareToken] = useState<string | null>(shareTokenFromUrl);
  const [route, setRoute] = useState<WorkspaceRoute>('landing');
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [projects, setProjects] = useState<ProjectRecord[]>(() => loadLocalProjects());
  const [activities, setActivities] = useState<ActivityEntry[]>(() => loadActivities());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [prefillInput, setPrefillInput] = useState<ProjectInput | null>(null);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [pdfEngine, setPdfEngine] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [isRegeneratingSection, setIsRegeneratingSection] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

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

  // Sync theme to <html>
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Initial health & server project hydration
  useEffect(() => {
    checkHealth()
      .then((h) => {
        setAiConfigured(h.aiConfigured);
        setPdfEngine(h.pdfEngine);
      })
      .catch(() => {
        setAiConfigured(false);
      });

    fetchServerProjects()
      .then((serverList) => {
        if (serverList.length > 0) {
          setProjects((localList) => {
            const mergedMap = new Map<string, ProjectRecord>();
            for (const p of localList) mergedMap.set(p.id, p);
            for (const p of serverList) {
              const existing = mergedMap.get(p.id);
              if (!existing || new Date(p.updatedAt) >= new Date(existing.updatedAt)) {
                mergedMap.set(p.id, p);
              }
            }
            const merged = Array.from(mergedMap.values()).sort(
              (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            );
            saveLocalProjects(merged);
            return merged;
          });
        }
      })
      .catch(() => {
        // Local storage remains active
      });
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const persistProject = useCallback(
    async (record: ProjectRecord, activityAction?: string) => {
      const updatedRecord: ProjectRecord = {
        ...record,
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
      if (activityAction) {
        setActivities(
          recordActivity(
            updatedRecord.id,
            updatedRecord.analysis?.projectTitle || updatedRecord.input.title,
            activityAction
          )
        );
      }
      setHasUnsavedChanges(false);
      try {
        await saveServerProject(updatedRecord);
      } catch {
        // Already persisted in localStorage; server sync will catch up when reachable
      }
    },
    []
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
        input,
        status: openQuestions > 0 ? 'Needs Clarification' : 'Analyzed',
        analysis,
        originalGeneratedAnalysis: structuredClone(analysis),
        documentCustomizations: {
          ...DEFAULT_CUSTOMIZATIONS,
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
      input,
      status: 'Draft',
      analysis: null,
      originalGeneratedAnalysis: null,
      documentCustomizations: {
        ...DEFAULT_CUSTOMIZATIONS,
        authorName: settings.displayName,
      },
      versions: [],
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
    target: 'analysis' | 'questions' | 'report' = 'analysis'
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
      const nextVersionNum = (activeProject.versions[activeProject.versions.length - 1]?.versionNumber || 1) + 1;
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
        'All locally stored projects, analyses, and activity logs will be permanently deleted.',
      confirmLabel: 'Clear Everything',
      destructive: true,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const ids = projects.map((p) => p.id);
        clearAllLocalData();
        setProjects([]);
        setActivities([]);
        setActiveProjectId(null);
        for (const id of ids) {
          try {
            await deleteServerProject(id);
          } catch {
            // ignore
          }
        }
        notify('info', 'Workspace history cleared');
      },
    });
  };

  if (activeShareToken) {
    return (
      <SharedReportView
        token={activeShareToken}
        onExitShare={() => {
          window.history.replaceState({}, '', '/');
          setActiveShareToken(null);
          setRoute('landing');
        }}
      />
    );
  }

  if (route === 'landing') {
    return (
      <>
        <LandingPage
          projectCount={projects.length}
          onStartAnalyzing={() => {
            setPrefillInput(null);
            setAnalysisError(null);
            setRoute('new-analysis');
          }}
          onOpenDashboard={() => setRoute('dashboard')}
          onTryExample={() => {
            setPrefillInput(SAMPLE_PROJECT_INPUTS[0].input);
            setAnalysisError(null);
            setRoute('new-analysis');
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeRoute={route}
        onNavigate={(next) => setRoute(next)}
        activeProject={activeProject}
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))
        }
        hasUnsavedChanges={hasUnsavedChanges}
      >
        {route === 'dashboard' && (
          <DashboardView
            projects={projects}
            activities={activities}
            settings={settings}
            onNewAnalysis={() => {
              setPrefillInput(null);
              setAnalysisError(null);
              setRoute('new-analysis');
            }}
            onOpenProject={handleOpenProject}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onOpenProjects={() => setRoute('projects')}
            onOpenSettings={() => setRoute('settings')}
          />
        )}

        {route === 'new-analysis' && (
          <NewAnalysisView
            key={prefillInput?.title || 'blank'}
            initialInput={prefillInput}
            defaultLanguage={settings.preferredLanguage}
            aiConfigured={aiConfigured}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            onSubmitAnalysis={handleSubmitAnalysis}
            onSaveDraft={handleSaveDraft}
            onNotify={notify}
          />
        )}

        {route === 'analysis' && activeProject && (
          <AnalysisResultsView
            project={activeProject}
            isRegeneratingSection={isRegeneratingSection}
            onRegenerateSection={handleRegenerateSection}
            onSaveProject={handleSaveActiveProject}
            onNavigateQuestions={() => setRoute('questions')}
            onNavigateReport={() => setRoute('report')}
            onNotify={notify}
          />
        )}

        {route === 'questions' && activeProject?.analysis && (
          <ClientQuestionsView
            projectTitle={activeProject.analysis.projectTitle}
            questions={activeProject.analysis.clientQuestions}
            isReanalyzing={isReanalyzing}
            onUpdateQuestions={handleUpdateQuestions}
            onReanalyzeWithAnswers={handleReanalyzeWithAnswers}
          />
        )}

        {route === 'report' && activeProject && (
          <ReportWorkspaceView
            project={activeProject}
            settings={settings}
            hasUnsavedChanges={hasUnsavedChanges}
            onUpdateProjectDraft={handleUpdateReportDraft}
            onSaveProject={handleSaveActiveProject}
            onRestoreOriginal={handleRestoreOriginal}
            onToggleShare={handleToggleShare}
            onNotify={notify}
          />
        )}

        {route === 'versions' && activeProject && (
          <VersionHistoryView
            project={activeProject}
            onRestoreVersion={handleRestoreVersion}
          />
        )}

        {route === 'projects' && (
          <ProjectsView
            projects={projects}
            onNewAnalysis={() => {
              setPrefillInput(null);
              setAnalysisError(null);
              setRoute('new-analysis');
            }}
            onOpenProject={handleOpenProject}
            onRenameProject={handleRenameProject}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onNotify={notify}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            settings={settings}
            projects={projects}
            aiConfigured={aiConfigured}
            pdfEngine={pdfEngine}
            onUpdateSettings={(next) => {
              setSettings(next);
              notify('success', 'Preferences saved');
            }}
            onClearHistory={handleClearHistory}
          />
        )}
      </AppShell>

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
    </>
  );
}
