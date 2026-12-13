import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bot,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type { ChatMessage, ProjectRecord } from '../types/briefready';
import { sendAnalystChat } from '../services/apiService';

interface AnalystChatViewProps {
  project: ProjectRecord | null;
  analyzedProjects: ProjectRecord[];
  onSelectProject: (id: string) => void;
  onUpdateChatHistory: (projectId: string, messages: ChatMessage[]) => void;
  onNewAnalysis: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const STARTER_PROMPTS = [
  'What information is missing?',
  'Explain the technical architecture',
  'What are the biggest project risks?',
  'Which features should be developed first?',
  'Explain the estimated timeline',
];

export function AnalystChatView({
  project,
  analyzedProjects,
  onSelectProject,
  onUpdateChatHistory,
  onNewAnalysis,
  onNotify,
}: AnalystChatViewProps) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!project || !project.analysis) {
    return (
      <div className="mx-auto max-w-3xl br-card p-8 text-center space-y-4">
        <Bot className="h-9 w-9 text-[#2447A8] dark:text-blue-400 mx-auto" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">AI Business Analyst</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {analyzedProjects.length > 0
            ? 'Select an analyzed project below to start asking questions grounded in its specification.'
            : 'Analyze a project first so the AI Business Analyst can inspect its requirements, gaps, risks, and architecture.'}
        </p>
        {analyzedProjects.length > 0 ? (
          <div className="max-w-sm mx-auto">
            <select
              aria-label="Choose analyzed project"
              onChange={(e) => e.target.value && onSelectProject(e.target.value)}
              defaultValue=""
              className="br-input"
            >
              <option value="" disabled className="bg-white dark:bg-[#131b2b] text-[#667085]">
                Choose an analyzed project...
              </option>
              {analyzedProjects.map((p) => (
                <option key={p.id} value={p.id} className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                  {p.analysis?.projectTitle || p.input.title}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <button
            type="button"
            onClick={onNewAnalysis}
            className="br-btn-primary"
          >
            <Sparkles className="h-4 w-4" />
            <span>Analyze a Project</span>
          </button>
        )}
      </div>
    );
  }

  const messages = project.chatHistory || [];
  const analysis = project.analysis;

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;
    setErrorMsg(null);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextWithUser = [...messages, userMsg];
    onUpdateChatHistory(project.id, nextWithUser);
    setInput('');
    setIsSending(true);

    try {
      const reply = await sendAnalystChat({
        input: project.input,
        analysis,
        history: messages,
        question: trimmed,
      });
      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateChatHistory(project.id, [...nextWithUser, assistantMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI Analyst failed to respond';
      setErrorMsg(msg);
      onNotify('error', msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuestion(input);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI Business Analyst
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Context-aware Q&amp;A grounded in{' '}
            <strong className="text-slate-900 dark:text-slate-100">{analysis.projectTitle}</strong> (
            {project.input.language})
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onUpdateChatHistory(project.id, []);
              onNotify('info', 'Cleared conversation for this project');
            }}
            className="br-btn-secondary py-1.5 px-3 text-xs shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Prompt Suggestions */}
      <div className="flex flex-wrap items-center gap-2">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isSending}
            onClick={() => submitQuestion(prompt)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131b2b] px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:border-[#2447A8] hover:text-[#2447A8] dark:text-blue-400 hover:bg-[#EEF3FF] dark:bg-blue-950/40 transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Conversation */}
      <div className="br-card flex flex-col min-h-[440px] max-h-[62vh] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {messages.length === 0 ? (
            <div className="py-10 text-center max-w-md mx-auto space-y-2">
              <Bot className="h-8 w-8 text-[#2447A8] dark:text-blue-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ask anything about this project’s scope, gaps, or architecture
              </p>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Responses reference confirmed requirements, missing information, risks, milestones,
                and open client questions from {analysis.projectTitle}.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex items-start gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}
              >
                {m.role === 'assistant' && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF3FF] dark:bg-blue-950/40 text-[#2447A8] dark:text-blue-400">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#2447A8] text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {m.content}
                </div>

                {m.role === 'user' && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E4E7EC] text-slate-900 dark:text-slate-100">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-[#2447A8] dark:text-blue-400" />
              <span>AI Business Analyst is reviewing project specification...</span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-5 mb-3 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 flex items-center gap-2 text-xs text-[#B42318]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2 bg-white dark:bg-[#131b2b]"
        >
          <input
            type="text"
            aria-label="Ask AI Business Analyst"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about missing requirements, architecture, risks, or timeline..."
            disabled={isSending}
            className="br-input flex-1"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="br-btn-primary shrink-0"
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
