import { auth } from '../lib/firebase';
import type {
  AnalysisData,
  BriefReviewResult,
  ChatMessage,
  ClientQuestion,
  DocumentCustomizations,
  ProjectInput,
  ProjectRecord,
  ReportType,
} from '../types/briefready';
import { getOrderedSectionsForReport, REPORT_TYPE_META, SECTION_LABELS } from '../types/briefready';

export interface HealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  storageMode: string;
  pdfEngine: string;
}

async function getAuthHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extra || {}) };
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch {
    // proceed without bearer header when unauthenticated
  }
  return headers;
}

async function parseErrorResponse(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error) return String(data.error);
  } catch {
    // ignore JSON parse failure
  }
  return `Request failed with status ${res.status}`;
}

export async function checkHealth(): Promise<HealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return res.json();
}

export async function fetchServerProjects(): Promise<ProjectRecord[]> {
  const res = await fetch('/api/projects', {
    headers: await getAuthHeaders(),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return Array.isArray(data.projects) ? data.projects : [];
}

export async function saveServerProject(project: ProjectRecord): Promise<ProjectRecord> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(project),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return data.project;
}

export async function deleteServerProject(id: string): Promise<void> {
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(await parseErrorResponse(res));
  }
}

export async function fetchSharedProject(token: string): Promise<ProjectRecord> {
  const res = await fetch(`/api/share/${encodeURIComponent(token)}`);
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return data.project;
}

export async function analyzeProjectRequest(input: ProjectInput): Promise<AnalysisData> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return data.analysis;
}

export async function runBriefReview(clientRequestText: string): Promise<BriefReviewResult> {
  const res = await fetch('/api/brief-review', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ clientRequestText }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return data.review as BriefReviewResult;
}

export async function reanalyzeProjectRequest(
  input: ProjectInput,
  previousAnalysis: AnalysisData,
  clientQuestions: ClientQuestion[]
): Promise<AnalysisData> {
  const res = await fetch('/api/reanalyze', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ input, previousAnalysis, clientQuestions }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return data.analysis;
}

export async function regenerateSectionRequest(
  input: ProjectInput,
  currentAnalysis: AnalysisData,
  sectionKey: string,
  feedback?: string
): Promise<Partial<AnalysisData>> {
  const res = await fetch('/api/regenerate-section', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ input, currentAnalysis, sectionKey, feedback }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return data.patch;
}

export async function extractUploadedDocument(
  file: File
): Promise<{ fileName: string; charCount: number; text: string }> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/extract-document', {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: form,
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return res.json();
}

export async function sendAnalystChat(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  history: ChatMessage[];
  question: string;
}): Promise<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await res.json();
  return String(data.reply ?? '');
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadPdfReport(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  reportType: ReportType;
  customizations: DocumentCustomizations;
  includeCoverPage?: boolean;
  includeToc?: boolean;
}): Promise<void> {
  const res = await fetch('/api/export/pdf', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const blob = await res.blob();
  const safeName = (params.analysis.projectTitle || params.input.title || 'briefready-report')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
  triggerBlobDownload(blob, `${safeName}-${params.reportType}.pdf`);
}

export async function downloadDocxReport(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  reportType: ReportType;
  customizations: DocumentCustomizations;
  includeCoverPage?: boolean;
  includeToc?: boolean;
}): Promise<void> {
  const res = await fetch('/api/export/docx', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const blob = await res.blob();
  const safeName = (params.analysis.projectTitle || params.input.title || 'briefready-report')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');
  triggerBlobDownload(blob, `${safeName}-${params.reportType}.docx`);
}

export function downloadMarkdownReport(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  reportType: ReportType;
  customizations: DocumentCustomizations;
}): void {
  const { input, analysis, reportType, customizations } = params;
  const title = customizations.reportTitleOverride?.trim() || analysis.projectTitle || input.title;
  const ordered = getOrderedSectionsForReport(reportType, customizations);
  const typeLabel = REPORT_TYPE_META[reportType]?.label || 'Project Brief';
  const lines: string[] = [
    `# ${title}`,
    `**Document Type:** ${typeLabel}`,
    `**Language:** ${input.language} · **Readiness:** ${analysis.readinessAssessment.score}/100 (${analysis.readinessAssessment.level})`,
    '',
  ];

  ordered.forEach((key, idx) => {
    const label = (
      customizations.sectionHeadingOverrides?.[key]?.trim() ||
      SECTION_LABELS[key] ||
      key
    ).replace(/^[A-Z0-9]+\.\s+/, '');
    lines.push(`## ${String(idx + 1).padStart(2, '0')}. ${label}`);
    const val = (analysis as unknown as Record<string, unknown>)[key];
    if (typeof val === 'string') {
      lines.push(val);
    } else if (key === 'projectScope') {
      lines.push(`### In Scope\n${analysis.projectScope.inScope.map((s) => `- ${s}`).join('\n') || '- None'}`);
      lines.push(`### Out of Scope\n${analysis.projectScope.outOfScope.map((s) => `- ${s}`).join('\n') || '- None'}`);
      lines.push(`### To Be Confirmed\n${analysis.projectScope.toBeConfirmed.map((s) => `- ${s}`).join('\n') || '- None'}`);
    } else if (Array.isArray(val)) {
      val.forEach((item) => {
        if (typeof item === 'object' && item !== null) {
          lines.push(`- ${Object.values(item).filter(Boolean).join(' — ')}`);
        } else {
          lines.push(`- ${String(item)}`);
        }
      });
    }
    const note = customizations.customNotes?.[key]?.trim();
    if (note) {
      lines.push('', `> **Author Note:** ${note}`);
    }
    lines.push('');
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const safeName = title.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  triggerBlobDownload(blob, `${safeName}-${reportType}.md`);
}
