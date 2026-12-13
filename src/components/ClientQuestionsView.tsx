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
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Client Clarification Questions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {projectTitle} ·{' '}
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {answeredCount}/{questions.length}
            </span>{' '}
            answered
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="br-btn-secondary text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Custom Question</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateQuestions(questions, true)}
            className="br-btn-secondary text-xs sm:text-sm"
          >
            <Save className="h-4 w-4" />
            <span>Save Responses</span>
          </button>
          <button
            type="button"
            disabled={isReanalyzing}
            onClick={() => onReanalyzeWithAnswers(questions)}
            className="br-btn-primary text-xs sm:text-sm"
          >
            {isReanalyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>{isReanalyzing ? 'Re-Analyzing...' : 'Submit Answers & Re-Analyze'}</span>
          </button>
        </div>
      </div>

      {/* Add Custom Question Panel */}
      {showAddForm && (
        <div className="br-card p-5 space-y-4">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Add Custom Clarification Question
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="custom-q-category" className="br-label">
                Category
              </label>
              <select
                id="custom-q-category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as QuestionCategory)}
                className="br-input"
              >
                {QUESTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="custom-q-priority" className="br-label">
                Priority
              </label>
              <select
                id="custom-q-priority"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as Priority)}
                className="br-input"
              >
                <option value="Critical" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                  Critical
                </option>
                <option value="High" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                  High
                </option>
                <option value="Medium" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                  Medium
                </option>
                <option value="Low" className="bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100">
                  Low
                </option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="custom-q-text" className="br-label">
              Question
            </label>
            <input
              id="custom-q-text"
              type="text"
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="e.g., Does the client already have an existing domain and hosting provider?"
              className="br-input"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="br-btn-secondary py-1.5 px-3 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={addCustomQuestion}
              className="br-btn-primary py-1.5 px-4 text-xs"
            >
              Add Question
            </button>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedCategory === 'All'
                ? 'bg-[#2447A8] text-white'
                : 'bg-white dark:bg-[#131b2b] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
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
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#2447A8] text-white'
                    : 'bg-white dark:bg-[#131b2b] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-1 shrink-0 self-start">
          {(['all', 'open', 'answered'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-semibold rounded-md capitalize whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-white dark:bg-[#131b2b] text-slate-900 dark:text-slate-100 shadow-xs border border-slate-200 dark:border-slate-800'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Question Cards */}
      {sortedAndFiltered.length === 0 ? (
        <div className="br-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No client questions match the selected category or status filter.
        </div>
      ) : (
        <div className="space-y-4">
          {sortedAndFiltered.map((q) => {
            const isEditing = editingId === q.id;
            return (
              <div key={q.id} className="br-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => updateOne(q.id, { answered: !q.answered })}
                      aria-label={q.answered ? 'Mark as unanswered' : 'Mark as answered'}
                      className="mt-0.5 text-slate-500 dark:text-slate-400 hover:text-[#2447A8] dark:text-blue-400 shrink-0 cursor-pointer"
                    >
                      {q.answered ? (
                        <CheckCircle2 className="h-5 w-5 text-[#067647]" />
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
                              ? 'text-[#B42318]'
                              : q.priority === 'High'
                              ? 'text-[#B54708]'
                              : 'text-[#2447A8] dark:text-blue-400'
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
                            aria-label="Edit question text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="br-input py-1.5"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editDraft.trim()) {
                                updateOne(q.id, { question: editDraft.trim() });
                              }
                              setEditingId(null);
                            }}
                            className="br-btn-primary py-1.5 px-3 text-xs"
                          >
                            Done
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{q.question}</p>
                      )}
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Why it matters: {q.reason}</p>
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
                      aria-label={`Edit question: ${q.question}`}
                      className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:bg-slate-900/60 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuestion(q.id)}
                      title="Remove question"
                      aria-label={`Remove question: ${q.question}`}
                      className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="pl-8">
                  <label htmlFor={`answer-${q.id}`} className="sr-only">
                    Client response for {q.question}
                  </label>
                  <textarea
                    id={`answer-${q.id}`}
                    rows={2}
                    value={q.answer}
                    onChange={(e) =>
                      updateOne(q.id, {
                        answer: e.target.value,
                        answered: e.target.value.trim().length > 0 ? true : q.answered,
                      })
                    }
                    placeholder="Enter client response here..."
                    className="br-input"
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
