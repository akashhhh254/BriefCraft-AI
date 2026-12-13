import fs from 'fs';
import type {
  AnalysisData,
  DocumentCustomizations,
  ProjectInput,
  ReportTemplate,
  ReportType,
} from '../src/types/briefready.ts';
import {
  SECTION_LABELS,
  getOrderedSectionsForReport,
} from '../src/types/briefready.ts';

function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getFontFacesCss(): string {
  const regularPath = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf';
  const boldPath = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf';
  const parts: string[] = [];

  if (fs.existsSync(regularPath)) {
    const b64 = fs.readFileSync(regularPath).toString('base64');
    parts.push(`
      @font-face {
        font-family: 'NotoDevanagariLocal';
        src: url('data:font/ttf;base64,${b64}') format('truetype');
        font-weight: 400;
        font-style: normal;
      }
    `);
  }
  if (fs.existsSync(boldPath)) {
    const b64 = fs.readFileSync(boldPath).toString('base64');
    parts.push(`
      @font-face {
        font-family: 'NotoDevanagariLocal';
        src: url('data:font/ttf;base64,${b64}') format('truetype');
        font-weight: 700;
        font-style: normal;
      }
    `);
  }
  return parts.join('\n');
}

export { getOrderedSectionsForReport };

function getTemplateTheme(template: ReportTemplate) {
  if (template === 'corporate') {
    return {
      accent: '#1e3a8a',
      accentSoft: '#eff6ff',
      tableHeaderBg: '#1e3a8a',
      tableHeaderText: '#ffffff',
      headingBorder: '#1e3a8a',
      kickerColor: '#4338ca',
    };
  }
  if (template === 'developer') {
    return {
      accent: '#0f172a',
      accentSoft: '#f1f5f9',
      tableHeaderBg: '#0f172a',
      tableHeaderText: '#ffffff',
      headingBorder: '#334155',
      kickerColor: '#2563eb',
    };
  }
  // Minimal Professional
  return {
    accent: '#0f172a',
    accentSoft: '#f8fafc',
    tableHeaderBg: '#f1f5f9',
    tableHeaderText: '#0f172a',
    headingBorder: '#cbd5e1',
    kickerColor: '#2563eb',
  };
}

export function buildReportHtml(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  reportType: ReportType;
  customizations?: Partial<DocumentCustomizations>;
  includeCoverPage?: boolean;
  includeToc?: boolean;
}): string {
  const {
    input,
    analysis,
    reportType,
    customizations,
    includeCoverPage = true,
    includeToc = true,
  } = params;

  const template: ReportTemplate =
    customizations?.template || (reportType === 'developer' ? 'developer' : 'minimal');
  const theme = getTemplateTheme(template);

  const orderedSections = getOrderedSectionsForReport(reportType, customizations);
  const docTitle = customizations?.reportTitleOverride?.trim() || analysis.projectTitle || input.title;
  const reportLabel =
    reportType === 'client' ? 'Client-Ready Project Brief' : 'Developer Technical Specification';
  const versionLabel = customizations?.versionLabel?.trim() || 'v1.0';
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const headingFor = (key: string, idx: number): string => {
    const custom = customizations?.sectionHeadingOverrides?.[key]?.trim();
    const base = custom || SECTION_LABELS[key] || key;
    return `${String(idx + 1).padStart(2, '0')}. ${base.replace(/^\d+\.\s+/, '')}`;
  };

  const noteFor = (key: string): string => {
    const note = customizations?.customNotes?.[key]?.trim();
    if (!note) return '';
    return `<div class="note-box"><strong>Author Note:</strong> ${esc(note)}</div>`;
  };

  const renderPriorityBadge = (p: string): string => {
    const cls =
      p === 'Critical'
        ? 'badge-critical'
        : p === 'High'
        ? 'badge-high'
        : p === 'Low'
        ? 'badge-low'
        : 'badge-medium';
    return `<span class="badge ${cls}">${esc(p)}</span>`;
  };

  const renderSectionBody = (key: string): string => {
    switch (key) {
      case 'executiveSummary':
        return `
          <p class="prose">${esc(analysis.executiveSummary || 'No executive summary provided.')}</p>
          <div class="readiness-box avoid-break">
            <div class="readiness-header">
              <span>Specification Readiness: <strong>${analysis.readinessAssessment.score}/100</strong> (${esc(analysis.readinessAssessment.level)})</span>
            </div>
            <p class="muted">${esc(analysis.readinessAssessment.explanation)}</p>
          </div>
        `;

      case 'projectOverview':
        return `
          <p class="prose">${esc(analysis.projectOverview)}</p>
          ${
            analysis.problemStatement
              ? `<h3 class="subheading">Problem Statement</h3><p class="prose">${esc(analysis.problemStatement)}</p>`
              : ''
          }
          ${
            input.targetAudience || input.budget || input.timeline || input.industry
              ? `<table>
                  <thead><tr><th>Project Parameter</th><th>Client-Provided Value</th></tr></thead>
                  <tbody>
                    ${input.industry ? `<tr><td>Industry</td><td>${esc(input.industry)}</td></tr>` : ''}
                    ${input.targetAudience ? `<tr><td>Target Audience</td><td>${esc(input.targetAudience)}</td></tr>` : ''}
                    ${input.budget ? `<tr><td>Budget</td><td>${esc(input.budget)}</td></tr>` : ''}
                    ${input.timeline ? `<tr><td>Timeline</td><td>${esc(input.timeline)}</td></tr>` : ''}
                  </tbody>
                </table>`
              : ''
          }
        `;

      case 'confirmedRequirements':
        if (!analysis.confirmedRequirements.length) {
          return `<p class="muted">No explicit requirements were confirmed directly from the client request yet.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:24%">Requirement</th>
                <th style="width:42%">Description</th>
                <th style="width:12%">Priority</th>
                <th style="width:22%">Source Evidence</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.confirmedRequirements
                .map(
                  (r) => `<tr>
                    <td><strong>${esc(r.title)}</strong></td>
                    <td>${esc(r.description)}</td>
                    <td>${renderPriorityBadge(r.priority)}</td>
                    <td class="muted">${esc(r.evidence)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'missingRequirements':
        if (!analysis.missingRequirements.length) {
          return `<p class="muted">No critical missing details identified.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:32%">Missing Detail</th>
                <th style="width:54%">Why It Matters</th>
                <th style="width:14%">Importance</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.missingRequirements
                .map(
                  (m) => `<tr>
                    <td><strong>${esc(m.detail)}</strong></td>
                    <td>${esc(m.reason)}</td>
                    <td>${renderPriorityBadge(m.importance)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'ambiguousRequirements':
        if (!analysis.ambiguousRequirements.length) {
          return `<p class="muted">No ambiguous statements detected.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:28%">Statement</th>
                <th style="width:32%">Ambiguity</th>
                <th style="width:28%">Clarification Needed</th>
                <th style="width:12%">Priority</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.ambiguousRequirements
                .map(
                  (a) => `<tr>
                    <td>${esc(a.statement)}</td>
                    <td>${esc(a.ambiguity)}</td>
                    <td>${esc(a.clarificationNeeded)}</td>
                    <td>${renderPriorityBadge(a.priority)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'assumptions':
        if (!analysis.assumptions.length) {
          return `<p class="muted">No working assumptions recorded.</p>`;
        }
        return `
          <p class="muted" style="margin-bottom:8px;">Note: Assumptions require explicit client confirmation and are not treated as confirmed decisions.</p>
          <table>
            <thead>
              <tr>
                <th style="width:34%">Assumption</th>
                <th style="width:34%">Rationale</th>
                <th style="width:32%">Risk If Incorrect</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.assumptions
                .map(
                  (a) => `<tr>
                    <td><strong>${esc(a.assumption)}</strong></td>
                    <td>${esc(a.rationale)}</td>
                    <td>${esc(a.riskIfWrong)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'functionalRequirements':
        if (!analysis.functionalRequirements.length) {
          return `<p class="muted">No functional requirements generated yet.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:11%">Code</th>
                <th style="width:22%">Requirement</th>
                <th style="width:39%">Specification</th>
                <th style="width:12%">Priority</th>
                <th style="width:16%">Dependencies</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.functionalRequirements
                .map(
                  (f) => `<tr>
                    <td class="mono">${esc(f.code)}</td>
                    <td><strong>${esc(f.title)}</strong></td>
                    <td>${esc(f.description)}</td>
                    <td>${renderPriorityBadge(f.priority)}</td>
                    <td class="muted">${esc(f.dependencies.join(', ') || 'None')}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'nonFunctionalRequirements':
        if (!analysis.nonFunctionalRequirements.length) {
          return `<p class="muted">No non-functional requirements specified.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:18%">Category</th>
                <th style="width:44%">Requirement</th>
                <th style="width:24%">Target Metric</th>
                <th style="width:14%">Priority</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.nonFunctionalRequirements
                .map(
                  (n) => `<tr>
                    <td><strong>${esc(n.category)}</strong></td>
                    <td>${esc(n.requirement)}</td>
                    <td class="muted">${esc(n.targetMetric)}</td>
                    <td>${renderPriorityBadge(n.priority)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'technicalRecommendations':
        if (!analysis.technicalRecommendations.length) {
          return `<p class="muted">No technical recommendations generated.</p>`;
        }
        return `
          <p class="muted" style="margin-bottom:8px;">Advisory Note: Items below are engineering recommendations, not client-confirmed constraints.</p>
          <table>
            <thead>
              <tr>
                <th style="width:20%">Layer</th>
                <th style="width:34%">Recommended Approach</th>
                <th style="width:46%">Engineering Rationale</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.technicalRecommendations
                .map(
                  (t) => `<tr>
                    <td><strong>${esc(t.layer)}</strong></td>
                    <td>${esc(t.recommendation)}</td>
                    <td>${esc(t.rationale)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'userRoles':
        if (!analysis.userRoles.length) {
          return `<p class="muted">No user roles defined.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:20%">Role</th>
                <th style="width:42%">Responsibilities</th>
                <th style="width:38%">Permissions</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.userRoles
                .map(
                  (u) => `<tr>
                    <td><strong>${esc(u.role)}</strong></td>
                    <td>${esc(u.responsibilities)}</td>
                    <td>${esc(u.permissions)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'coreModules':
        if (!analysis.coreModules.length) {
          return `<p class="muted">No core modules defined.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:22%">Module</th>
                <th style="width:32%">Purpose</th>
                <th style="width:28%">Key Features</th>
                <th style="width:18%">Dependencies</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.coreModules
                .map(
                  (m) => `<tr>
                    <td><strong>${esc(m.name)}</strong></td>
                    <td>${esc(m.purpose)}</td>
                    <td>${esc(m.keyFeatures.join('; '))}</td>
                    <td class="muted">${esc(m.dependencies.join(', ') || 'None')}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'databaseRequirements':
        if (!analysis.databaseRequirements.length) {
          return `<p class="muted">No database entities defined.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:22%">Entity</th>
                <th style="width:44%">Key Attributes</th>
                <th style="width:34%">Relationships</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.databaseRequirements
                .map(
                  (d) => `<tr>
                    <td><strong>${esc(d.entity)}</strong></td>
                    <td class="mono">${esc(d.attributes.join(', '))}</td>
                    <td>${esc(d.relationships)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'apiRequirements':
        if (!analysis.apiRequirements?.length) {
          return `<p class="muted">No API endpoints specified.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:10%">Method</th>
                <th style="width:26%">Endpoint</th>
                <th style="width:30%">Purpose</th>
                <th style="width:16%">Auth</th>
                <th style="width:18%">Payload</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.apiRequirements
                .map(
                  (api) => `<tr>
                    <td class="mono"><strong>${esc(api.method)}</strong></td>
                    <td class="mono">${esc(api.endpoint)}</td>
                    <td>${esc(api.purpose)}</td>
                    <td class="muted">${esc(api.authRequired)}</td>
                    <td class="muted">${esc(api.payloadSummary)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'securityRequirements':
        if (!analysis.securityRequirements.length) {
          return `<p class="muted">No security requirements specified.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:24%">Security Area</th>
                <th style="width:62%">Requirement</th>
                <th style="width:14%">Priority</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.securityRequirements
                .map(
                  (s) => `<tr>
                    <td><strong>${esc(s.area)}</strong></td>
                    <td>${esc(s.requirement)}</td>
                    <td>${renderPriorityBadge(s.priority)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'risks':
        if (!analysis.risks.length) {
          return `<p class="muted">No major risks documented.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:16%">Category</th>
                <th style="width:34%">Risk Description</th>
                <th style="width:12%">Impact</th>
                <th style="width:38%">Mitigation Strategy</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.risks
                .map(
                  (r) => `<tr>
                    <td><strong>${esc(r.category)}</strong></td>
                    <td>${esc(r.risk)}</td>
                    <td>${renderPriorityBadge(r.impact)}</td>
                    <td>${esc(r.mitigation)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'clientQuestions':
        if (!analysis.clientQuestions.length) {
          return `<p class="muted">No outstanding client questions.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:18%">Category</th>
                <th style="width:38%">Question</th>
                <th style="width:12%">Priority</th>
                <th style="width:32%">Client Response / Status</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.clientQuestions
                .map(
                  (q) => `<tr>
                    <td>${esc(q.category)}</td>
                    <td><strong>${esc(q.question)}</strong><div class="muted" style="margin-top:4px;font-size:10px;">Why ask: ${esc(q.reason)}</div></td>
                    <td>${renderPriorityBadge(q.priority)}</td>
                    <td>${q.answered && q.answer ? esc(q.answer) : '<span class="muted">Pending client response</span>'}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'projectScope':
        return `
          <div class="scope-grid">
            <div class="scope-col avoid-break">
              <h3 class="subheading">In Scope</h3>
              <ul>${analysis.projectScope.inScope.map((i) => `<li>${esc(i)}</li>`).join('') || '<li class="muted">None defined</li>'}</ul>
            </div>
            <div class="scope-col avoid-break">
              <h3 class="subheading">Out of Scope</h3>
              <ul>${analysis.projectScope.outOfScope.map((i) => `<li>${esc(i)}</li>`).join('') || '<li class="muted">None defined</li>'}</ul>
            </div>
            <div class="scope-col avoid-break">
              <h3 class="subheading">To Be Confirmed</h3>
              <ul>${analysis.projectScope.toBeConfirmed.map((i) => `<li>${esc(i)}</li>`).join('') || '<li class="muted">None pending</li>'}</ul>
            </div>
          </div>
        `;

      case 'acceptanceCriteria':
        if (!analysis.acceptanceCriteria.length) {
          return `<p class="muted">No acceptance criteria defined.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:14%">Ref</th>
                <th style="width:52%">Testable Acceptance Criterion</th>
                <th style="width:34%">Verification Method</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.acceptanceCriteria
                .map(
                  (a) => `<tr>
                    <td class="mono">${esc(a.reqRef)}</td>
                    <td>${esc(a.criterion)}</td>
                    <td>${esc(a.verificationMethod)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'developmentMilestones':
        if (!analysis.developmentMilestones.length) {
          return `<p class="muted">No milestones planned yet.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:20%">Phase</th>
                <th style="width:42%">Deliverables</th>
                <th style="width:22%">Dependencies</th>
                <th style="width:16%">Estimate</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.developmentMilestones
                .map(
                  (m) => `<tr>
                    <td><strong>${esc(m.phase)}</strong></td>
                    <td>${esc(m.deliverables.join('; '))}</td>
                    <td class="muted">${esc(m.dependencies)}</td>
                    <td class="muted">${esc(m.durationEstimate)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;

      case 'finalProjectBrief':
        return `
          <div class="brief-panel">
            ${esc(analysis.finalProjectBrief)
              .split(/\n{2,}/)
              .map((p) => `<p class="prose">${p.replace(/\n/g, '<br/>')}</p>`)
              .join('')}
          </div>
          ${
            analysis.recommendedNextSteps.length > 0
              ? `<h3 class="subheading" style="margin-top:14px;">Recommended Next Steps</h3>
                 <ul>${analysis.recommendedNextSteps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`
              : ''
          }
        `;

      default:
        return '';
    }
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(docTitle)} — BriefCraft AI</title>
  <style>
    ${getFontFacesCss()}
    @page {
      size: A4 portrait;
      margin: 22mm 16mm 22mm 16mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'NotoDevanagariLocal', 'DejaVu Sans', 'Liberation Sans', sans-serif;
      font-size: 10.2pt;
      line-height: 1.55;
      color: #0f172a;
      background: #ffffff;
    }
    .cover-page {
      min-height: 240mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 10mm 0;
      page-break-after: always;
      break-after: page;
    }
    .brand-mark {
      font-size: 13pt;
      font-weight: 700;
      color: ${theme.accent};
      letter-spacing: -0.01em;
    }
    .doc-kicker {
      font-size: 9.2pt;
      font-weight: 700;
      color: ${theme.kickerColor};
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    .cover-title {
      font-size: 25pt;
      font-weight: 700;
      line-height: 1.2;
      color: #0f172a;
      margin: 0 0 14px 0;
      word-wrap: break-word;
    }
    .cover-subtitle {
      font-size: 11pt;
      color: #475569;
      margin: 0 0 24px 0;
      max-width: 155mm;
    }
    .cover-meta {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    .cover-meta td {
      padding: 8px 10px;
      border-top: 1px solid #e2e8f0;
      border-bottom: 1px solid #e2e8f0;
      font-size: 9.5pt;
    }
    .cover-meta td.label {
      width: 32%;
      color: #64748b;
      font-weight: 600;
    }
    .cover-footer {
      border-top: 1px solid #cbd5e1;
      padding-top: 12px;
      font-size: 9pt;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
    .toc-page {
      page-break-after: always;
      break-after: page;
    }
    .toc-title {
      font-size: 15pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 14px 0;
      padding-bottom: 6px;
      border-bottom: 2px solid ${theme.headingBorder};
    }
    .toc-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .toc-list li {
      padding: 6px 0;
      border-bottom: 1px dotted #cbd5e1;
      font-size: 10pt;
      color: #1e293b;
    }
    section.report-section { margin-bottom: 20px; }
    h2.section-heading {
      font-size: 13pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 8px 0;
      padding-bottom: 4px;
      border-bottom: 1.5px solid ${theme.headingBorder};
      break-after: avoid;
      page-break-after: avoid;
    }
    h3.subheading {
      font-size: 10.2pt;
      font-weight: 700;
      color: #1e293b;
      margin: 10px 0 6px 0;
      break-after: avoid;
      page-break-after: avoid;
    }
    p.prose {
      margin: 0 0 8px 0;
      color: #1e293b;
      white-space: pre-wrap;
      word-break: break-word;
    }
    p.muted, .muted { color: #64748b; font-size: 9.2pt; }
    .mono { font-family: 'DejaVu Sans Mono', monospace; font-size: 8.8pt; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 12px 0;
      table-layout: fixed;
      font-size: 9pt;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th {
      background: ${theme.tableHeaderBg};
      color: ${theme.tableHeaderText};
      font-weight: 700;
      text-align: left;
      padding: 7px 8px;
      border: 1px solid #cbd5e1;
      word-wrap: break-word;
    }
    td {
      padding: 7px 8px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }
    .badge {
      display: inline-block;
      font-size: 8pt;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 3px;
      border: 1px solid #cbd5e1;
      white-space: nowrap;
    }
    .badge-critical { background: #fef2f2; color: #991b1b; border-color: #fecaca; }
    .badge-high { background: #fffbeb; color: #92400e; border-color: #fde68a; }
    .badge-medium { background: #eff6ff; color: #1e40af; border-color: #bfdbfe; }
    .badge-low { background: #f8fafc; color: #475569; border-color: #e2e8f0; }
    .readiness-box, .note-box, .brief-panel {
      background: ${theme.accentSoft};
      border: 1px solid #e2e8f0;
      padding: 10px 12px;
      border-radius: 4px;
      margin-top: 8px;
    }
    .readiness-header { font-size: 10pt; margin-bottom: 4px; color: #0f172a; }
    .avoid-break { break-inside: avoid; page-break-inside: avoid; }
    .scope-col {
      border: 1px solid #e2e8f0;
      padding: 8px 12px;
      margin-bottom: 8px;
      border-radius: 4px;
    }
    ul { margin: 4px 0 6px 18px; padding: 0; }
    li { margin-bottom: 3px; }
  </style>
</head>
<body>
  ${
    includeCoverPage
      ? `<div class="cover-page">
          <div class="brand-mark">BriefCraft AI</div>
          <div>
            <div class="doc-kicker">${esc(reportLabel)}</div>
            <h1 class="cover-title">${esc(docTitle)}</h1>
            <p class="cover-subtitle">${esc(analysis.executiveSummary.slice(0, 260))}${analysis.executiveSummary.length > 260 ? '...' : ''}</p>
            <table class="cover-meta">
              <tr><td class="label">Document Type</td><td>${esc(reportLabel)}</td></tr>
              <tr><td class="label">Template</td><td>${esc(template === 'corporate' ? 'Corporate Business' : template === 'developer' ? 'Developer Technical' : 'Minimal Professional')}</td></tr>
              <tr><td class="label">Category</td><td>${esc(input.category || 'Software Project')}</td></tr>
              <tr><td class="label">Language</td><td>${esc(input.language)}</td></tr>
              ${customizations?.clientName ? `<tr><td class="label">Prepared For</td><td>${esc(customizations.clientName)}</td></tr>` : ''}
              ${customizations?.authorName ? `<tr><td class="label">Prepared By</td><td>${esc(customizations.authorName)}</td></tr>` : ''}
              <tr><td class="label">Version</td><td>${esc(versionLabel)}</td></tr>
              <tr><td class="label">Date</td><td>${esc(dateStr)}</td></tr>
              <tr><td class="label">Readiness Score</td><td>${analysis.readinessAssessment.score}/100 (${esc(analysis.readinessAssessment.level)})</td></tr>
            </table>
          </div>
          <div class="cover-footer">
            <span>Generated with BriefCraft AI</span>
            <span>${esc(versionLabel)} · ${esc(dateStr)}</span>
          </div>
        </div>`
      : ''
  }

  ${
    includeToc
      ? `<div class="toc-page">
          <h2 class="toc-title">Table of Contents</h2>
          <ul class="toc-list">
            ${orderedSections.map((key, idx) => `<li>${esc(headingFor(key, idx))}</li>`).join('')}
          </ul>
        </div>`
      : ''
  }

  ${orderedSections
    .map(
      (key, idx) => `
      <section class="report-section">
        <h2 class="section-heading">${esc(headingFor(key, idx))}</h2>
        ${renderSectionBody(key)}
        ${noteFor(key)}
      </section>
    `
    )
    .join('')}
</body>
</html>`;
}
