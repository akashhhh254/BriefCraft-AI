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
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <Bot className="h-9 w-9 text-indigo-600 dark:text-indigo-400 mx-auto" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          AI Business Analyst
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {analyzedProjects.length > 0
            ? 'Select an analyzed project below to start asking questions grounded in its specification.'
            : 'Analyze a project first so the AI Business Analyst can inspect its requirements, gaps, risks, and architecture.'}
        </p>
        {analyzedProjects.length > 0 ? (
          <div className="max-w-sm mx-auto">
            <select
              onChange={(e) => e.target.value && onSelectProject(e.target.value)}
              defaultValue=""
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="" disabled>
                Choose an analyzed project...
              </option>
              {analyzedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.analysis?.projectTitle || p.input.title}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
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
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Business Analyst
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Context-aware Q&amp;A grounded in{' '}
            <strong className="text-slate-900 dark:text-white">{analysis.projectTitle}</strong> (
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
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
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Conversation */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-[440px] max-h-[62vh]">
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {messages.length === 0 ? (
            <div className="py-10 text-center max-w-md mx-auto space-y-2">
              <Bot className="h-8 w-8 text-indigo-600 dark:text-indigo-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Ask anything about this project’s scope, gaps, or architecture
              </p>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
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
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.content}
                </div>

                {m.role === 'user' && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              <span>AI Business Analyst is reviewing project specification...</span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-5 mb-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about missing requirements, architecture, risks, or timeline..."
            disabled={isSending}
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer shrink-0"
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
