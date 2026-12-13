import { GoogleGenAI, Type } from '@google/genai';
import type {
  AnalysisData,
  ClientQuestion,
  Priority,
  ProjectInput,
  QuestionCategory,
  ReadinessAssessment,
} from '../src/types/briefready.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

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
        },
        required: ['statementA', 'statementB', 'conflictExplanation', 'resolutionNeeded'],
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

function computeTransparentReadiness(
  raw: Partial<AnalysisData>,
  confirmedCount: number,
  missingCount: number,
  ambiguousCount: number,
  contradictionCount: number,
  answeredQuestionsCount: number,
  totalQuestionsCount: number
): ReadinessAssessment {
  const aiCriteria = Array.isArray(raw.readinessAssessment?.criteria)
    ? raw.readinessAssessment!.criteria
        .map((c) => ({
          label: String(c?.label ?? 'Completeness'),
          score: Math.max(0, Math.min(Number(c?.maxScore ?? 20), Math.round(Number(c?.score ?? 0)))),
          maxScore: Math.max(5, Math.round(Number(c?.maxScore ?? 20))),
          note: String(c?.note ?? ''),
        }))
        .slice(0, 6)
    : [];

  if (aiCriteria.length >= 3) {
    const totalScore = aiCriteria.reduce((acc, c) => acc + c.score, 0);
    const totalMax = aiCriteria.reduce((acc, c) => acc + c.maxScore, 0);
    const normalized = totalMax > 0 ? Math.max(0, Math.min(100, Math.round((totalScore / totalMax) * 100))) : 0;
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
        `Calculated from ${aiCriteria.length} completeness dimensions based on ${confirmedCount} confirmed items, ${missingCount} gaps, and ${ambiguousCount} ambiguities.`,
      criteria: aiCriteria,
    };
  }

  // Deterministic transparent criteria fallback
  const reqClarity = Math.max(0, Math.min(25, confirmedCount * 4 - ambiguousCount * 2));
  const scopeDef = Math.max(0, Math.min(25, 25 - missingCount * 3));
  const questionResolution =
    totalQuestionsCount > 0 ? Math.round((answeredQuestionsCount / totalQuestionsCount) * 25) : 15;
  const consistency = Math.max(0, 25 - contradictionCount * 8);
  const score = Math.max(5, Math.min(100, reqClarity + scopeDef + questionResolution + consistency));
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
    explanation: `Transparent score derived from confirmed requirement density (${confirmedCount}), unresolved missing details (${missingCount}), ambiguities (${ambiguousCount}), contradictions (${contradictionCount}), and answered client questions (${answeredQuestionsCount}/${totalQuestionsCount}).`,
    criteria: [
      {
        label: 'Requirement Clarity',
        score: reqClarity,
        maxScore: 25,
        note: `${confirmedCount} confirmed vs ${ambiguousCount} ambiguous statements`,
      },
      {
        label: 'Specification Completeness',
        score: scopeDef,
        maxScore: 25,
        note: `${missingCount} critical/high missing details identified`,
      },
      {
        label: 'Clarification Resolution',
        score: questionResolution,
        maxScore: 25,
        note: `${answeredQuestionsCount} of ${totalQuestionsCount} client questions answered`,
      },
      {
        label: 'Internal Consistency',
        score: consistency,
        maxScore: 25,
        note: `${contradictionCount} contradiction(s) detected`,
      },
    ],
  };
}

export function normalizeAnalysisData(raw: unknown, fallbackTitle: string): AnalysisData {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const str = (v: unknown, fb = ''): string => (typeof v === 'string' && v.trim() ? v.trim() : fb);

  const confirmedRequirements = arr<Record<string, unknown>>(obj.confirmedRequirements).map((item, i) => ({
    id: str(item?.id, `cr-${i + 1}`),
    title: str(item?.title, `Requirement ${i + 1}`),
    description: str(item?.description),
    priority: sanitizePriority(item?.priority),
    evidence: str(item?.evidence, 'Explicitly stated in project input'),
  }));

  const missingRequirements = arr<Record<string, unknown>>(obj.missingRequirements).map((item, i) => ({
    id: str(item?.id, `mr-${i + 1}`),
    detail: str(item?.detail),
    reason: str(item?.reason),
    importance: sanitizePriority(item?.importance),
  }));

  const ambiguousRequirements = arr<Record<string, unknown>>(obj.ambiguousRequirements).map((item, i) => ({
    id: str(item?.id, `ar-${i + 1}`),
    statement: str(item?.statement),
    ambiguity: str(item?.ambiguity),
    clarificationNeeded: str(item?.clarificationNeeded),
    priority: sanitizePriority(item?.priority),
  }));

  const contradictions = arr<Record<string, unknown>>(obj.contradictions).map((item, i) => ({
    id: str(item?.id, `ct-${i + 1}`),
    statementA: str(item?.statementA),
    statementB: str(item?.statementB),
    conflictExplanation: str(item?.conflictExplanation),
    resolutionNeeded: str(item?.resolutionNeeded),
  }));

  const assumptions = arr<Record<string, unknown>>(obj.assumptions).map((item, i) => ({
    id: str(item?.id, `as-${i + 1}`),
    assumption: str(item?.assumption),
    rationale: str(item?.rationale),
    riskIfWrong: str(item?.riskIfWrong),
  }));

  const functionalRequirements = arr<Record<string, unknown>>(obj.functionalRequirements).map((item, i) => ({
    id: str(item?.id, `fr-${i + 1}`),
    code: str(item?.code, `FR-${String(i + 1).padStart(2, '0')}`),
    title: str(item?.title, `Functional Requirement ${i + 1}`),
    description: str(item?.description),
    priority: sanitizePriority(item?.priority),
    dependencies: arr<string>(item?.dependencies).map((d) => String(d)),
  }));

  const nonFunctionalRequirements = arr<Record<string, unknown>>(obj.nonFunctionalRequirements).map((item, i) => ({
    id: str(item?.id, `nfr-${i + 1}`),
    category: str(item?.category, 'Reliability'),
    requirement: str(item?.requirement),
    targetMetric: str(item?.targetMetric, 'To be defined with client'),
    priority: sanitizePriority(item?.priority),
  }));

  const userRoles = arr<Record<string, unknown>>(obj.userRoles).map((item, i) => ({
    id: str(item?.id, `ur-${i + 1}`),
    role: str(item?.role, `Role ${i + 1}`),
    responsibilities: str(item?.responsibilities),
    permissions: str(item?.permissions),
  }));

  const technicalRecommendations = arr<Record<string, unknown>>(obj.technicalRecommendations).map((item, i) => ({
    id: str(item?.id, `tr-${i + 1}`),
    layer: str(item?.layer, 'Architecture'),
    recommendation: str(item?.recommendation),
    rationale: str(item?.rationale),
    isRecommendationOnly: true as const,
  }));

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

  const databaseRequirements = arr<Record<string, unknown>>(obj.databaseRequirements).map((item, i) => ({
    id: str(item?.id, `db-${i + 1}`),
    entity: str(item?.entity, `Entity ${i + 1}`),
    attributes: arr<string>(item?.attributes).map((a) => String(a)),
    relationships: str(item?.relationships),
  }));

  const securityRequirements = arr<Record<string, unknown>>(obj.securityRequirements).map((item, i) => ({
    id: str(item?.id, `sec-${i + 1}`),
    area: str(item?.area, 'Data Protection'),
    requirement: str(item?.requirement),
    priority: sanitizePriority(item?.priority),
  }));

  const risks = arr<Record<string, unknown>>(obj.risks).map((item, i) => ({
    id: str(item?.id, `rk-${i + 1}`),
    category: sanitizeRiskCategory(item?.category),
    risk: str(item?.risk),
    impact: sanitizePriority(item?.impact),
    mitigation: str(item?.mitigation),
  }));

  const clientQuestions: ClientQuestion[] = arr<Record<string, unknown>>(obj.clientQuestions).map((item, i) => ({
    id: str(item?.id, `cq-${i + 1}`),
    question: str(item?.question),
    category: sanitizeCategory(item?.category),
    reason: str(item?.reason),
    priority: sanitizePriority(item?.priority),
    answered: Boolean(item?.answered),
    answer: str(item?.answer),
    isCustom: Boolean(item?.isCustom),
  }));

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

  const developmentMilestones = arr<Record<string, unknown>>(obj.developmentMilestones).map((item, i) => ({
    id: str(item?.id, `dm-${i + 1}`),
    phase: str(item?.phase, `Phase ${i + 1}`),
    deliverables: arr<string>(item?.deliverables).map((d) => String(d)),
    dependencies: str(item?.dependencies, 'None'),
    durationEstimate: str(item?.durationEstimate, 'To be estimated after scoping'),
  }));

  const answeredCount = clientQuestions.filter((q) => q.answered && q.answer.trim().length > 0).length;
  const readinessAssessment = computeTransparentReadiness(
    obj as Partial<AnalysisData>,
    confirmedRequirements.length,
    missingRequirements.length,
    ambiguousRequirements.length,
    contradictions.length,
    answeredCount,
    clientQuestions.length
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
    assumptions,
    functionalRequirements,
    nonFunctionalRequirements,
    userRoles,
    technicalRecommendations,
    coreModules,
    userWorkflow,
    databaseRequirements,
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
      ? 'Output Language Rule: Write ALL human-readable prose, titles, descriptions, reasons, questions, mitigations, deliverables, and finalProjectBrief in clear, professional Hindi (Devanagari script). Keep common industry technical terms (e.g., API, JWT, OAuth, PostgreSQL, React, UI/UX, SLA) in clean readable form where appropriate. Keep JSON keys and enum fields (priority, category, risk category, readiness level) in exact English schema values.'
      : language === 'Bilingual'
      ? 'Output Language Rule: Write clear English paired with concise Hindi (Devanagari) summaries for key client-facing fields (executiveSummary, projectOverview, clientQuestions, finalProjectBrief). Keep JSON keys and enum values in exact English schema values.'
      : 'Output Language Rule: Write all prose in crisp, natural, professional English.';

  return `You are a Principal Business Analyst and Software Requirements Engineer for BriefReady.
Your job is to convert unstructured, vague, incomplete, or detailed project requests into rigorous, truthful, structured software requirements documentation.

STRICT ANALYSIS RULES (NON-NEGOTIABLE):
1. Evidence-First Truthfulness: Extract ONLY explicitly stated facts into "confirmedRequirements", quoting or referencing the exact input in "evidence". Never treat assumptions or recommendations as confirmed client decisions.
2. Never Fabricate Missing Decisions: If budget, deadline, team size, tech stack, payment gateway, compliance rules, or hosting were NOT provided by the client, do NOT invent them. Record those gaps in "missingRequirements" and generate targeted questions in "clientQuestions".
3. Separate Missing vs. Ambiguous:
   - "missingRequirements": Necessary details completely absent from the input.
   - "ambiguousRequirements": Statements present in the input that can be interpreted in multiple ways (e.g., "fast", "user-friendly", "modern admin panel", "secure").
4. Contradiction Detection: Check carefully for conflicting statements (e.g., "zero budget / free MVP" paired with "custom native iOS + Android + AI video pipeline in 2 weeks", or "no login required" paired with "personalized user dashboard and saved history"). If contradictions exist, explain them clearly in "contradictions". If none exist, return an empty array [].
5. Assumptions Must Be Isolated: Put reasonable working assumptions in "assumptions" with rationale and riskIfWrong.
6. Technical Recommendations Labelled Clearly: All entries in "technicalRecommendations" MUST set "isRecommendationOnly": true and explain WHY each stack/integration choice fits, rather than claiming the client chose it.
7. Smart Question Discipline: Only ask useful, specific questions in "clientQuestions". If the user already explicitly specified a detail (e.g., already gave budget, timeline, auth method, or tech stack), do NOT ask redundant questions about those already-specified items. Group each question into one of the exact allowed categories: Business Requirements, Design and UI/UX, Technical Requirements, Budget, Timeline, Security, Integrations, Deployment.
8. Short or Ultra-Vague Inputs: If the request is extremely short (e.g., "Build a website for my shop"), keep "confirmedRequirements" strictly limited to what was stated, clearly explain what is missing, score "readinessAssessment" low (e.g., 10-30), and prioritize critical discovery questions.
9. Priority & Dependency Rigor: Assign accurate priority ("Critical", "High", "Medium", "Low") and identify dependencies in functionalRequirements, coreModules, and developmentMilestones.
10. Transparent Readiness Assessment: Score 4 criteria totaling 100 points:
    - Requirement Clarity (max 25)
    - Specification Completeness (max 25)
    - Clarification Resolution (max 25)
    - Internal Consistency (max 25)
    Provide honest, evidence-backed notes and an explanation that this measures specification readiness, not a guarantee of project success.
11. Meaningful Content Only: Do not pad sections with generic filler. Every bullet and row must directly relate to the submitted project.
12. ${langRule}`;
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

    return normalizeAnalysisData(parsed, input.title);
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

  const prompt = `Re-analyze and update the project documentation while preserving the original project request AND incorporating the client's clarification answers below.

CRITICAL RULES FOR RE-ANALYSIS:
1. Preserve all confirmed requirements from the original request.
2. Promote facts explicitly confirmed in the Client Answers into "confirmedRequirements" (citing "Client Answer: <question>" as evidence) and remove resolved items from "missingRequirements" / "ambiguousRequirements".
3. Do NOT convert unanswered questions or unconfirmed guesses into confirmed requirements.
4. Preserve answered questions in "clientQuestions" (keeping their answers) and keep or refine remaining open questions from the unanswered list only if still needed.
5. Update "projectScope", "functionalRequirements", "developmentMilestones", "readinessAssessment", and "finalProjectBrief" to reflect the newly clarified facts.

Original Project Title: ${input.title || previousAnalysis.projectTitle}
Category: ${input.category}
Language: ${input.language}
Industry: ${input.industry || '(Not specified)'}
Target Audience: ${input.targetAudience || '(Not specified)'}
Budget: ${input.budget || '(Not specified)'}
Timeline: ${input.timeline || '(Not specified)'}

--- ORIGINAL PROJECT REQUEST ---
${input.description}
--- END ORIGINAL REQUEST ---

--- CLIENT CLARIFICATION ANSWERS (${answered.length} answered) ---
${
  answered.length > 0
    ? answered.map((q, i) => `${i + 1}. [${q.category}] Q: ${q.question}\n   Client Answer: ${q.answer}`).join('\n')
    : '(No answers provided yet)'
}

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
    const normalized = normalizeAnalysisData(parsed, input.title || previousAnalysis.projectTitle);

    // Ensure answered questions and custom questions from the user are faithfully preserved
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

    const answeredCount = mergedQuestions.filter((q) => q.answered && q.answer.trim()).length;
    normalized.readinessAssessment = computeTransparentReadiness(
      normalized,
      normalized.confirmedRequirements.length,
      normalized.missingRequirements.length,
      normalized.ambiguousRequirements.length,
      normalized.contradictions.length,
      answeredCount,
      mergedQuestions.length
    );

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

  const prompt = `Regenerate and improve ONLY the "${sectionKey}" section of this project analysis.
Keep all truthfulness rules intact: never invent client budget/timeline/decisions, and maintain ${input.language} language output.
${feedback ? `User refinement instruction: ${feedback}` : 'Make this section sharper, clearer, and more actionable based on the project context.'}

Project Title: ${currentAnalysis.projectTitle}
Original Description: ${input.description}
Current Executive Summary: ${currentAnalysis.executiveSummary}
Current Section Value (JSON): ${JSON.stringify((currentAnalysis as unknown as Record<string, unknown>)[sectionKey] ?? '')}

Return a JSON object containing ONLY the key "${sectionKey}" with the improved value matching the schema.`;

  const propSchema = (analysisResponseSchema.properties as Record<string, unknown>)[sectionKey];
  if (!propSchema) {
    throw new Error(`Unsupported section key for regeneration: ${sectionKey}`);
  }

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
