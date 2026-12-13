import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import type {
  AnalysisData,
  BriefReviewConfirmedItem,
  BriefReviewDeliverableItem,
  BriefReviewMissingItem,
  BriefReviewQuestion,
  BriefReviewResult,
  BriefReviewRiskPriority,
  BriefReviewUnclearItem,
  ChatMessage,
  ClientQuestion,
  Priority,
  ProjectInput,
  QuestionCategory,
  ReadinessAssessment,
} from '../src/types/briefready.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

const AnalysisJsonEnvelopeSchema = z.object({
  projectTitle: z.string().optional(),
  executiveSummary: z.string().optional(),
  projectOverview: z.string().optional(),
  problemStatement: z.string().optional(),
  confirmedRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  missingRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  ambiguousRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  contradictions: z.array(z.record(z.string(), z.unknown())).optional(),
  scopeCreepItems: z.array(z.record(z.string(), z.unknown())).optional(),
  assumptions: z.array(z.record(z.string(), z.unknown())).optional(),
  functionalRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  nonFunctionalRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  userRoles: z.array(z.record(z.string(), z.unknown())).optional(),
  technicalRecommendations: z.array(z.record(z.string(), z.unknown())).optional(),
  coreModules: z.array(z.record(z.string(), z.unknown())).optional(),
  userWorkflow: z.array(z.record(z.string(), z.unknown())).optional(),
  databaseRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  apiRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  securityRequirements: z.array(z.record(z.string(), z.unknown())).optional(),
  risks: z.array(z.record(z.string(), z.unknown())).optional(),
  clientQuestions: z.array(z.record(z.string(), z.unknown())).optional(),
  projectScope: z.record(z.string(), z.unknown()).optional(),
  acceptanceCriteria: z.array(z.record(z.string(), z.unknown())).optional(),
  developmentMilestones: z.array(z.record(z.string(), z.unknown())).optional(),
  finalProjectBrief: z.string().optional(),
  recommendedNextSteps: z.array(z.unknown()).optional(),
  readinessAssessment: z.record(z.string(), z.unknown()).optional(),
});

const BriefReviewJsonEnvelopeSchema = z.object({
  projectTypeDetected: z.string().min(1),
  confirmed: z.array(
    z.object({
      requirement: z.string(),
      evidence: z.string(),
    })
  ),
  unclear: z.array(
    z.object({
      statement: z.string(),
      evidence: z.string(),
      issue: z.string(),
      confidence: z.string(),
      riskPriority: z.string(),
    })
  ),
  missing: z.array(
    z.object({
      gap: z.string(),
      reason: z.string(),
    })
  ),
  questions: z.array(
    z.object({
      question: z.string(),
      gapRef: z.string(),
      riskPriority: z.string(),
      whyNeeded: z.string(),
    })
  ),
  brief: z.object({
    projectSummary: z.string(),
    confirmedDeliverables: z.array(z.string()),
    itemsToClarify: z.array(z.string()),
    awaitingClientDetails: z.array(z.string()),
  }),
});

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI analysis.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const PRIORITY_ENUM = ['Critical', 'High', 'Medium', 'Low'];
const QUESTION_CATEGORY_ENUM = [
  'Business Requirements',
  'Design and UI/UX',
  'Technical Requirements',
  'Budget',
  'Timeline',
  'Security',
  'Integrations',
  'Deployment',
];

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    projectTitle: { type: Type.STRING },
    executiveSummary: { type: Type.STRING },
    projectOverview: { type: Type.STRING },
    problemStatement: { type: Type.STRING },
    confirmedRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          priority: { type: Type.STRING },
          evidence: { type: Type.STRING },
        },
        required: ['title', 'description', 'priority', 'evidence'],
      },
    },
    missingRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          detail: { type: Type.STRING },
          reason: { type: Type.STRING },
          importance: { type: Type.STRING },
        },
        required: ['detail', 'reason', 'importance'],
      },
    },
    ambiguousRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          statement: { type: Type.STRING },
          ambiguity: { type: Type.STRING },
          clarificationNeeded: { type: Type.STRING },
          priority: { type: Type.STRING },
        },
        required: ['statement', 'ambiguity', 'clarificationNeeded', 'priority'],
      },
    },
    contradictions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          statementA: { type: Type.STRING },
          statementB: { type: Type.STRING },
          conflictExplanation: { type: Type.STRING },
          resolutionNeeded: { type: Type.STRING },
          suggestedQuestion: { type: Type.STRING },
        },
        required: [
          'statementA',
          'statementB',
          'conflictExplanation',
          'resolutionNeeded',
          'suggestedQuestion',
        ],
      },
    },
    scopeCreepItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          request: { type: Type.STRING },
          reasonOutsideScope: { type: Type.STRING },
          impact: { type: Type.STRING },
          decision: { type: Type.STRING },
        },
        required: ['request', 'reasonOutsideScope', 'impact', 'decision'],
      },
    },
    assumptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          assumption: { type: Type.STRING },
          rationale: { type: Type.STRING },
          riskIfWrong: { type: Type.STRING },
        },
        required: ['assumption', 'rationale', 'riskIfWrong'],
      },
    },
    functionalRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          code: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          priority: { type: Type.STRING },
          dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['code', 'title', 'description', 'priority', 'dependencies'],
      },
    },
    nonFunctionalRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: { type: Type.STRING },
          requirement: { type: Type.STRING },
          targetMetric: { type: Type.STRING },
          priority: { type: Type.STRING },
        },
        required: ['category', 'requirement', 'targetMetric', 'priority'],
      },
    },
    userRoles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          role: { type: Type.STRING },
          responsibilities: { type: Type.STRING },
          permissions: { type: Type.STRING },
        },
        required: ['role', 'responsibilities', 'permissions'],
      },
    },
    technicalRecommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          layer: { type: Type.STRING },
          recommendation: { type: Type.STRING },
          rationale: { type: Type.STRING },
          isRecommendationOnly: { type: Type.BOOLEAN },
        },
        required: ['layer', 'recommendation', 'rationale', 'isRecommendationOnly'],
      },
    },
    coreModules: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          purpose: { type: Type.STRING },
          keyFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
          dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['name', 'purpose', 'keyFeatures', 'dependencies'],
      },
    },
    userWorkflow: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          stepNumber: { type: Type.INTEGER },
          actor: { type: Type.STRING },
          action: { type: Type.STRING },
          outcome: { type: Type.STRING },
        },
        required: ['stepNumber', 'actor', 'action', 'outcome'],
      },
    },
    databaseRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          entity: { type: Type.STRING },
          attributes: { type: Type.ARRAY, items: { type: Type.STRING } },
          relationships: { type: Type.STRING },
        },
        required: ['entity', 'attributes', 'relationships'],
      },
    },
    apiRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          method: { type: Type.STRING },
          endpoint: { type: Type.STRING },
          purpose: { type: Type.STRING },
          authRequired: { type: Type.STRING },
          payloadSummary: { type: Type.STRING },
        },
        required: ['method', 'endpoint', 'purpose', 'authRequired', 'payloadSummary'],
      },
    },
    securityRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          area: { type: Type.STRING },
          requirement: { type: Type.STRING },
          priority: { type: Type.STRING },
        },
        required: ['area', 'requirement', 'priority'],
      },
    },
    risks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: { type: Type.STRING },
          risk: { type: Type.STRING },
          impact: { type: Type.STRING },
          mitigation: { type: Type.STRING },
        },
        required: ['category', 'risk', 'impact', 'mitigation'],
      },
    },
    clientQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          question: { type: Type.STRING },
          category: { type: Type.STRING },
          reason: { type: Type.STRING },
          priority: { type: Type.STRING },
        },
        required: ['question', 'category', 'reason', 'priority'],
      },
    },
    projectScope: {
      type: Type.OBJECT,
      properties: {
        inScope: { type: Type.ARRAY, items: { type: Type.STRING } },
        outOfScope: { type: Type.ARRAY, items: { type: Type.STRING } },
        toBeConfirmed: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['inScope', 'outOfScope', 'toBeConfirmed'],
    },
    acceptanceCriteria: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          reqRef: { type: Type.STRING },
          criterion: { type: Type.STRING },
          verificationMethod: { type: Type.STRING },
        },
        required: ['reqRef', 'criterion', 'verificationMethod'],
      },
    },
    developmentMilestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          phase: { type: Type.STRING },
          deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
          dependencies: { type: Type.STRING },
          durationEstimate: { type: Type.STRING },
        },
        required: ['phase', 'deliverables', 'dependencies', 'durationEstimate'],
      },
    },
    finalProjectBrief: { type: Type.STRING },
    recommendedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
    readinessAssessment: {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER },
        level: { type: Type.STRING },
        explanation: { type: Type.STRING },
        criteria: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              score: { type: Type.INTEGER },
              maxScore: { type: Type.INTEGER },
              note: { type: Type.STRING },
            },
            required: ['label', 'score', 'maxScore', 'note'],
          },
        },
      },
      required: ['score', 'level', 'explanation', 'criteria'],
    },
  },
  required: [
    'projectTitle',
    'executiveSummary',
    'projectOverview',
    'problemStatement',
    'confirmedRequirements',
    'missingRequirements',
    'ambiguousRequirements',
    'contradictions',
    'scopeCreepItems',
    'assumptions',
    'functionalRequirements',
    'nonFunctionalRequirements',
    'userRoles',
    'technicalRecommendations',
    'coreModules',
    'userWorkflow',
    'databaseRequirements',
    'apiRequirements',
    'securityRequirements',
    'risks',
    'clientQuestions',
    'projectScope',
    'acceptanceCriteria',
    'developmentMilestones',
    'finalProjectBrief',
    'recommendedNextSteps',
    'readinessAssessment',
  ],
};

function sanitizePriority(val: unknown): Priority {
  const s = String(val ?? '').trim();
  if (PRIORITY_ENUM.includes(s)) return s as Priority;
  if (/crit/i.test(s)) return 'Critical';
  if (/high/i.test(s)) return 'High';
  if (/low/i.test(s)) return 'Low';
  return 'Medium';
}

function sanitizeCategory(val: unknown): QuestionCategory {
  const s = String(val ?? '').trim();
  if (QUESTION_CATEGORY_ENUM.includes(s)) return s as QuestionCategory;
  if (/design|ui|ux/i.test(s)) return 'Design and UI/UX';
  if (/tech|arch|stack/i.test(s)) return 'Technical Requirements';
  if (/budget|cost|pric/i.test(s)) return 'Budget';
  if (/time|sched|dead/i.test(s)) return 'Timeline';
  if (/sec|auth|priv/i.test(s)) return 'Security';
  if (/integ|api|third/i.test(s)) return 'Integrations';
  if (/deploy|host|infra/i.test(s)) return 'Deployment';
  return 'Business Requirements';
}

function sanitizeRiskCategory(val: unknown): 'Technical' | 'Business' | 'Operational' | 'Delivery' {
  const s = String(val ?? '').trim();
  if (s === 'Technical' || s === 'Business' || s === 'Operational' || s === 'Delivery') return s;
  if (/tech/i.test(s)) return 'Technical';
  if (/bus/i.test(s)) return 'Business';
  if (/op/i.test(s)) return 'Operational';
  return 'Delivery';
}

function sanitizeHttpMethod(val: unknown): 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' {
  const m = String(val ?? '').toUpperCase().trim();
  if (m === 'GET' || m === 'POST' || m === 'PUT' || m === 'PATCH' || m === 'DELETE') return m;
  return 'POST';
}

function sanitizeScopeDecision(val: unknown): 'In Scope' | 'Out of Scope' | 'Needs Approval' {
  const s = String(val ?? '').trim();
  if (s === 'In Scope' || s === 'Out of Scope' || s === 'Needs Approval') return s;
  if (/out/i.test(s)) return 'Out of Scope';
  if (/in/i.test(s)) return 'In Scope';
  return 'Needs Approval';
}

function computeTransparentReadiness(
  raw: Partial<AnalysisData>,
  confirmedCount: number,
  missingCount: number,
  ambiguousCount: number,
  contradictionCount: number,
  techCount: number,
  hasBudget: boolean,
  hasTimeline: boolean
): ReadinessAssessment {
  const aiCriteria = Array.isArray(raw.readinessAssessment?.criteria)
    ? raw.readinessAssessment!.criteria
        .map((c) => {
          const maxScore = Math.max(5, Math.round(Number(c?.maxScore ?? 20)));
          const score = Math.max(0, Math.min(maxScore, Math.round(Number(c?.score ?? 0))));
          return {
            label: String(c?.label ?? 'Completeness'),
            score,
            maxScore,
            note: String(c?.note ?? ''),
          };
        })
        .slice(0, 6)
    : [];

  const requiredSixLabels = [
    'Objective Clarity',
    'Requirement Completeness',
    'Scope Clarity',
    'Deadline Clarity',
    'Budget Clarity',
    'Technical Clarity',
  ];

  if (aiCriteria.length >= 6) {
    const totalScore = aiCriteria.reduce((acc, c) => acc + c.score, 0);
    const totalMax = aiCriteria.reduce((acc, c) => acc + c.maxScore, 0);
    const normalized =
      totalMax > 0 ? Math.max(5, Math.min(100, Math.round((totalScore / totalMax) * 100))) : 0;
    const level: ReadinessAssessment['level'] =
      normalized >= 80
        ? 'Development Ready'
        : normalized >= 60
        ? 'Ready for Scoping'
        : normalized >= 35
        ? 'Needs Clarification'
        : 'Early Concept';
    return {
      score: normalized,
      level,
      explanation:
        String(raw.readinessAssessment?.explanation ?? '').trim() ||
        `Calculated across 6 specification clarity dimensions (${requiredSixLabels.join(', ')}). Reflects documentation completeness—not a guarantee of project success.`,
      criteria: aiCriteria,
    };
  }

  const objectiveClarity = Math.max(3, Math.min(20, confirmedCount > 0 ? 12 + Math.min(8, confirmedCount * 2) : 5));
  const reqCompleteness = Math.max(2, Math.min(20, confirmedCount * 3 - Math.min(8, missingCount)));
  const scopeClarity = Math.max(2, Math.min(20, 18 - ambiguousCount * 2 - contradictionCount * 4));
  const deadlineClarity = hasTimeline ? 13 : 3;
  const budgetClarity = hasBudget ? 13 : 3;
  const technicalClarity = Math.max(2, Math.min(10, techCount * 2));

  const criteria = [
    {
      label: 'Objective Clarity',
      score: objectiveClarity,
      maxScore: 20,
      note: 'Derived from stated problem statement, domain, and target users',
    },
    {
      label: 'Requirement Completeness',
      score: reqCompleteness,
      maxScore: 20,
      note: `${confirmedCount} verified confirmed items vs ${missingCount} missing gaps`,
    },
    {
      label: 'Scope Clarity',
      score: scopeClarity,
      maxScore: 20,
      note: `${ambiguousCount} ambiguities and ${contradictionCount} contradictions detected`,
    },
    {
      label: 'Deadline Clarity',
      score: deadlineClarity,
      maxScore: 15,
      note: hasTimeline ? 'Target timeline or launch window specified' : 'Not mentioned in the original request',
    },
    {
      label: 'Budget Clarity',
      score: budgetClarity,
      maxScore: 15,
      note: hasBudget ? 'Budget parameters stated in brief' : 'Not mentioned in the original request',
    },
    {
      label: 'Technical Clarity',
      score: technicalClarity,
      maxScore: 10,
      note: `${techCount} architecture layers mapped`,
    },
  ];

  const totalScore = criteria.reduce((sum, c) => sum + c.score, 0);
  const score = Math.max(5, Math.min(100, totalScore));
  const level: ReadinessAssessment['level'] =
    score >= 80
      ? 'Development Ready'
      : score >= 60
      ? 'Ready for Scoping'
      : score >= 35
      ? 'Needs Clarification'
      : 'Early Concept';

  return {
    score,
    level,
    explanation:
      'Transparent 6-dimension specification readiness assessment across Objective Clarity, Requirement Completeness, Scope Clarity, Deadline Clarity, Budget Clarity, and Technical Clarity. Measures brief readiness only—not an objective guarantee of project success.',
    criteria,
  };
}

export function normalizeAnalysisData(
  raw: unknown,
  fallbackTitle: string,
  sourceCorpus?: string,
  inputMeta?: Partial<ProjectInput>
): AnalysisData {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const str = (v: unknown, fb = ''): string => (typeof v === 'string' && v.trim() ? v.trim() : fb);

  const normalizedCorpus = (sourceCorpus ?? '').trim();
  const hasCorpusForVerification = normalizedCorpus.length > 0;

  const confirmedRequirements: AnalysisData['confirmedRequirements'] = [];
  const downgradedAmbiguous: AnalysisData['ambiguousRequirements'] = [];

  arr<Record<string, unknown>>(obj.confirmedRequirements).forEach((item, i) => {
    const title = str(item?.title, `Requirement ${i + 1}`);
    const description = str(item?.description);
    const rawEvidence = str(item?.evidence);
    const priority = sanitizePriority(item?.priority);
    const isVerified = hasCorpusForVerification
      ? rawEvidence.length > 0 && normalizedCorpus.includes(rawEvidence)
      : Boolean(rawEvidence);

    if (!hasCorpusForVerification || isVerified) {
      confirmedRequirements.push({
        id: str(item?.id, `cr-${i + 1}`),
        title,
        description,
        priority,
        evidence: rawEvidence || 'Explicitly stated in project input',
        evidenceVerified: true,
        confidence: 'High',
        status: (item?.status as 'Confirmed' | 'In Review' | 'Deferred') || 'Confirmed',
        originalClassification: 'Confirmed',
      });
    } else {
      downgradedAmbiguous.push({
        id: str(item?.id, `ar-dg-${i + 1}`),
        statement: `${title}${description ? ` — ${description}` : ''}`,
        evidence: rawEvidence,
        evidenceVerified: false,
        downgradedFromConfirmed: true,
        confidence: 'Low',
        verificationNote:
          'Downgraded from Confirmed: quoted evidence could not be verified verbatim in the client request.',
        ambiguity:
          'Quoted source sentence did not match verbatim in the submitted project text.',
        clarificationNeeded:
          'Confirm with the client whether this requirement is explicitly requested for Phase 1.',
        priority,
        originalClassification: 'Unclear',
      });
    }
  });

  const missingRequirements = arr<Record<string, unknown>>(obj.missingRequirements).map(
    (item, i) => ({
      id: str(item?.id, `mr-${i + 1}`),
      detail: str(item?.detail),
      reason: str(item?.reason, 'Not mentioned in the original request.'),
      importance: sanitizePriority(item?.importance),
      notMentionedLabel: 'Not mentioned in the original request.',
      originalClassification: 'Missing' as const,
    })
  );

  const rawAmbiguous = arr<Record<string, unknown>>(obj.ambiguousRequirements).map(
    (item, i) => {
      const statement = str(item?.statement);
      const rawEvidence = str(item?.evidence);
      const evidenceVerified = hasCorpusForVerification
        ? rawEvidence.length > 0 && normalizedCorpus.includes(rawEvidence)
        : false;
      return {
        id: str(item?.id, `ar-${i + 1}`),
        statement,
        evidence: rawEvidence,
        evidenceVerified,
        confidence: (evidenceVerified ? 'Medium' : 'Low') as 'Medium' | 'Low',
        ambiguity: str(item?.ambiguity),
        clarificationNeeded: str(item?.clarificationNeeded),
        priority: sanitizePriority(item?.priority),
        originalClassification: 'Unclear' as const,
      };
    }
  );

  const ambiguousRequirements = [...downgradedAmbiguous, ...rawAmbiguous];

  const contradictions = arr<Record<string, unknown>>(obj.contradictions).map((item, i) => ({
    id: str(item?.id, `ct-${i + 1}`),
    statementA: str(item?.statementA),
    statementB: str(item?.statementB),
    conflictExplanation: str(item?.conflictExplanation),
    resolutionNeeded: str(item?.resolutionNeeded),
    suggestedQuestion: str(
      item?.suggestedQuestion,
      str(item?.resolutionNeeded, 'Which statement reflects the intended Phase 1 requirement?')
    ),
  }));

  const scopeCreepItems = arr<Record<string, unknown>>(obj.scopeCreepItems).map((item, i) => ({
    id: str(item?.id, `sc-${i + 1}`),
    request: str(item?.request),
    reasonOutsideScope: str(item?.reasonOutsideScope),
    impact: sanitizePriority(item?.impact),
    decision: sanitizeScopeDecision(item?.decision),
  }));

  const assumptions = arr<Record<string, unknown>>(obj.assumptions).map((item, i) => ({
    id: str(item?.id, `as-${i + 1}`),
    assumption: str(item?.assumption),
    rationale: str(item?.rationale),
    riskIfWrong: str(item?.riskIfWrong),
  }));

  const functionalRequirements = arr<Record<string, unknown>>(obj.functionalRequirements).map(
    (item, i) => ({
      id: str(item?.id, `fr-${i + 1}`),
      code: str(item?.code, `FR-${String(i + 1).padStart(2, '0')}`),
      title: str(item?.title, `Functional Requirement ${i + 1}`),
      description: str(item?.description),
      priority: sanitizePriority(item?.priority),
      dependencies: arr<string>(item?.dependencies).map((d) => String(d)),
      status: (item?.status as 'Planned' | 'Ready' | 'Needs Clarification') || 'Planned',
    })
  );

  const nonFunctionalRequirements = arr<Record<string, unknown>>(obj.nonFunctionalRequirements).map(
    (item, i) => ({
      id: str(item?.id, `nfr-${i + 1}`),
      category: str(item?.category, 'Reliability'),
      requirement: str(item?.requirement),
      targetMetric: str(item?.targetMetric, 'To be defined with client'),
      priority: sanitizePriority(item?.priority),
    })
  );

  const userRoles = arr<Record<string, unknown>>(obj.userRoles).map((item, i) => ({
    id: str(item?.id, `ur-${i + 1}`),
    role: str(item?.role, `Role ${i + 1}`),
    responsibilities: str(item?.responsibilities),
    permissions: str(item?.permissions),
  }));

  const technicalRecommendations = arr<Record<string, unknown>>(obj.technicalRecommendations).map(
    (item, i) => ({
      id: str(item?.id, `tr-${i + 1}`),
      layer: str(item?.layer, 'Architecture'),
      recommendation: str(item?.recommendation),
      rationale: str(item?.rationale),
      isRecommendationOnly: true as const,
    })
  );

  const coreModules = arr<Record<string, unknown>>(obj.coreModules).map((item, i) => ({
    id: str(item?.id, `cm-${i + 1}`),
    name: str(item?.name, `Module ${i + 1}`),
    purpose: str(item?.purpose),
    keyFeatures: arr<string>(item?.keyFeatures).map((f) => String(f)),
    dependencies: arr<string>(item?.dependencies).map((d) => String(d)),
  }));

  const userWorkflow = arr<Record<string, unknown>>(obj.userWorkflow).map((item, i) => ({
    id: str(item?.id, `wf-${i + 1}`),
    stepNumber: Number(item?.stepNumber) || i + 1,
    actor: str(item?.actor, 'User'),
    action: str(item?.action),
    outcome: str(item?.outcome),
  }));

  const databaseRequirements = arr<Record<string, unknown>>(obj.databaseRequirements).map(
    (item, i) => ({
      id: str(item?.id, `db-${i + 1}`),
      entity: str(item?.entity, `Entity ${i + 1}`),
      attributes: arr<string>(item?.attributes).map((a) => String(a)),
      relationships: str(item?.relationships),
    })
  );

  const apiRequirements = arr<Record<string, unknown>>(obj.apiRequirements).map((item, i) => ({
    id: str(item?.id, `api-${i + 1}`),
    method: sanitizeHttpMethod(item?.method),
    endpoint: str(item?.endpoint, `/api/v1/resource-${i + 1}`),
    purpose: str(item?.purpose),
    authRequired: str(item?.authRequired, 'Authenticated User'),
    payloadSummary: str(item?.payloadSummary, 'JSON request/response'),
  }));

  const securityRequirements = arr<Record<string, unknown>>(obj.securityRequirements).map(
    (item, i) => ({
      id: str(item?.id, `sec-${i + 1}`),
      area: str(item?.area, 'Data Protection'),
      requirement: str(item?.requirement),
      priority: sanitizePriority(item?.priority),
    })
  );

  const risks = arr<Record<string, unknown>>(obj.risks).map((item, i) => ({
    id: str(item?.id, `rk-${i + 1}`),
    category: sanitizeRiskCategory(item?.category),
    risk: str(item?.risk),
    impact: sanitizePriority(item?.impact),
    mitigation: str(item?.mitigation),
  }));

  const clientQuestions: ClientQuestion[] = arr<Record<string, unknown>>(obj.clientQuestions).map(
    (item, i) => ({
      id: str(item?.id, `cq-${i + 1}`),
      question: str(item?.question),
      category: sanitizeCategory(item?.category),
      reason: str(item?.reason),
      priority: sanitizePriority(item?.priority),
      answered: Boolean(item?.answered),
      answer: str(item?.answer),
      isCustom: Boolean(item?.isCustom),
    })
  );

  const scopeObj = (typeof obj.projectScope === 'object' && obj.projectScope !== null
    ? obj.projectScope
    : {}) as Record<string, unknown>;

  const projectScope = {
    inScope: arr<string>(scopeObj.inScope).map((s) => String(s)),
    outOfScope: arr<string>(scopeObj.outOfScope).map((s) => String(s)),
    toBeConfirmed: arr<string>(scopeObj.toBeConfirmed).map((s) => String(s)),
  };

  const acceptanceCriteria = arr<Record<string, unknown>>(obj.acceptanceCriteria).map((item, i) => ({
    id: str(item?.id, `ac-${i + 1}`),
    reqRef: str(item?.reqRef, `FR-${String(i + 1).padStart(2, '0')}`),
    criterion: str(item?.criterion),
    verificationMethod: str(item?.verificationMethod),
  }));

  const developmentMilestones = arr<Record<string, unknown>>(obj.developmentMilestones).map(
    (item, i) => ({
      id: str(item?.id, `dm-${i + 1}`),
      phase: str(item?.phase, `Phase ${i + 1}`),
      deliverables: arr<string>(item?.deliverables).map((d) => String(d)),
      dependencies: str(item?.dependencies, 'None'),
      durationEstimate: str(item?.durationEstimate, 'To be estimated after scoping'),
      status: (item?.status as 'Planned' | 'In Progress' | 'Completed') || 'Planned',
    })
  );

  const hasBudget = Boolean(inputMeta?.budget?.trim()) || /\b(\$|usd|inr|rs\.?|budget|cost)\b/i.test(normalizedCorpus);
  const hasTimeline = Boolean(inputMeta?.timeline?.trim()) || /\b(week|month|day|deadline|launch by|q[1-4])\b/i.test(normalizedCorpus);

  const readinessAssessment = computeTransparentReadiness(
    obj as Partial<AnalysisData>,
    confirmedRequirements.length,
    missingRequirements.length,
    ambiguousRequirements.length,
    contradictions.length,
    technicalRecommendations.length,
    hasBudget,
    hasTimeline
  );

  return {
    projectTitle: str(obj.projectTitle, fallbackTitle || 'Untitled Project Brief'),
    executiveSummary: str(obj.executiveSummary),
    projectOverview: str(obj.projectOverview),
    problemStatement: str(obj.problemStatement, str(obj.projectOverview)),
    confirmedRequirements,
    missingRequirements,
    ambiguousRequirements,
    contradictions,
    scopeCreepItems,
    assumptions,
    functionalRequirements,
    nonFunctionalRequirements,
    userRoles,
    technicalRecommendations,
    coreModules,
    userWorkflow,
    databaseRequirements,
    apiRequirements,
    securityRequirements,
    risks,
    clientQuestions,
    projectScope,
    acceptanceCriteria,
    developmentMilestones,
    finalProjectBrief: str(obj.finalProjectBrief),
    recommendedNextSteps: arr<string>(obj.recommendedNextSteps).map((s) => String(s)),
    readinessAssessment,
  };
}

function buildSystemInstruction(language: ProjectInput['language']): string {
  const langRule =
    language === 'Hindi'
      ? 'Output Language Rule: Write ALL human-readable prose, titles, descriptions, reasons, questions, mitigations, deliverables, and finalProjectBrief in clear, professional Hindi (Devanagari script). Keep industry technical terms (API, JWT, REST, SQL, UI/UX) readable. Keep JSON keys and enum fields in exact English schema values.'
      : language === 'Hinglish' || language === 'Bilingual'
      ? 'Output Language Rule: Write natural, clear Hinglish / Bilingual output (conversational English mixed with clear Hindi/Devanagari or Roman Hindi explanations where helpful for Indian stakeholders, keeping technical terms sharp and unambiguous). Keep JSON keys and enum values in exact English schema values.'
      : 'Output Language Rule: Write all prose in crisp, natural, professional English.';

  return `You are a Principal Business Analyst and Software Requirements Engineer for BriefReady.
Your job is to convert unstructured, vague, incomplete, or detailed project requests into rigorous, truthful, structured software requirements documentation.

STRICT ANALYSIS RULES (NON-NEGOTIABLE):
1. Evidence-First Truthfulness: Extract ONLY explicitly stated facts into "confirmedRequirements". The "evidence" field MUST be an EXACT, VERBATIM substring copied character-for-character from the submitted project text (no paraphrasing, no ellipses). Never treat assumptions or technical recommendations as confirmed client decisions.
2. Never Fabricate Missing Decisions: If budget, deadline, team size, tech stack, payment gateway, compliance rules, or hosting were NOT provided by the client, do NOT invent them. Record those gaps in "missingRequirements" (explicitly noting "Not mentioned in the original request." in the reason when absent) and generate targeted questions in "clientQuestions".
3. Separate Missing vs. Ambiguous:
   - "missingRequirements": Necessary details completely absent from the input.
   - "ambiguousRequirements": Statements present in the input that are vague, subjective ("fast", "modern", "good", "user-friendly"), or interpretable in multiple ways.
4. Contradiction Detector: Check carefully for conflicting statements and populate "contradictions" with statementA, statementB, conflictExplanation, resolutionNeeded, and suggestedQuestion. Return [] if none exist.
5. Scope Creep Detector: Identify nice-to-have, late-phase, or implied requests that sit outside a focused Phase 1 MVP / agreed core scope and populate "scopeCreepItems" with decision set to "Needs Approval" or "Out of Scope" (or "In Scope" if explicitly required for core launch).
6. API & Database Design: Generate realistic "apiRequirements" (method, endpoint, purpose, authRequired, payloadSummary) and "databaseRequirements" aligned to the functional modules.
7. Module Dependencies: In "coreModules", ensure "dependencies" lists exact names of other modules in "coreModules" where a dependency exists so a dependency graph can be plotted cleanly.
8. Technical Recommendations Labelled Clearly: All entries in "technicalRecommendations" MUST set "isRecommendationOnly": true.
9. Transparent 6-Criteria Readiness Assessment: Score exactly 6 criteria totaling 100 maxScore:
   - "Objective Clarity" (maxScore: 20)
   - "Requirement Completeness" (maxScore: 20)
   - "Scope Clarity" (maxScore: 20)
   - "Deadline Clarity" (maxScore: 15)
   - "Budget Clarity" (maxScore: 15)
   - "Technical Clarity" (maxScore: 10)
   Explain clearly that this measures brief readiness, not a guarantee of project success.
10. ${langRule}`;
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryable = /API_KEY_INVALID|PERMISSION_DENIED|403|401|not configured/i.test(msg);
      if (isNonRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
  throw lastError;
}

export async function analyzeProjectWithAI(input: ProjectInput): Promise<AnalysisData> {
  const ai = getAiClient();
  const prompt = `Analyze the following project request and generate the complete structured requirements analysis JSON.

Project Title (user-supplied): ${input.title || '(Not specified)'}
Project Category: ${input.category || '(Not specified)'}
Project Template Context: ${input.templatePreset || 'Standard'}
Preferred Analysis Language: ${input.language}
Industry: ${input.industry || '(Not specified)'}
Target Audience: ${input.targetAudience || '(Not specified)'}
Budget (if provided): ${input.budget || '(Not specified — do NOT invent)'}
Timeline (if provided): ${input.timeline || '(Not specified — do NOT invent)'}
Additional Context: ${input.additionalContext || '(None)'}

--- ORIGINAL PROJECT REQUEST ---
${input.description}
--- END PROJECT REQUEST ---`;

  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(input.language),
        responseMimeType: 'application/json',
        responseSchema: analysisResponseSchema,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('AI returned an empty response. Please try again.');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('AI returned malformed JSON that could not be parsed.');
      }
      parsed = JSON.parse(jsonMatch[0]);
    }

    const validated = AnalysisJsonEnvelopeSchema.parse(parsed);
    const sourceCorpus = [
      input.description,
      input.budget,
      input.timeline,
      input.additionalContext,
      input.targetAudience,
      input.industry,
    ]
      .filter(Boolean)
      .join('\n');

    return normalizeAnalysisData(validated, input.title, sourceCorpus, input);
  });
}

export async function reanalyzeWithAnswersAI(
  input: ProjectInput,
  previousAnalysis: AnalysisData,
  questions: ClientQuestion[]
): Promise<AnalysisData> {
  const ai = getAiClient();

  const answered = questions.filter((q) => q.answered && q.answer.trim().length > 0);
  const unanswered = questions.filter((q) => !q.answered || q.answer.trim().length === 0);

  const answersText = answered
    .map((q, i) => `${i + 1}. [${q.category}] Q: ${q.question}\n   Client Answer: ${q.answer}`)
    .join('\n');

  const prompt = `Re-analyze and update the project documentation while preserving the original project request AND incorporating the client's clarification answers below.

Original Project Title: ${input.title || previousAnalysis.projectTitle}
Category: ${input.category}
Language: ${input.language}

--- ORIGINAL PROJECT REQUEST ---
${input.description}
--- END ORIGINAL REQUEST ---

--- CLIENT CLARIFICATION ANSWERS (${answered.length} answered) ---
${answered.length > 0 ? answersText : '(No answers provided yet)'}

--- REMAINING UNANSWERED QUESTIONS (${unanswered.length}) ---
${
  unanswered.length > 0
    ? unanswered.map((q, i) => `${i + 1}. [${q.category}] ${q.question}`).join('\n')
    : '(None)'
}`;

  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(input.language),
        responseMimeType: 'application/json',
        responseSchema: analysisResponseSchema,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('AI returned an empty response during re-analysis.');
    }

    const parsed = JSON.parse(rawText);
    const validated = AnalysisJsonEnvelopeSchema.parse(parsed);
    const sourceCorpus = [
      input.description,
      input.budget,
      input.timeline,
      input.additionalContext,
      answered.map((q) => q.answer).join('\n'),
    ]
      .filter(Boolean)
      .join('\n');

    const normalized = normalizeAnalysisData(
      validated,
      input.title || previousAnalysis.projectTitle,
      sourceCorpus,
      {
        ...input,
        budget:
          input.budget ||
          answered.find((q) => q.category === 'Budget')?.answer ||
          undefined,
        timeline:
          input.timeline ||
          answered.find((q) => q.category === 'Timeline')?.answer ||
          undefined,
      }
    );

    const mergedQuestions: ClientQuestion[] = [];
    for (const prevQ of questions) {
      if (prevQ.answered && prevQ.answer.trim()) {
        mergedQuestions.push({ ...prevQ });
      }
    }
    for (const newQ of normalized.clientQuestions) {
      const alreadyExists = mergedQuestions.some(
        (m) => m.question.toLowerCase().trim() === newQ.question.toLowerCase().trim()
      );
      if (!alreadyExists) {
        mergedQuestions.push(newQ);
      }
    }
    normalized.clientQuestions = mergedQuestions;

    return normalized;
  });
}

export async function regenerateSectionAI(
  input: ProjectInput,
  currentAnalysis: AnalysisData,
  sectionKey: string,
  feedback?: string
): Promise<Partial<AnalysisData>> {
  const ai = getAiClient();
  const propSchema = (analysisResponseSchema.properties as Record<string, unknown>)[sectionKey];
  if (!propSchema) {
    throw new Error(`Unsupported section key for regeneration: ${sectionKey}`);
  }

  const prompt = `Regenerate and improve ONLY the "${sectionKey}" section of this project analysis.
${feedback ? `User refinement instruction: ${feedback}` : 'Make this section sharper, clearer, and more actionable.'}

Project Title: ${currentAnalysis.projectTitle}
Original Description: ${input.description}
Current Executive Summary: ${currentAnalysis.executiveSummary}
Current Section Value (JSON): ${JSON.stringify((currentAnalysis as unknown as Record<string, unknown>)[sectionKey] ?? '')}

Return a JSON object containing ONLY the key "${sectionKey}".`;

  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(input.language),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            [sectionKey]: propSchema as Record<string, unknown>,
          },
          required: [sectionKey],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('AI returned an empty response while regenerating section.');
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    const normalizedFull = normalizeAnalysisData(
      { ...currentAnalysis, [sectionKey]: parsed[sectionKey] },
      currentAnalysis.projectTitle
    );

    return {
      [sectionKey]: (normalizedFull as unknown as Record<string, unknown>)[sectionKey],
    } as Partial<AnalysisData>;
  });
}

export async function analystChatAI(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  history: ChatMessage[];
  question: string;
}): Promise<string> {
  const ai = getAiClient();
  const { input, analysis, history, question } = params;

  const recentTurns = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'AI Business Analyst'}: ${m.content}`)
    .join('\n\n');

  const systemInstruction = `You are the AI Business Analyst inside BriefReady, answering questions strictly grounded in the active project's analysis.
Rules:
1. Reference concrete facts from the project's analysis (confirmed requirements, missing details, risks, technical recommendations, milestones, API endpoints, database entities).
2. Clearly distinguish confirmed client requirements from recommendations or open gaps. Never fabricate budget, deadlines, or client decisions that were not provided.
3. Match the project's language (${input.language}) or the user's question language cleanly.
4. Keep responses concise, structured with short headings or bullet points, and directly actionable for engineers or stakeholders.`;

  const prompt = `ACTIVE PROJECT CONTEXT:
Title: ${analysis.projectTitle}
Category: ${input.category} | Language: ${input.language}
Readiness Score: ${analysis.readinessAssessment.score}/100 (${analysis.readinessAssessment.level})
Original Request: ${input.description}

Analysis Summary (JSON):
${JSON.stringify({
  executiveSummary: analysis.executiveSummary,
  confirmedRequirements: analysis.confirmedRequirements,
  missingRequirements: analysis.missingRequirements,
  ambiguousRequirements: analysis.ambiguousRequirements,
  contradictions: analysis.contradictions,
  scopeCreepItems: analysis.scopeCreepItems,
  technicalRecommendations: analysis.technicalRecommendations,
  coreModules: analysis.coreModules,
  apiRequirements: analysis.apiRequirements,
  risks: analysis.risks,
  clientQuestions: analysis.clientQuestions,
  developmentMilestones: analysis.developmentMilestones,
})}

${recentTurns ? `CONVERSATION SO FAR:\n${recentTurns}\n\n` : ''}USER QUESTION:
${question}`;

  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
      },
    });
    const text = (response.text ?? '').trim();
    if (!text) throw new Error('AI Business Analyst returned an empty response.');
    return text;
  });
}

const briefReviewResponseSchema = {
  type: Type.OBJECT,
  properties: {
    projectTypeDetected: { type: Type.STRING },
    confirmed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          requirement: { type: Type.STRING },
          evidence: { type: Type.STRING },
        },
        required: ['requirement', 'evidence'],
      },
    },
    unclear: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          statement: { type: Type.STRING },
          evidence: { type: Type.STRING },
          issue: { type: Type.STRING },
          confidence: { type: Type.STRING },
          riskPriority: { type: Type.STRING },
        },
        required: ['statement', 'evidence', 'issue', 'confidence', 'riskPriority'],
      },
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          gap: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['gap', 'reason'],
      },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          gapRef: { type: Type.STRING },
          riskPriority: { type: Type.STRING },
          whyNeeded: { type: Type.STRING },
        },
        required: ['question', 'gapRef', 'riskPriority', 'whyNeeded'],
      },
    },
    brief: {
      type: Type.OBJECT,
      properties: {
        projectSummary: { type: Type.STRING },
        confirmedDeliverables: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        itemsToClarify: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        awaitingClientDetails: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        'projectSummary',
        'confirmedDeliverables',
        'itemsToClarify',
        'awaitingClientDetails',
      ],
    },
  },
  required: ['projectTypeDetected', 'confirmed', 'unclear', 'missing', 'questions', 'brief'],
};

function sanitizeRiskPriority(val: unknown): BriefReviewRiskPriority {
  const s = String(val ?? '').trim();
  if (/^high$/i.test(s)) return 'High';
  if (/^low$/i.test(s)) return 'Low';
  return 'Medium';
}

function sanitizeUnclearConfidence(val: unknown): 'Medium' | 'Low' {
  const s = String(val ?? '').trim();
  if (/^low$/i.test(s)) return 'Low';
  return 'Medium';
}

function riskRank(priority: BriefReviewRiskPriority): number {
  if (priority === 'High') return 0;
  if (priority === 'Medium') return 1;
  return 2;
}

export function validateAndNormalizeBriefReview(
  raw: unknown,
  originalClientText: string
): BriefReviewResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid JSON structure: expected a root object.');
  }
  const obj = raw as Record<string, unknown>;
  if (
    !Array.isArray(obj.confirmed) ||
    !Array.isArray(obj.unclear) ||
    !Array.isArray(obj.missing) ||
    !Array.isArray(obj.questions) ||
    typeof obj.brief !== 'object' ||
    obj.brief === null
  ) {
    throw new Error(
      'Invalid JSON structure: missing required arrays (confirmed, unclear, missing, questions) or brief object.'
    );
  }

  const str = (v: unknown, fb = ''): string => (typeof v === 'string' ? v.trim() : fb);

  const confirmed: BriefReviewConfirmedItem[] = [];
  const unclear: BriefReviewUnclearItem[] = [];
  let downgradedCount = 0;

  (obj.confirmed as Array<Record<string, unknown>>).forEach((item, idx) => {
    const requirement = str(item?.requirement);
    if (!requirement) return;
    const rawEvidence = str(item?.evidence);
    // Crucial verbatim exact-match check against original client request
    const isVerbatim = rawEvidence.length > 0 && originalClientText.includes(rawEvidence);

    if (isVerbatim) {
      confirmed.push({
        id: `conf-${idx + 1}`,
        requirement,
        evidence: rawEvidence,
        confidence: 'High',
        evidenceVerified: true,
      });
    } else {
      downgradedCount += 1;
      unclear.push({
        id: `unc-dg-${idx + 1}`,
        statement: requirement,
        evidence: rawEvidence,
        evidenceVerified: false,
        issue:
          'Quoted evidence could not be verified verbatim against the original client text.',
        confidence: 'Low',
        riskPriority: 'Medium',
        downgradedFromConfirmed: true,
        verificationNote:
          'Downgraded from Confirmed: quoted evidence was not found verbatim in the client request.',
      });
    }
  });

  (obj.unclear as Array<Record<string, unknown>>).forEach((item, idx) => {
    const statement = str(item?.statement);
    if (!statement) return;
    const rawEvidence = str(item?.evidence);
    const evidenceVerified = rawEvidence.length > 0 && originalClientText.includes(rawEvidence);
    unclear.push({
      id: `unc-${idx + 1}`,
      statement,
      evidence: rawEvidence,
      evidenceVerified,
      issue: str(
        item?.issue,
        'Mentioned in client request, but lacks concrete, measurable acceptance criteria.'
      ),
      confidence: sanitizeUnclearConfidence(item?.confidence),
      riskPriority: sanitizeRiskPriority(item?.riskPriority),
    });
  });

  const missing: BriefReviewMissingItem[] = (obj.missing as Array<Record<string, unknown>>)
    .map((item, idx) => ({
      id: `mis-${idx + 1}`,
      gap: str(item?.gap),
      reason: str(item?.reason, 'Essential project detail omitted from the client request.'),
      priority: 'High' as const,
    }))
    .filter((m) => m.gap.length > 0);

  const seenQuestions = new Set<string>();
  const questions: BriefReviewQuestion[] = (obj.questions as Array<Record<string, unknown>>)
    .map((item, idx) => ({
      id: `q-${idx + 1}`,
      question: str(item?.question),
      gapRef: str(item?.gapRef, 'Clarification Gap'),
      riskPriority: sanitizeRiskPriority(item?.riskPriority),
      whyNeeded: str(item?.whyNeeded, 'Needed to prevent scope ambiguity and rework.'),
    }))
    .filter((q) => {
      if (!q.question) return false;
      const key = q.question.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (seenQuestions.has(key)) return false;
      seenQuestions.add(key);
      return true;
    })
    .sort((a, b) => riskRank(a.riskPriority) - riskRank(b.riskPriority));

  const briefObj = obj.brief as Record<string, unknown>;
  const toStringList = (v: unknown): string[] =>
    Array.isArray(v) ? v.map((x) => String(x ?? '').trim()).filter(Boolean) : [];

  const rawDeliverables = toStringList(briefObj.confirmedDeliverables);
  const deliverableTexts =
    rawDeliverables.length > 0 ? rawDeliverables : confirmed.map((c) => c.requirement);

  const confirmedDeliverables: BriefReviewDeliverableItem[] = deliverableTexts.map((text, idx) => ({
    id: `deliv-${idx + 1}`,
    text,
    checked: false,
  }));

  const rawClarify = toStringList(briefObj.itemsToClarify);
  const itemsToClarify =
    rawClarify.length > 0 ? rawClarify : unclear.map((u) => `${u.statement} — ${u.issue}`);

  const rawAwaiting = toStringList(briefObj.awaitingClientDetails);
  const awaitingClientDetails =
    rawAwaiting.length > 0 ? rawAwaiting : missing.map((m) => m.gap);

  return {
    clientText: originalClientText,
    projectTypeDetected: str(obj.projectTypeDetected, 'Software Project'),
    confirmed,
    unclear,
    missing,
    questions,
    brief: {
      projectSummary:
        str(briefObj.projectSummary) ||
        'Client request reviewed. Confirmed requirements are listed below alongside open items awaiting client confirmation.',
      confirmedDeliverables,
      itemsToClarify,
      awaitingClientDetails,
    },
    validationStats: {
      confirmedCount: confirmed.length,
      unclearCount: unclear.length,
      missingCount: missing.length,
      downgradedCount,
    },
  };
}

export async function analyzeBriefReviewWithAI(
  clientRequestText: string
): Promise<BriefReviewResult> {
  const ai = getAiClient();

  const systemInstruction = `You are a Principal Software Business Analyst reviewing an informal or vague client project request.
Return STRICT JSON matching the schema with 100% evidence truthfulness.

CRITICAL CLASSIFICATION & EVIDENCE RULES:
1. "confirmed": Include ONLY requirements explicitly stated in the client text.
   - "evidence" MUST be an EXACT, VERBATIM substring copied character-for-character from the client request text (no paraphrasing, no ellipses, no capitalization changes).
   - If you cannot point to an exact verbatim sentence or phrase from the client text, do NOT put it in "confirmed".
2. "unclear": Include statements present in the client text that are vague, subjective, buzzword-heavy (e.g. "modern", "fast", "user-friendly", "as soon as possible"), or potentially conflicting.
   - Copy the relevant exact verbatim phrase from the client text into "evidence".
   - Set "confidence" strictly to "Medium" or "Low".
   - Set "riskPriority" to "High", "Medium", or "Low".
3. "missing": Include essential functional, technical, budget, timeline, compliance, or operational details expected for the detected project type that were completely omitted by the client (e.g., for e-commerce: payment gateways, inventory/catalog size, shipping/tax rules, target launch date, budget, admin panel, user accounts).
4. "questions": Generate ONE focused, non-repetitive client clarification question per high-risk/missing gap. Order highest risk priority first ("High", then "Medium", then "Low").
5. "brief":
   - "projectSummary": A concise 2-3 sentence objective summary grounded strictly in what the client actually asked for (flagging pending gaps without inventing unstated decisions).
   - "confirmedDeliverables": Short deliverable phrases strictly derived from the "confirmed" items.
   - "itemsToClarify": Concise list of vague/subjective items needing measurable definition.
   - "awaitingClientDetails": Concise list of missing decisions needed from the client before scoping/execution.`;

  const prompt = `Review the following client request and return the structured JSON review.

--- CLIENT REQUEST START ---
${clientRequestText}
--- CLIENT REQUEST END ---`;

  // Retry once on malformed JSON or invalid schema structure
  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: briefReviewResponseSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('AI provider returned an empty response.');
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('AI provider returned malformed JSON.');
        }
        parsed = JSON.parse(jsonMatch[0]);
      }

      const validated = BriefReviewJsonEnvelopeSchema.parse(parsed);
      return validateAndNormalizeBriefReview(validated, clientRequestText);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isAuthOrConfig = /API_KEY_INVALID|PERMISSION_DENIED|403|401|not configured/i.test(msg);
      if (isAuthOrConfig || attempt === 2) {
        const errorToThrow =
          err instanceof Error
            ? err
            : new Error('Unable to parse valid structured brief analysis from AI provider.');
        if (!isAuthOrConfig) {
          (errorToThrow as Error & { statusCode?: number }).statusCode = 502;
        }
        throw errorToThrow;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Brief review analysis failed after retry.');
}

