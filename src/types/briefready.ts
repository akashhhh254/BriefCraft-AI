export type LanguageOption = 'English' | 'Hindi' | 'Hinglish' | 'Bilingual';
export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';
export type ProjectStatus = 'Draft' | 'Analyzed' | 'Needs Clarification' | 'Finalized';
export type ReportType = 'client' | 'developer' | 'full' | 'checklist' | 'clarification';
export type ReportTemplate = 'minimal' | 'corporate' | 'developer';
export type EvidenceClassification = 'Confirmed' | 'Unclear' | 'Missing';

export type QuestionCategory =
  | 'Business Requirements'
  | 'Design and UI/UX'
  | 'Technical Requirements'
  | 'Budget'
  | 'Timeline'
  | 'Security'
  | 'Integrations'
  | 'Deployment';

export interface ConfirmedRequirement {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  evidence: string;
  evidenceVerified?: boolean;
  confidence?: 'High';
  status?: 'Confirmed' | 'In Review' | 'Deferred';
  originalClassification?: EvidenceClassification;
  manualOverride?: EvidenceClassification;
  overrideReason?: string;
}

export interface MissingRequirement {
  id: string;
  detail: string;
  reason: string;
  importance: Priority;
  notMentionedLabel?: string;
  originalClassification?: EvidenceClassification;
  manualOverride?: EvidenceClassification;
  overrideReason?: string;
}

export interface AmbiguousRequirement {
  id: string;
  statement: string;
  ambiguity: string;
  clarificationNeeded: string;
  priority: Priority;
  evidence?: string;
  evidenceVerified?: boolean;
  confidence?: 'Medium' | 'Low';
  downgradedFromConfirmed?: boolean;
  verificationNote?: string;
  originalClassification?: EvidenceClassification;
  manualOverride?: EvidenceClassification;
  overrideReason?: string;
}

export interface ContradictionItem {
  id: string;
  statementA: string;
  statementB: string;
  conflictExplanation: string;
  resolutionNeeded: string;
  suggestedQuestion?: string;
}

export interface ScopeCreepItem {
  id: string;
  request: string;
  reasonOutsideScope: string;
  impact: Priority;
  decision: 'In Scope' | 'Out of Scope' | 'Needs Approval';
}

export interface AssumptionItem {
  id: string;
  assumption: string;
  rationale: string;
  riskIfWrong: string;
}

export interface FunctionalRequirement {
  id: string;
  code: string;
  title: string;
  description: string;
  priority: Priority;
  dependencies: string[];
  status?: 'Planned' | 'Ready' | 'Needs Clarification';
}

export interface NonFunctionalRequirement {
  id: string;
  category: string;
  requirement: string;
  targetMetric: string;
  priority: Priority;
}

export interface UserRoleItem {
  id: string;
  role: string;
  responsibilities: string;
  permissions: string;
}

export interface TechnicalRecommendation {
  id: string;
  layer: string;
  recommendation: string;
  rationale: string;
  isRecommendationOnly: boolean;
}

export interface CoreModule {
  id: string;
  name: string;
  purpose: string;
  keyFeatures: string[];
  dependencies: string[];
}

export interface WorkflowStep {
  id: string;
  stepNumber: number;
  actor: string;
  action: string;
  outcome: string;
}

export interface DatabaseEntity {
  id: string;
  entity: string;
  attributes: string[];
  relationships: string;
}

export interface ApiRequirement {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  endpoint: string;
  purpose: string;
  authRequired: string;
  payloadSummary: string;
}

export interface SecurityRequirement {
  id: string;
  area: string;
  requirement: string;
  priority: Priority;
}

export interface RiskItem {
  id: string;
  category: 'Technical' | 'Business' | 'Operational' | 'Delivery';
  risk: string;
  impact: Priority;
  mitigation: string;
}

export interface ClientQuestion {
  id: string;
  question: string;
  category: QuestionCategory;
  reason: string;
  priority: Priority;
  answered: boolean;
  answer: string;
  isCustom?: boolean;
}

export interface AcceptanceCriterion {
  id: string;
  reqRef: string;
  criterion: string;
  verificationMethod: string;
}

export interface DevelopmentMilestone {
  id: string;
  phase: string;
  deliverables: string[];
  dependencies: string;
  durationEstimate: string;
  status?: 'Planned' | 'In Progress' | 'Completed';
}

export interface ReadinessCriterion {
  label: string;
  score: number;
  maxScore: number;
  note: string;
}

export interface ReadinessAssessment {
  score: number;
  level: 'Early Concept' | 'Needs Clarification' | 'Ready for Scoping' | 'Development Ready';
  explanation: string;
  criteria: ReadinessCriterion[];
}

export interface ProjectScope {
  inScope: string[];
  outOfScope: string[];
  toBeConfirmed: string[];
}

export interface AnalysisData {
  projectTitle: string;
  executiveSummary: string;
  projectOverview: string;
  problemStatement: string;
  confirmedRequirements: ConfirmedRequirement[];
  missingRequirements: MissingRequirement[];
  ambiguousRequirements: AmbiguousRequirement[];
  contradictions: ContradictionItem[];
  scopeCreepItems: ScopeCreepItem[];
  assumptions: AssumptionItem[];
  functionalRequirements: FunctionalRequirement[];
  nonFunctionalRequirements: NonFunctionalRequirement[];
  technicalRecommendations: TechnicalRecommendation[];
  userRoles: UserRoleItem[];
  coreModules: CoreModule[];
  userWorkflow: WorkflowStep[];
  databaseRequirements: DatabaseEntity[];
  apiRequirements: ApiRequirement[];
  securityRequirements: SecurityRequirement[];
  risks: RiskItem[];
  clientQuestions: ClientQuestion[];
  projectScope: ProjectScope;
  acceptanceCriteria: AcceptanceCriterion[];
  developmentMilestones: DevelopmentMilestone[];
  finalProjectBrief: string;
  recommendedNextSteps: string[];
  readinessAssessment: ReadinessAssessment;
}

export interface ProjectInput {
  title: string;
  description: string;
  category: string;
  language: LanguageOption;
  templatePreset?: string;
  industry?: string;
  targetAudience?: string;
  budget?: string;
  timeline?: string;
  additionalContext?: string;
}

export interface DocumentCustomizations {
  sectionOrder: string[];
  hiddenSections: string[];
  sectionHeadingOverrides: Record<string, string>;
  customNotes: Record<string, string>;
  template: ReportTemplate;
  reportTitleOverride?: string;
  clientName?: string;
  authorName?: string;
  versionLabel?: string;
}

export interface ProjectVersion {
  versionId: string;
  versionNumber: number;
  createdAt: string;
  note: string;
  analysis: AnalysisData;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ProjectRecord {
  id: string;
  ownerUid?: string;
  input: ProjectInput;
  status: ProjectStatus;
  analysis: AnalysisData | null;
  originalGeneratedAnalysis: AnalysisData | null;
  documentCustomizations: DocumentCustomizations;
  versions: ProjectVersion[];
  chatHistory?: ChatMessage[];
  shareToken?: string;
  shareEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExportLogEntry {
  id: string;
  projectId: string;
  projectTitle: string;
  format: 'PDF' | 'DOCX' | 'Markdown' | 'Print';
  reportType: ReportType;
  template: ReportTemplate;
  timestamp: string;
}

export interface UserSettings {
  displayName: string;
  organization: string;
  roleTitle: string;
  preferredLanguage: LanguageOption;
  theme: 'light' | 'dark';
  defaultReportType: ReportType;
  defaultTemplate: ReportTemplate;
  includeCoverPage: boolean;
  includeToc: boolean;
  compactTables: boolean;
}

export interface ActivityEntry {
  id: string;
  projectId: string;
  projectTitle: string;
  action: string;
  timestamp: string;
}

export const DEFAULT_SECTION_ORDER: string[] = [
  'executiveSummary',
  'projectOverview',
  'confirmedRequirements',
  'missingRequirements',
  'ambiguousRequirements',
  'assumptions',
  'functionalRequirements',
  'nonFunctionalRequirements',
  'technicalRecommendations',
  'userRoles',
  'coreModules',
  'databaseRequirements',
  'apiRequirements',
  'securityRequirements',
  'risks',
  'clientQuestions',
  'projectScope',
  'acceptanceCriteria',
  'developmentMilestones',
  'finalProjectBrief',
];

export const SECTION_LABELS: Record<string, string> = {
  executiveSummary: '01. Executive Summary',
  projectOverview: '02. Project Overview',
  confirmedRequirements: '03. Confirmed Requirements',
  missingRequirements: '04. Missing Requirements',
  ambiguousRequirements: '05. Ambiguous Requirements',
  assumptions: '06. Assumptions',
  functionalRequirements: '07. Functional Requirements',
  nonFunctionalRequirements: '08. Non-Functional Requirements',
  technicalRecommendations: '09. Technical Recommendations',
  userRoles: '10. User Roles',
  coreModules: '11. Modules',
  databaseRequirements: '12. Database Requirements',
  apiRequirements: '13. API Requirements',
  securityRequirements: '14. Security Requirements',
  risks: '15. Risks',
  clientQuestions: '16. Client Questions',
  projectScope: '17. Project Scope',
  acceptanceCriteria: '18. Acceptance Criteria',
  developmentMilestones: '19. Development Milestones',
  finalProjectBrief: '20. Final Brief',
};

export const QUESTION_CATEGORIES: QuestionCategory[] = [
  'Business Requirements',
  'Design and UI/UX',
  'Technical Requirements',
  'Budget',
  'Timeline',
  'Security',
  'Integrations',
  'Deployment',
];

export const CLIENT_REPORT_SECTIONS = [
  'executiveSummary',
  'projectOverview',
  'confirmedRequirements',
  'missingRequirements',
  'ambiguousRequirements',
  'assumptions',
  'projectScope',
  'clientQuestions',
  'developmentMilestones',
  'finalProjectBrief',
];

export const DEVELOPER_REPORT_SECTIONS = [
  'executiveSummary',
  'technicalRecommendations',
  'functionalRequirements',
  'nonFunctionalRequirements',
  'userRoles',
  'coreModules',
  'databaseRequirements',
  'apiRequirements',
  'securityRequirements',
  'acceptanceCriteria',
  'developmentMilestones',
  'risks',
];

export const CHECKLIST_REPORT_SECTIONS = [
  'confirmedRequirements',
  'ambiguousRequirements',
  'missingRequirements',
  'functionalRequirements',
  'acceptanceCriteria',
  'projectScope',
];

export const CLARIFICATION_REPORT_SECTIONS = [
  'executiveSummary',
  'missingRequirements',
  'ambiguousRequirements',
  'assumptions',
  'clientQuestions',
  'projectScope',
];

export const REPORT_TYPE_META: Record<
  ReportType,
  { label: string; shortLabel: string; description: string }
> = {
  client: {
    label: 'Client Project Brief',
    shortLabel: 'Client Brief',
    description: 'Executive summary, confirmed scope, missing gaps, questions, and launch roadmap.',
  },
  developer: {
    label: 'Developer Technical Brief',
    shortLabel: 'Developer Brief',
    description: 'Architecture recommendations, modules, database entities, APIs, and security specs.',
  },
  full: {
    label: 'Complete AI Analysis Report',
    shortLabel: 'Full Report',
    description: 'All 20 requirement, architecture, risk, scope, and brief sections combined.',
  },
  checklist: {
    label: 'Requirement Checklist',
    shortLabel: 'Checklist',
    description: 'Confirmed vs unclear vs missing checklist with functional items and acceptance criteria.',
  },
  clarification: {
    label: 'Client Clarification Report',
    shortLabel: 'Clarification',
    description: 'Focused stakeholder pack listing gaps, ambiguities, assumptions, and open questions.',
  },
};

export function getOrderedSectionsForReport(
  reportType: ReportType,
  customizations?: Partial<DocumentCustomizations>
): string[] {
  const sectionPool =
    reportType === 'developer'
      ? DEVELOPER_REPORT_SECTIONS
      : reportType === 'full'
      ? DEFAULT_SECTION_ORDER
      : reportType === 'checklist'
      ? CHECKLIST_REPORT_SECTIONS
      : reportType === 'clarification'
      ? CLARIFICATION_REPORT_SECTIONS
      : CLIENT_REPORT_SECTIONS;

  const allowed = new Set(sectionPool);
  const hidden = new Set(customizations?.hiddenSections ?? []);
  const baseOrder =
    customizations?.sectionOrder && customizations.sectionOrder.length > 0
      ? customizations.sectionOrder
      : DEFAULT_SECTION_ORDER;
  const ordered = baseOrder.filter((k) => allowed.has(k) && !hidden.has(k));
  for (const reqKey of allowed) {
    if (!ordered.includes(reqKey) && !hidden.has(reqKey)) ordered.push(reqKey);
  }
  return ordered;
}

export type BriefReviewConfidence = 'High' | 'Medium' | 'Low';
export type BriefReviewRiskPriority = 'High' | 'Medium' | 'Low';

export interface BriefReviewConfirmedItem {
  id: string;
  requirement: string;
  evidence: string;
  confidence: 'High';
  evidenceVerified: true;
}

export interface BriefReviewUnclearItem {
  id: string;
  statement: string;
  evidence: string;
  evidenceVerified: boolean;
  issue: string;
  confidence: 'Medium' | 'Low';
  riskPriority: BriefReviewRiskPriority;
  downgradedFromConfirmed?: boolean;
  verificationNote?: string;
}

export interface BriefReviewMissingItem {
  id: string;
  gap: string;
  reason: string;
  priority: 'High';
}

export interface BriefReviewQuestion {
  id: string;
  question: string;
  gapRef: string;
  riskPriority: BriefReviewRiskPriority;
  whyNeeded: string;
}

export interface BriefReviewDeliverableItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface BriefReviewDocument {
  projectSummary: string;
  confirmedDeliverables: BriefReviewDeliverableItem[];
  itemsToClarify: string[];
  awaitingClientDetails: string[];
}

export interface BriefReviewValidationStats {
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  downgradedCount: number;
}

export interface BriefReviewResult {
  clientText: string;
  projectTypeDetected: string;
  confirmed: BriefReviewConfirmedItem[];
  unclear: BriefReviewUnclearItem[];
  missing: BriefReviewMissingItem[];
  questions: BriefReviewQuestion[];
  brief: BriefReviewDocument;
  validationStats: BriefReviewValidationStats;
}
