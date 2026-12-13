import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Eraser,
  FileCheck2,
  FileUp,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { LanguageOption, ProjectInput } from '../types/briefready';
import {
  PROJECT_TEMPLATE_PRESETS,
  SAMPLE_PROJECT_INPUTS,
} from '../services/storageService';
import { extractUploadedDocument } from '../services/apiService';

interface NewAnalysisViewProps {
  initialInput?: ProjectInput | null;
  defaultLanguage: LanguageOption;
  aiConfigured: boolean | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  standaloneUploadMode?: boolean;
  onSubmitAnalysis: (input: ProjectInput) => void;
  onSaveDraft: (input: ProjectInput) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const CATEGORIES = [
  'Web Application',
  'Mobile App',
  'SaaS Platform',
  'E-Commerce & Marketplace',
  'Internal Business Tool',
  'API & Integration',
  'AgriTech / GovTech',
  'Healthcare / EdTech',
  'Other',
];

export function NewAnalysisView({
  initialInput,
  defaultLanguage,
  aiConfigured,
  isAnalyzing,
  analysisError,
  standaloneUploadMode = false,
  onSubmitAnalysis,
  onSaveDraft,
  onNotify,
}: NewAnalysisViewProps) {
  const [title, setTitle] = useState(initialInput?.title || '');
  const [category, setCategory] = useState(initialInput?.category || 'Web Application');
  const [language, setLanguage] = useState<LanguageOption>(
    initialInput?.language || defaultLanguage
  );
  const [templatePreset, setTemplatePreset] = useState(
    initialInput?.templatePreset || 'standard'
  );
  const [industry, setIndustry] = useState(initialInput?.industry || '');
  const [targetAudience, setTargetAudience] = useState(initialInput?.targetAudience || '');
  const [budget, setBudget] = useState(initialInput?.budget || '');
  const [timeline, setTimeline] = useState(initialInput?.timeline || '');
  const [additionalContext, setAdditionalContext] = useState(
    initialInput?.additionalContext || ''
  );
  const [description, setDescription] = useState(initialInput?.description || '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [extractingFile, setExtractingFile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const buildPayload = (): ProjectInput => ({
    title: title.trim() || 'Untitled Project',
    category,
    language,
    templatePreset,
    industry: industry.trim() || undefined,
    targetAudience: targetAudience.trim() || undefined,
    budget: budget.trim() || undefined,
    timeline: timeline.trim() || undefined,
    additionalContext: additionalContext.trim() || undefined,
    description: description.trim(),
  });

  const handleAnalyzeClick = () => {
    setValidationError(null);
    if (description.trim().length < 10) {
      setValidationError(
        'Please enter at least 10 characters describing the project idea, or upload a document.'
      );
      return;
    }
    onSubmitAnalysis(buildPayload());
  };

  const handleSaveDraftClick = () => {
    if (!title.trim() && description.trim().length < 5) {
      setValidationError('Enter a project title or brief description before saving a draft.');
      return;
    }
    setValidationError(null);
    onSaveDraft(buildPayload());
  };

  const handleClear = () => {
    setTitle('');
    setDescription('');
    setIndustry('');
    setTargetAudience('');
    setBudget('');
    setTimeline('');
    setAdditionalContext('');
    setUploadedFileName(null);
    setValidationError(null);
  };

  const applySample = (sample: (typeof SAMPLE_PROJECT_INPUTS)[number]['input']) => {
    setTitle(sample.title);
    setCategory(sample.category);
    setLanguage(sample.language);
    setTemplatePreset(sample.templatePreset || 'standard');
    setIndustry(sample.industry || '');
    setTargetAudience(sample.targetAudience || '');
    setBudget(sample.budget || '');
    setTimeline(sample.timeline || '');
    setAdditionalContext(sample.additionalContext || '');
    setDescription(sample.description);
    setUploadedFileName(null);
    setValidationError(null);
    onNotify('info', `Loaded sample input: ${sample.title}`);
  };

  const processUploadedFile = async (file: File) => {
    setExtractingFile(true);
    try {
      const result = await extractUploadedDocument(file);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      setUploadedFileName(result.fileName);
      setDescription((prev) => (prev.trim() ? `${prev.trim()}\n\n${result.text}` : result.text));
      setValidationError(null);
      onNotify(
        'success',
        `Extracted ${result.charCount.toLocaleString()} characters from ${result.fileName}`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to extract uploaded file');
    } finally {
      setExtractingFile(false);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processUploadedFile(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processUploadedFile(file);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {standaloneUploadMode ? 'Document Analyzer' : 'New Project Analysis'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {standaloneUploadMode
              ? 'Drag and drop a PDF, DOCX, TXT, or Markdown specification to extract text and run AI requirement analysis.'
              : 'Paste an unstructured client request, select a scoping template, or upload a PDF/DOCX document.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={extractingFile || isAnalyzing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {extractingFile ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileUp className="h-4 w-4" />
            )}
            <span>{extractingFile ? 'Extracting...' : 'Browse File'}</span>
          </button>
        </div>
      </div>

      {aiConfigured === false && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900 dark:text-amber-200">
            <p className="font-semibold">Gemini API key is not configured on the server</p>
            <p className="mt-1 text-xs leading-relaxed">
              Add <code className="font-mono">GEMINI_API_KEY</code> in AI Studio{' '}
              <strong>Settings &gt; Secrets</strong> to run live AI requirement analysis. You can
              still save drafts and manage existing projects.
            </p>
          </div>
        </div>
      )}

      {/* Drag & Drop Document Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !extractingFile && !isAnalyzing && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`rounded-xl border-2 border-dashed p-5 transition-colors cursor-pointer ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-700'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              {extractingFile ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : uploadedFileName ? (
                <FileCheck2 className="h-5 w-5" />
              ) : (
                <FileUp className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {uploadedFileName
                  ? `Extracted: ${uploadedFileName}`
                  : 'Drag & drop a project document here, or click to upload'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Supports PDF, DOCX, TXT, and Markdown briefs (max 10 MB). Extracted text populates
                the editor below for review before AI analysis.
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0">
            .PDF · .DOCX · .TXT · .MD
          </span>
        </div>
      </div>

      {/* Project Template Selector */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Layers className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Project Template Preset</span>
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Tailors category and scoping focus
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {PROJECT_TEMPLATE_PRESETS.map((preset) => {
            const active = templatePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => {
                  setTemplatePreset(preset.id);
                  setCategory(preset.category);
                }}
                className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <p
                  className={`text-xs font-semibold ${
                    active
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {preset.label}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {preset.hint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sample Inputs Bar */}
      {!standaloneUploadMode && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Sample requests (English, Hindi &amp; Hinglish):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_PROJECT_INPUTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => applySample(sample.input)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {sample.label} ({sample.badge})
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Input Form */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="project-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Project Title
            </label>
            <input
              id="project-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., ClinicFlow Portal"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label
              htmlFor="project-category"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Project Category
            </label>
            <select
              id="project-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="analysis-language"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Analysis &amp; Report Language
            </label>
            <select
              id="analysis-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageOption)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिंदी)</option>
              <option value="Hinglish">Hinglish (Hindi + English)</option>
              <option value="Bilingual">Bilingual (English + हिंदी)</option>
            </select>
          </div>
        </div>

        {/* Core Project Description */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="project-description"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Project Description / Extracted Document Text <span className="text-red-600">*</span>
            </label>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {description.length.toLocaleString()} chars
              </span>
              {(description.length > 0 || title.length > 0) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Clear Input</span>
                </button>
              )}
            </div>
          </div>

          <textarea
            id="project-description"
            rows={10}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Paste an email, WhatsApp/Slack thread, meeting transcript, or Hindi/Hinglish/English brief here..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-3 text-sm leading-relaxed text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Supports English, Hindi (देवनागरी), and Hinglish input. Unknown details remain flagged
            rather than assumed.
          </p>
        </div>

        {/* Optional Metadata */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Optional Context (Leave blank if unknown—AI will flag gaps automatically)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="opt-industry"
                className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
              >
                Industry
              </label>
              <input
                id="opt-industry"
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., FinTech, Retail"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="opt-audience"
                className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
              >
                Target Audience
              </label>
              <input
                id="opt-audience"
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., B2B buyers, clinics"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="opt-budget"
                className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
              >
                Budget (Optional)
              </label>
              <input
                id="opt-budget"
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g., $15,000"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="opt-timeline"
                className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
              >
                Timeline (Optional)
              </label>
              <input
                id="opt-timeline"
                type="text"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                placeholder="e.g., 8 weeks"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="opt-context"
              className="block text-xs text-slate-500 dark:text-slate-400 mb-1"
            >
              Additional Context or Constraints (Optional)
            </label>
            <input
              id="opt-context"
              type="text"
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              placeholder="e.g., Must integrate with existing Shopify store or comply with HIPAA"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Validation / API Error Banner */}
        {(validationError || analysisError) && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-800 dark:text-red-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {validationError ? 'Input validation error' : 'AI Analysis Failed'}
                </p>
                <p className="text-xs mt-0.5">{validationError || analysisError}</p>
              </div>
            </div>
            {analysisError && (
              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleSaveDraftClick}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            Save as Draft
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleAnalyzeClick}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Project with AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Analyze Project</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Skeleton Progress Panel while Analyzing */}
      {isAnalyzing && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-slate-900 dark:text-white">
              Running structured requirement extraction...
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Auditing 20 sections, contradictions, API endpoints &amp; readiness score
            </span>
          </div>
          <div className="space-y-2.5 animate-pulse">
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full" />
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
          </div>
        </div>
      )}
    </div>
  );
}
