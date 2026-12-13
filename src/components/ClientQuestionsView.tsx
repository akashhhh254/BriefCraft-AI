import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import type { ClientQuestion, Priority, QuestionCategory } from '../types/briefready';
import { QUESTION_CATEGORIES } from '../types/briefready';

interface ClientQuestionsViewProps {
  projectTitle: string;
  questions: ClientQuestion[];
  isReanalyzing: boolean;
  onUpdateQuestions: (questions: ClientQuestion[], saveImmediate?: boolean) => void;
  onReanalyzeWithAnswers: (questions: ClientQuestion[]) => void;
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function ClientQuestionsView({
  projectTitle,
  questions,
  isReanalyzing,
  onUpdateQuestions,
  onReanalyzeWithAnswers,
}: ClientQuestionsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | QuestionCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'answered'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newCategory, setNewCategory] = useState<QuestionCategory>('Business Requirements');
  const [newPriority, setNewPriority] = useState<Priority>('High');

  const sortedAndFiltered = useMemo(() => {
    return questions
      .filter((q) => {
        if (selectedCategory !== 'All' && q.category !== selectedCategory) return false;
        if (statusFilter === 'open' && q.answered) return false;
        if (statusFilter === 'answered' && !q.answered) return false;
        return true;
      })
      .sort((a, b) => (PRIORITY_WEIGHT[a.priority] ?? 2) - (PRIORITY_WEIGHT[b.priority] ?? 2));
  }, [questions, selectedCategory, statusFilter]);

  const answeredCount = questions.filter((q) => q.answered && q.answer.trim().length > 0).length;

  const updateOne = (id: string, patch: Partial<ClientQuestion>) => {
    const next = questions.map((q) => (q.id === id ? { ...q, ...patch } : q));
    onUpdateQuestions(next, false);
  };

  const deleteQuestion = (id: string) => {
    const next = questions.filter((q) => q.id !== id);
    onUpdateQuestions(next, true);
  };

  const addCustomQuestion = () => {
    if (!newQuestionText.trim()) return;
    const item: ClientQuestion = {
      id: `cq-custom-${Date.now()}`,
      question: newQuestionText.trim(),
      category: newCategory,
      reason: 'Custom stakeholder clarification question added by project team.',
      priority: newPriority,
      answered: false,
      answer: '',
      isCustom: true,
    };
    onUpdateQuestions([item, ...questions], true);
    setNewQuestionText('');
    setShowAddForm(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Client Clarification Questions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {projectTitle} ·{' '}
            <span className="font-mono tabular-nums">
              {answeredCount}/{questions.length}
            </span>{' '}
            answered
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Custom Question</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateQuestions(questions, true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>Save Responses</span>
          </button>
          <button
            type="button"
            disabled={isReanalyzing}
            onClick={() => onReanalyzeWithAnswers(questions)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {isReanalyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>
              {isReanalyzing ? 'Re-Analyzing...' : 'Submit Answers & Re-Analyze'}
            </span>
          </button>
        </div>
      </div>

      {/* Add Custom Question Panel */}
      {showAddForm && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Add Custom Clarification Question
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as QuestionCategory)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {QUESTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as Priority)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Question</label>
            <input
              type="text"
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="e.g., Does the client already have an existing domain and hosting provider?"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={addCustomQuestion}
              className="rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Add Question
            </button>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
            }`}
          >
            All Categories
          </button>
          {QUESTION_CATEGORIES.map((cat) => {
            const count = questions.filter((q) => q.category === cat).length;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 shrink-0 self-start">
          {(['all', 'open', 'answered'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Question Cards */}
      {sortedAndFiltered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
          No client questions match the selected category or status filter.
        </div>
      ) : (
        <div className="space-y-4">
          {sortedAndFiltered.map((q) => {
            const isEditing = editingId === q.id;
            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => updateOne(q.id, { answered: !q.answered })}
                      aria-label={q.answered ? 'Mark as unanswered' : 'Mark as answered'}
                      className="mt-0.5 text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 shrink-0 cursor-pointer"
                    >
                      {q.answered ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{q.category}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            q.priority === 'Critical'
                              ? 'text-red-700 dark:text-red-400'
                              : q.priority === 'High'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-blue-700 dark:text-blue-400'
                          }`}
                        >
                          {q.priority} Priority
                        </span>
                        {q.isCustom && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Custom</span>
                          </>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editDraft.trim()) {
                                updateOne(q.id, { question: editDraft.trim() });
                              }
                              setEditingId(null);
                            }}
                            className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          {q.question}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Why it matters: {q.reason}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(q.id);
                        setEditDraft(q.question);
                      }}
                      title="Edit question"
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuestion(q.id)}
                      title="Remove question"
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="pl-8">
                  <textarea
                    rows={2}
                    value={q.answer}
                    onChange={(e) =>
                      updateOne(q.id, {
                        answer: e.target.value,
                        answered: e.target.value.trim().length > 0 ? true : q.answered,
                      })
                    }
                    placeholder="Enter client response here..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
