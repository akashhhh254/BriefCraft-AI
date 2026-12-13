export type LanguageOption = 'English' | 'Hindi' | 'Bilingual';
export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';
export type ProjectStatus = 'Draft' | 'Analyzed' | 'Needs Clarification' | 'Finalized';
export type ReportType = 'client' | 'developer';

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
}

export interface MissingRequirement {
  id: string;
  detail: string;
  reason: string;
  importance: Priority;
}

export interface AmbiguousRequirement {
  id: string;
  statement: string;
  ambiguity: string;
  clarificationNeeded: string;
  priority: Priority;
}

export interface ContradictionItem {
  id: string;
  statementA: string;
  statementB: string;
  conflictExplanation: string;
  resolutionNeeded: string;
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
  assumptions: AssumptionItem[];
  functionalRequirements: FunctionalRequirement[];
  nonFunctionalRequirements: NonFunctionalRequirement[];
  userRoles: UserRoleItem[];
  technicalRecommendations: TechnicalRecommendation[];
  coreModules: CoreModule[];
  userWorkflow: WorkflowStep[];
  databaseRequirements: DatabaseEntity[];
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
  industry?: string;
  targetAudience?: string;
  budget?: string;
  timeline?: string;
  additionalContext?: string;
}

export interface DocumentCustomizations {
  sectionOrder: string[];
  sectionHeadingOverrides: Record<string, string>;
  customNotes: Record<string, string>;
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

export interface ProjectRecord {
  id: string;
  input: ProjectInput;
  status: ProjectStatus;
  analysis: AnalysisData | null;
  originalGeneratedAnalysis: AnalysisData | null;
  documentCustomizations: DocumentCustomizations;
  versions: ProjectVersion[];
  shareToken?: string;
  shareEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  displayName: string;
  organization: string;
  roleTitle: string;
  preferredLanguage: LanguageOption;
  theme: 'light' | 'dark';
  defaultReportType: ReportType;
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
  'contradictions',
  'assumptions',
  'functionalRequirements',
  'nonFunctionalRequirements',
  'userRoles',
  'technicalRecommendations',
  'coreModules',
  'userWorkflow',
  'databaseRequirements',
  'securityRequirements',
  'risks',
  'clientQuestions',
  'projectScope',
  'acceptanceCriteria',
  'developmentMilestones',
  'finalProjectBrief',
];

export const SECTION_LABELS: Record<string, string> = {
  executiveSummary: 'A. Executive Summary',
  projectOverview: 'B. Project Overview',
  confirmedRequirements: 'C. Confirmed Requirements',
  missingRequirements: 'D. Missing Information',
  ambiguousRequirements: 'E. Ambiguous Requirements',
  contradictions: 'Contradiction Detector',
  assumptions: 'F. Assumptions',
  functionalRequirements: 'G. Functional Requirements',
  nonFunctionalRequirements: 'H. Non-Functional Requirements',
  userRoles: 'I. User Roles & Permissions',
  technicalRecommendations: 'J. Technical Recommendations',
  coreModules: 'K. Core Modules',
  userWorkflow: 'L. User Workflow',
  databaseRequirements: 'M. Database Requirements',
  securityRequirements: 'N. Security Requirements',
  risks: 'O. Risks & Challenges',
  clientQuestions: 'P. Client Clarification Questions',
  projectScope: 'Q. Project Scope',
  acceptanceCriteria: 'R. Acceptance Criteria',
  developmentMilestones: 'S. Development Milestones',
  finalProjectBrief: 'T. Final Project Brief',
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
  'contradictions',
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
  'userWorkflow',
  'databaseRequirements',
  'securityRequirements',
  'acceptanceCriteria',
  'developmentMilestones',
  'risks',
];

export function getOrderedSectionsForReport(
  reportType: ReportType,
  customizations?: DocumentCustomizations
): string[] {
  const allowed = new Set(
    reportType === 'client' ? CLIENT_REPORT_SECTIONS : DEVELOPER_REPORT_SECTIONS
  );
  const baseOrder =
    customizations?.sectionOrder && customizations.sectionOrder.length > 0
      ? customizations.sectionOrder
      : DEFAULT_SECTION_ORDER;
  const ordered = baseOrder.filter((k) => allowed.has(k));
  for (const reqKey of allowed) {
    if (!ordered.includes(reqKey)) ordered.push(reqKey);
  }
  return ordered;
}

