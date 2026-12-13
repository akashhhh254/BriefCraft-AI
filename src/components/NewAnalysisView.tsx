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
  X,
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
  const [uploadedCharCount, setUploadedCharCount] = useState<number | null>(null);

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
    setUploadedCharCount(null);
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
    setUploadedCharCount(null);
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
      setUploadedCharCount(result.charCount);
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
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#172033]">
            {standaloneUploadMode ? 'Document Analyzer' : 'New Project Analysis'}
          </h1>
          <p className="mt-1 text-sm text-[#475467]">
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
            className="br-btn-secondary text-xs sm:text-sm"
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
          className="rounded-xl border border-[#FEDF89] bg-[#FFFAEB] p-4 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-[#B54708] shrink-0 mt-0.5" />
          <div className="text-sm text-[#172033]">
            <p className="font-semibold text-[#B54708]">
              Gemini API key is not configured on the server
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#475467]">
              Add <code className="font-mono text-[#172033]">GEMINI_API_KEY</code> in AI Studio{' '}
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
            ? 'border-[#2447A8] bg-[#EEF3FF]'
            : 'border-[#D0D5DD] bg-white hover:border-[#2447A8]'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF3FF] text-[#2447A8]">
              {extractingFile ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : uploadedFileName ? (
                <FileCheck2 className="h-5 w-5 text-[#067647]" />
              ) : (
                <FileUp className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#172033]">
                {uploadedFileName
                  ? `Extracted: ${uploadedFileName}`
                  : 'Drag & drop a project document here, or click to upload'}
              </p>
              <p className="text-xs text-[#475467] mt-0.5">
                Supports PDF, DOCX, TXT, and Markdown briefs (max 10 MB). Extracted text populates
                the editor below for review before AI analysis.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#2447A8] whitespace-nowrap shrink-0">
            .PDF · .DOCX · .TXT · .MD
          </span>
        </div>
      </div>

      {/* Uploaded File Status Card */}
      {uploadedFileName && (
        <div className="rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCheck2 className="h-4 w-4 text-[#067647] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#172033] truncate">
                {uploadedFileName}
              </p>
              <p className="text-[11px] text-[#067647]">
                Extracted and added to brief editor
                {uploadedCharCount !== null
                  ? ` · ${uploadedCharCount.toLocaleString()} characters`
                  : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={extractingFile || isAnalyzing}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-medium text-[#172033] hover:bg-[#F7F8FA] cursor-pointer"
            >
              Replace File
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadedFileName(null);
                setUploadedCharCount(null);
              }}
              aria-label="Dismiss uploaded file notice"
              className="inline-flex items-center gap-1 rounded-md border border-[#D0D5DD] bg-white px-2 py-1 text-xs font-medium text-[#475467] hover:text-[#172033] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Dismiss</span>
            </button>
          </div>
        </div>
      )}

      {/* Project Template Selector */}
      <div className="br-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
            <Layers className="h-3.5 w-3.5 text-[#2447A8]" />
            <span>Project Template Preset</span>
          </span>
          <span className="text-xs text-[#667085]">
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
                    ? 'border-[#2447A8] bg-[#EEF3FF]'
                    : 'border-[#E4E7EC] bg-[#F7F8FA] hover:border-[#D0D5DD] hover:bg-white'
                }`}
              >
                <p
                  className={`text-xs font-semibold ${
                    active ? 'text-[#2447A8]' : 'text-[#172033]'
                  }`}
                >
                  {preset.label}
                </p>
                <p className="mt-1 text-[11px] text-[#475467] leading-snug">
                  {preset.hint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sample Inputs Bar */}
      {!standaloneUploadMode && (
        <div className="br-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#475467]">
              Sample requests (English, Hindi &amp; Hinglish):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_PROJECT_INPUTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => applySample(sample.input)}
                  className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-medium text-[#172033] hover:border-[#2447A8] hover:text-[#2447A8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {sample.label} ({sample.badge})
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Input Form */}
      <div className="br-card p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="project-title" className="br-label">
              Project Title
            </label>
            <input
              id="project-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., ClinicFlow Portal"
              className="br-input"
            />
          </div>

          <div>
            <label htmlFor="project-category" className="br-label">
              Project Category
            </label>
            <select
              id="project-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="br-input"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-white text-[#172033]">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="analysis-language" className="br-label">
              Analysis &amp; Report Language
            </label>
            <select
              id="analysis-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageOption)}
              className="br-input"
            >
              <option value="English" className="bg-white text-[#172033]">
                English
              </option>
              <option value="Hindi" className="bg-white text-[#172033]">
                Hindi (हिंदी)
              </option>
              <option value="Hinglish" className="bg-white text-[#172033]">
                Hinglish (Hindi + English)
              </option>
              <option value="Bilingual" className="bg-white text-[#172033]">
                Bilingual (English + हिंदी)
              </option>
            </select>
          </div>
        </div>

        {/* Core Project Description */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="project-description" className="br-label mb-0">
              Project Description / Extracted Document Text{' '}
              <span className="text-[#B42318]">*</span>
            </label>
            <div className="flex items-center gap-3 text-xs text-[#667085]">
              <span className="font-mono tabular-nums font-medium text-[#475467]">
                {description.length.toLocaleString()} chars
              </span>
              {(description.length > 0 || title.length > 0) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 text-[#475467] hover:text-[#172033] cursor-pointer font-medium"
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
            className="br-input leading-relaxed"
          />
          <p className="mt-1.5 text-xs text-[#667085]">
            Supports English, Hindi (देवनागरी), and Hinglish input. Unknown details remain flagged
            rather than assumed.
          </p>
        </div>

        {/* Optional Metadata */}
        <div className="pt-4 border-t border-[#E4E7EC]">
          <p className="text-xs font-semibold text-[#172033] mb-3">
            Optional Context (Leave blank if unknown—AI will flag gaps automatically)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="opt-industry" className="br-label">
                Industry
              </label>
              <input
                id="opt-industry"
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., FinTech, Retail"
                className="br-input py-2"
              />
            </div>
            <div>
              <label htmlFor="opt-audience" className="br-label">
                Target Audience
              </label>
              <input
                id="opt-audience"
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., B2B buyers, clinics"
                className="br-input py-2"
              />
            </div>
            <div>
              <label htmlFor="opt-budget" className="br-label">
                Budget (Optional)
              </label>
              <input
                id="opt-budget"
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g., $15,000"
                className="br-input py-2"
              />
            </div>
            <div>
              <label htmlFor="opt-timeline" className="br-label">
                Timeline (Optional)
              </label>
              <input
                id="opt-timeline"
                type="text"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                placeholder="e.g., 8 weeks"
                className="br-input py-2"
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="opt-context" className="br-label">
              Additional Context or Constraints (Optional)
            </label>
            <input
              id="opt-context"
              type="text"
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              placeholder="e.g., Must integrate with existing Shopify store or comply with HIPAA"
              className="br-input py-2"
            />
          </div>
        </div>

        {/* Validation / API Error Banner */}
        {(validationError || analysisError) && (
          <div
            role="alert"
            className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-[#B42318]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#B42318]" />
              <div>
                <p className="font-semibold text-[#B42318]">
                  {validationError ? 'Input validation error' : 'AI Analysis Failed'}
                </p>
                <p className="text-xs mt-0.5 text-[#B42318]">{validationError || analysisError}</p>
              </div>
            </div>
            {analysisError && (
              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B42318] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#912018] shrink-0 cursor-pointer"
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
            className="br-btn-secondary"
          >
            Save as Draft
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleAnalyzeClick}
            className="br-btn-primary px-6"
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
        <div className="br-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-[#172033]">
              Running structured requirement extraction...
            </span>
            <span className="text-xs text-[#475467]">
              Auditing 20 sections, contradictions, API endpoints &amp; readiness score
            </span>
          </div>
          <div className="space-y-2.5 animate-pulse">
            <div className="h-4 bg-[#E4E7EC] rounded w-3/4" />
            <div className="h-4 bg-[#F7F8FA] rounded w-full border border-[#E4E7EC]" />
            <div className="h-4 bg-[#E4E7EC] rounded w-5/6" />
          </div>
        </div>
      )}
    </div>
  );
}
