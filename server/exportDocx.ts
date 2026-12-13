import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type {
  AnalysisData,
  DocumentCustomizations,
  ProjectInput,
  ReportType,
} from '../src/types/briefready.ts';
import { SECTION_LABELS } from '../src/types/briefready.ts';
import { getOrderedSectionsForReport } from './reportHtml.ts';

function makeCell(
  text: string,
  isHeader = false,
  widthPct?: number,
  headerFill = 'F1F5F9',
  headerTextColor = '0F172A'
): TableCell {
  return new TableCell({
    width: widthPct ? { size: widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: isHeader ? { type: ShadingType.SOLID, color: headerFill, fill: headerFill } : undefined,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    },
    children: [
      new Paragraph({
        spacing: { before: 80, after: 80 },
        children: [
          new TextRun({
            text: text || '—',
            bold: isHeader,
            size: 20,
            color: isHeader ? headerTextColor : '1E293B',
          }),
        ],
      }),
    ],
  });
}

function makeTableWithTheme(
  headers: string[],
  rows: string[][],
  headerFill = 'F1F5F9',
  headerTextColor = '0F172A'
): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((h) => makeCell(h, true, undefined, headerFill, headerTextColor)),
      }),
      ...rows.map(
        (r) =>
          new TableRow({
            cantSplit: true,
            children: r.map((cell) => makeCell(cell, false)),
          })
      ),
    ],
  });
}

function makeBullets(items: string[]): Paragraph[] {
  if (!items.length) {
    return [new Paragraph({ children: [new TextRun({ text: 'None specified.', italics: true, color: '64748B' })] })];
  }
  return items.map(
    (item) =>
      new Paragraph({
        bullet: { level: 0 },
        spacing: { after: 80 },
        children: [new TextRun({ text: item, size: 21 })],
      })
  );
}

export async function generateReportDocxBuffer(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  reportType: ReportType;
  customizations?: DocumentCustomizations;
  includeCoverPage?: boolean;
  includeToc?: boolean;
}): Promise<Buffer> {
  const {
    input,
    analysis,
    reportType,
    customizations,
    includeCoverPage = true,
    includeToc = true,
  } = params;

  const template =
    customizations?.template || (reportType === 'developer' ? 'developer' : 'minimal');
  const headerFill =
    template === 'corporate' ? '1E3A8A' : template === 'developer' ? '0F172A' : 'F1F5F9';
  const headerTextColor = template === 'minimal' ? '0F172A' : 'FFFFFF';
  const accentColor =
    template === 'corporate' ? '1E3A8A' : template === 'developer' ? '2563EB' : '4338CA';
  const makeTable = (headers: string[], rows: string[][]) =>
    makeTableWithTheme(headers, rows, headerFill, headerTextColor);

  const docTitle =
    customizations?.reportTitleOverride?.trim() || analysis.projectTitle || input.title || 'BriefCraft AI Report';
  const reportLabel =
    reportType === 'client' ? 'Client-Ready Project Brief' : 'Developer Technical Specification';
  const versionLabel = customizations?.versionLabel?.trim() || 'v1.0';
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const orderedSections = getOrderedSectionsForReport(reportType, customizations);
  const children: Array<Paragraph | Table> = [];

  if (includeCoverPage) {
    children.push(
      new Paragraph({
        spacing: { before: 600, after: 120 },
        children: [new TextRun({ text: 'BriefCraft AI', bold: true, size: 28, color: accentColor })],
      }),
      new Paragraph({
        spacing: { after: 160 },
        children: [new TextRun({ text: reportLabel.toUpperCase(), bold: true, size: 20, color: accentColor })],
      }),
      new Paragraph({
        heading: HeadingLevel.TITLE,
        spacing: { after: 240 },
        children: [new TextRun({ text: docTitle, bold: true, size: 52, color: '0F172A' })],
      }),
      new Paragraph({
        spacing: { after: 360 },
        children: [
          new TextRun({
            text: analysis.executiveSummary.slice(0, 320),
            size: 22,
            color: '475569',
          }),
        ],
      }),
      makeTable(
        ['Document Field', 'Details'],
        [
          ['Document Type', reportLabel],
          ['Project Category', input.category || 'Software Project'],
          ['Analysis Language', input.language],
          ...(customizations?.clientName ? [['Prepared For', customizations.clientName]] : []),
          ...(customizations?.authorName ? [['Prepared By', customizations.authorName]] : []),
          ['Version', versionLabel],
          ['Date', dateStr],
          ['Readiness Score', `${analysis.readinessAssessment.score}/100 (${analysis.readinessAssessment.level})`],
        ]
      ),
      new Paragraph({ children: [new PageBreak()] })
    );
  }

  if (includeToc) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
        children: [new TextRun({ text: 'Table of Contents', bold: true, size: 32 })],
      })
    );
    orderedSections.forEach((key, idx) => {
      const label = (
        customizations?.sectionHeadingOverrides?.[key]?.trim() ||
        SECTION_LABELS[key] ||
        key
      ).replace(/^[A-Z]\.\s+/, '');
      children.push(
        new Paragraph({
          spacing: { after: 90 },
          children: [new TextRun({ text: `${String(idx + 1).padStart(2, '0')}. ${label}`, size: 22 })],
        })
      );
    });
    children.push(new Paragraph({ children: [new PageBreak()] }));
  }

  orderedSections.forEach((key, idx) => {
    const label = (
      customizations?.sectionHeadingOverrides?.[key]?.trim() ||
      SECTION_LABELS[key] ||
      key
    ).replace(/^[A-Z]\.\s+/, '');
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 280, after: 140 },
        keepNext: true,
        children: [
          new TextRun({
            text: `${String(idx + 1).padStart(2, '0')}. ${label}`,
            bold: true,
            size: 28,
            color: '0F172A',
          }),
        ],
      })
    );

    switch (key) {
      case 'executiveSummary':
        children.push(
          new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: analysis.executiveSummary, size: 21 })] }),
          new Paragraph({
            spacing: { after: 140 },
            children: [
              new TextRun({
                text: `Specification Readiness: ${analysis.readinessAssessment.score}/100 (${analysis.readinessAssessment.level}) — ${analysis.readinessAssessment.explanation}`,
                italics: true,
                color: '475569',
                size: 20,
              }),
            ],
          })
        );
        break;
      case 'projectOverview':
        children.push(
          new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: analysis.projectOverview, size: 21 })] })
        );
        if (analysis.problemStatement) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 140, after: 80 },
              children: [new TextRun({ text: 'Problem Statement', bold: true, size: 23 })],
            }),
            new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: analysis.problemStatement, size: 21 })] })
          );
        }
        break;
      case 'confirmedRequirements':
        children.push(
          analysis.confirmedRequirements.length
            ? makeTable(
                ['Requirement', 'Description', 'Priority', 'Source Evidence'],
                analysis.confirmedRequirements.map((r) => [r.title, r.description, r.priority, r.evidence])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No explicit confirmed requirements yet.', italics: true })] })
        );
        break;
      case 'missingRequirements':
        children.push(
          analysis.missingRequirements.length
            ? makeTable(
                ['Missing Detail', 'Why It Matters', 'Importance'],
                analysis.missingRequirements.map((m) => [m.detail, m.reason, m.importance])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No missing requirements identified.', italics: true })] })
        );
        break;
      case 'ambiguousRequirements':
        children.push(
          analysis.ambiguousRequirements.length
            ? makeTable(
                ['Statement', 'Ambiguity', 'Clarification Needed', 'Priority'],
                analysis.ambiguousRequirements.map((a) => [a.statement, a.ambiguity, a.clarificationNeeded, a.priority])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No ambiguous requirements identified.', italics: true })] })
        );
        break;
      case 'contradictions':
        children.push(
          analysis.contradictions.length
            ? makeTable(
                ['Statement A', 'Statement B', 'Conflict Explanation', 'Resolution Needed'],
                analysis.contradictions.map((c) => [c.statementA, c.statementB, c.conflictExplanation, c.resolutionNeeded])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No contradictions detected.', italics: true })] })
        );
        break;
      case 'assumptions':
        children.push(
          analysis.assumptions.length
            ? makeTable(
                ['Assumption', 'Rationale', 'Risk If Incorrect'],
                analysis.assumptions.map((a) => [a.assumption, a.rationale, a.riskIfWrong])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No assumptions recorded.', italics: true })] })
        );
        break;
      case 'functionalRequirements':
        children.push(
          analysis.functionalRequirements.length
            ? makeTable(
                ['Code', 'Title', 'Description', 'Priority', 'Dependencies'],
                analysis.functionalRequirements.map((f) => [
                  f.code,
                  f.title,
                  f.description,
                  f.priority,
                  f.dependencies.join(', ') || 'None',
                ])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No functional requirements defined.', italics: true })] })
        );
        break;
      case 'nonFunctionalRequirements':
        children.push(
          analysis.nonFunctionalRequirements.length
            ? makeTable(
                ['Category', 'Requirement', 'Target Metric', 'Priority'],
                analysis.nonFunctionalRequirements.map((n) => [n.category, n.requirement, n.targetMetric, n.priority])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No non-functional requirements defined.', italics: true })] })
        );
        break;
      case 'userRoles':
        children.push(
          analysis.userRoles.length
            ? makeTable(
                ['Role', 'Responsibilities', 'Permissions'],
                analysis.userRoles.map((u) => [u.role, u.responsibilities, u.permissions])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No user roles defined.', italics: true })] })
        );
        break;
      case 'technicalRecommendations':
        children.push(
          analysis.technicalRecommendations.length
            ? makeTable(
                ['Layer', 'Recommendation (Advisory)', 'Rationale'],
                analysis.technicalRecommendations.map((t) => [t.layer, t.recommendation, t.rationale])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No technical recommendations defined.', italics: true })] })
        );
        break;
      case 'coreModules':
        children.push(
          analysis.coreModules.length
            ? makeTable(
                ['Module', 'Purpose', 'Key Features', 'Dependencies'],
                analysis.coreModules.map((m) => [
                  m.name,
                  m.purpose,
                  m.keyFeatures.join('; '),
                  m.dependencies.join(', ') || 'None',
                ])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No core modules defined.', italics: true })] })
        );
        break;
      case 'userWorkflow':
        children.push(
          analysis.userWorkflow.length
            ? makeTable(
                ['Step', 'Actor', 'Action', 'Outcome'],
                analysis.userWorkflow.map((w) => [String(w.stepNumber), w.actor, w.action, w.outcome])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No workflow steps defined.', italics: true })] })
        );
        break;
      case 'databaseRequirements':
        children.push(
          analysis.databaseRequirements.length
            ? makeTable(
                ['Entity', 'Attributes', 'Relationships'],
                analysis.databaseRequirements.map((d) => [d.entity, d.attributes.join(', '), d.relationships])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No database entities defined.', italics: true })] })
        );
        break;
      case 'apiRequirements':
        children.push(
          analysis.apiRequirements?.length
            ? makeTable(
                ['Method', 'Endpoint', 'Purpose', 'Auth', 'Payload'],
                analysis.apiRequirements.map((a) => [
                  a.method,
                  a.endpoint,
                  a.purpose,
                  a.authRequired,
                  a.payloadSummary,
                ])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No API endpoints defined.', italics: true })] })
        );
        break;
      case 'securityRequirements':
        children.push(
          analysis.securityRequirements.length
            ? makeTable(
                ['Area', 'Requirement', 'Priority'],
                analysis.securityRequirements.map((s) => [s.area, s.requirement, s.priority])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No security requirements defined.', italics: true })] })
        );
        break;
      case 'risks':
        children.push(
          analysis.risks.length
            ? makeTable(
                ['Category', 'Risk', 'Impact', 'Mitigation'],
                analysis.risks.map((r) => [r.category, r.risk, r.impact, r.mitigation])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No risks defined.', italics: true })] })
        );
        break;
      case 'clientQuestions':
        children.push(
          analysis.clientQuestions.length
            ? makeTable(
                ['Category', 'Question', 'Priority', 'Client Answer / Status'],
                analysis.clientQuestions.map((q) => [
                  q.category,
                  q.question,
                  q.priority,
                  q.answered && q.answer ? q.answer : 'Pending client response',
                ])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No client questions generated.', italics: true })] })
        );
        break;
      case 'projectScope':
        children.push(
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: 'In Scope', bold: true, size: 22 })] }),
          ...makeBullets(analysis.projectScope.inScope),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: 'Out of Scope', bold: true, size: 22 })] }),
          ...makeBullets(analysis.projectScope.outOfScope),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: 'To Be Confirmed', bold: true, size: 22 })] }),
          ...makeBullets(analysis.projectScope.toBeConfirmed)
        );
        break;
      case 'acceptanceCriteria':
        children.push(
          analysis.acceptanceCriteria.length
            ? makeTable(
                ['Ref', 'Criterion', 'Verification Method'],
                analysis.acceptanceCriteria.map((a) => [a.reqRef, a.criterion, a.verificationMethod])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No acceptance criteria defined.', italics: true })] })
        );
        break;
      case 'developmentMilestones':
        children.push(
          analysis.developmentMilestones.length
            ? makeTable(
                ['Phase', 'Deliverables', 'Dependencies', 'Estimate'],
                analysis.developmentMilestones.map((m) => [
                  m.phase,
                  m.deliverables.join('; '),
                  m.dependencies,
                  m.durationEstimate,
                ])
              )
            : new Paragraph({ children: [new TextRun({ text: 'No milestones defined.', italics: true })] })
        );
        break;
      case 'finalProjectBrief':
        analysis.finalProjectBrief.split(/\n{2,}/).forEach((para) => {
          children.push(
            new Paragraph({
              spacing: { after: 140 },
              children: [new TextRun({ text: para, size: 21 })],
            })
          );
        });
        if (analysis.recommendedNextSteps.length) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 140, after: 80 },
              children: [new TextRun({ text: 'Recommended Next Steps', bold: true, size: 22 })],
            }),
            ...makeBullets(analysis.recommendedNextSteps)
          );
        }
        break;
    }

    const customNote = customizations?.customNotes?.[key]?.trim();
    if (customNote) {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 120 },
          children: [
            new TextRun({ text: 'Author Note: ', bold: true, size: 20, color: '1E3A8A' }),
            new TextRun({ text: customNote, size: 20, color: '334155' }),
          ],
        })
      );
    }
  });

  const doc = new Document({
    title: docTitle,
    description: `${reportLabel} generated by BriefReady`,
    creator: customizations?.authorName || 'BriefReady',
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips (210mm)
              height: 16838, // A4 height in twips (297mm)
            },
            margin: {
              top: 1134, // 20mm
              right: 907, // 16mm
              bottom: 1134,
              left: 907,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${docTitle} · ${reportLabel}`,
                    size: 16,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'BriefReady  |  Page ', size: 16, color: '64748B' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '64748B' }),
                  new TextRun({ text: ' of ', size: 16, color: '64748B' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '64748B' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
