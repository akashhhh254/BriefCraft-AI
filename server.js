// server.ts
import "dotenv/config";
import express from "express";
import rateLimit from "express-rate-limit";
import fs4 from "fs";
import path2 from "path";
import multer from "multer";
import mammoth from "mammoth";
import { extractText as extractPdfText } from "unpdf";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// server/ai.ts
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
var MODEL_NAME = "gemini-4-hydrogen";
var AnalysisJsonEnvelopeSchema = z.object({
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
  readinessAssessment: z.record(z.string(), z.unknown()).optional()
});
var BriefReviewJsonEnvelopeSchema = z.object({
  projectTypeDetected: z.string().min(1),
  confirmed: z.array(
    z.object({
      requirement: z.string(),
      evidence: z.string()
    })
  ),
  unclear: z.array(
    z.object({
      statement: z.string(),
      evidence: z.string(),
      issue: z.string(),
      confidence: z.string(),
      riskPriority: z.string()
    })
  ),
  missing: z.array(
    z.object({
      gap: z.string(),
      reason: z.string()
    })
  ),
  questions: z.array(
    z.object({
      question: z.string(),
      gapRef: z.string(),
      riskPriority: z.string(),
      whyNeeded: z.string()
    })
  ),
  brief: z.object({
    projectSummary: z.string(),
    confirmedDeliverables: z.array(z.string()),
    itemsToClarify: z.array(z.string()),
    awaitingClientDetails: z.array(z.string())
  })
});
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI analysis."
    );
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
var PRIORITY_ENUM = ["Critical", "High", "Medium", "Low"];
var QUESTION_CATEGORY_ENUM = [
  "Business Requirements",
  "Design and UI/UX",
  "Technical Requirements",
  "Budget",
  "Timeline",
  "Security",
  "Integrations",
  "Deployment"
];
var analysisResponseSchema = {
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
          evidence: { type: Type.STRING }
        },
        required: ["title", "description", "priority", "evidence"]
      }
    },
    missingRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          detail: { type: Type.STRING },
          reason: { type: Type.STRING },
          importance: { type: Type.STRING }
        },
        required: ["detail", "reason", "importance"]
      }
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
          priority: { type: Type.STRING }
        },
        required: ["statement", "ambiguity", "clarificationNeeded", "priority"]
      }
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
          suggestedQuestion: { type: Type.STRING }
        },
        required: [
          "statementA",
          "statementB",
          "conflictExplanation",
          "resolutionNeeded",
          "suggestedQuestion"
        ]
      }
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
          decision: { type: Type.STRING }
        },
        required: ["request", "reasonOutsideScope", "impact", "decision"]
      }
    },
    assumptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          assumption: { type: Type.STRING },
          rationale: { type: Type.STRING },
          riskIfWrong: { type: Type.STRING }
        },
        required: ["assumption", "rationale", "riskIfWrong"]
      }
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
          dependencies: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["code", "title", "description", "priority", "dependencies"]
      }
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
          priority: { type: Type.STRING }
        },
        required: ["category", "requirement", "targetMetric", "priority"]
      }
    },
    userRoles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          role: { type: Type.STRING },
          responsibilities: { type: Type.STRING },
          permissions: { type: Type.STRING }
        },
        required: ["role", "responsibilities", "permissions"]
      }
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
          isRecommendationOnly: { type: Type.BOOLEAN }
        },
        required: ["layer", "recommendation", "rationale", "isRecommendationOnly"]
      }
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
          dependencies: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["name", "purpose", "keyFeatures", "dependencies"]
      }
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
          outcome: { type: Type.STRING }
        },
        required: ["stepNumber", "actor", "action", "outcome"]
      }
    },
    databaseRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          entity: { type: Type.STRING },
          attributes: { type: Type.ARRAY, items: { type: Type.STRING } },
          relationships: { type: Type.STRING }
        },
        required: ["entity", "attributes", "relationships"]
      }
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
          payloadSummary: { type: Type.STRING }
        },
        required: ["method", "endpoint", "purpose", "authRequired", "payloadSummary"]
      }
    },
    securityRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          area: { type: Type.STRING },
          requirement: { type: Type.STRING },
          priority: { type: Type.STRING }
        },
        required: ["area", "requirement", "priority"]
      }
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
          mitigation: { type: Type.STRING }
        },
        required: ["category", "risk", "impact", "mitigation"]
      }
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
          priority: { type: Type.STRING }
        },
        required: ["question", "category", "reason", "priority"]
      }
    },
    projectScope: {
      type: Type.OBJECT,
      properties: {
        inScope: { type: Type.ARRAY, items: { type: Type.STRING } },
        outOfScope: { type: Type.ARRAY, items: { type: Type.STRING } },
        toBeConfirmed: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["inScope", "outOfScope", "toBeConfirmed"]
    },
    acceptanceCriteria: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          reqRef: { type: Type.STRING },
          criterion: { type: Type.STRING },
          verificationMethod: { type: Type.STRING }
        },
        required: ["reqRef", "criterion", "verificationMethod"]
      }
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
          durationEstimate: { type: Type.STRING }
        },
        required: ["phase", "deliverables", "dependencies", "durationEstimate"]
      }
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
              note: { type: Type.STRING }
            },
            required: ["label", "score", "maxScore", "note"]
          }
        }
      },
      required: ["score", "level", "explanation", "criteria"]
    }
  },
  required: [
    "projectTitle",
    "executiveSummary",
    "projectOverview",
    "problemStatement",
    "confirmedRequirements",
    "missingRequirements",
    "ambiguousRequirements",
    "contradictions",
    "scopeCreepItems",
    "assumptions",
    "functionalRequirements",
    "nonFunctionalRequirements",
    "userRoles",
    "technicalRecommendations",
    "coreModules",
    "userWorkflow",
    "databaseRequirements",
    "apiRequirements",
    "securityRequirements",
    "risks",
    "clientQuestions",
    "projectScope",
    "acceptanceCriteria",
    "developmentMilestones",
    "finalProjectBrief",
    "recommendedNextSteps",
    "readinessAssessment"
  ]
};
function sanitizePriority(val) {
  const s = String(val ?? "").trim();
  if (PRIORITY_ENUM.includes(s)) return s;
  if (/crit/i.test(s)) return "Critical";
  if (/high/i.test(s)) return "High";
  if (/low/i.test(s)) return "Low";
  return "Medium";
}
function sanitizeCategory(val) {
  const s = String(val ?? "").trim();
  if (QUESTION_CATEGORY_ENUM.includes(s)) return s;
  if (/design|ui|ux/i.test(s)) return "Design and UI/UX";
  if (/tech|arch|stack/i.test(s)) return "Technical Requirements";
  if (/budget|cost|pric/i.test(s)) return "Budget";
  if (/time|sched|dead/i.test(s)) return "Timeline";
  if (/sec|auth|priv/i.test(s)) return "Security";
  if (/integ|api|third/i.test(s)) return "Integrations";
  if (/deploy|host|infra/i.test(s)) return "Deployment";
  return "Business Requirements";
}
function sanitizeRiskCategory(val) {
  const s = String(val ?? "").trim();
  if (s === "Technical" || s === "Business" || s === "Operational" || s === "Delivery") return s;
  if (/tech/i.test(s)) return "Technical";
  if (/bus/i.test(s)) return "Business";
  if (/op/i.test(s)) return "Operational";
  return "Delivery";
}
function sanitizeHttpMethod(val) {
  const m = String(val ?? "").toUpperCase().trim();
  if (m === "GET" || m === "POST" || m === "PUT" || m === "PATCH" || m === "DELETE") return m;
  return "POST";
}
function sanitizeScopeDecision(val) {
  const s = String(val ?? "").trim();
  if (s === "In Scope" || s === "Out of Scope" || s === "Needs Approval") return s;
  if (/out/i.test(s)) return "Out of Scope";
  if (/in/i.test(s)) return "In Scope";
  return "Needs Approval";
}
function computeTransparentReadiness(raw, confirmedCount, missingCount, ambiguousCount, contradictionCount, techCount, hasBudget, hasTimeline) {
  const aiCriteria = Array.isArray(raw.readinessAssessment?.criteria) ? raw.readinessAssessment.criteria.map((c) => {
    const maxScore = Math.max(5, Math.round(Number(c?.maxScore ?? 20)));
    const score2 = Math.max(0, Math.min(maxScore, Math.round(Number(c?.score ?? 0))));
    return {
      label: String(c?.label ?? "Completeness"),
      score: score2,
      maxScore,
      note: String(c?.note ?? "")
    };
  }).slice(0, 6) : [];
  const requiredSixLabels = [
    "Objective Clarity",
    "Requirement Completeness",
    "Scope Clarity",
    "Deadline Clarity",
    "Budget Clarity",
    "Technical Clarity"
  ];
  if (aiCriteria.length >= 6) {
    const totalScore2 = aiCriteria.reduce((acc, c) => acc + c.score, 0);
    const totalMax = aiCriteria.reduce((acc, c) => acc + c.maxScore, 0);
    const normalized = totalMax > 0 ? Math.max(5, Math.min(100, Math.round(totalScore2 / totalMax * 100))) : 0;
    const level2 = normalized >= 80 ? "Development Ready" : normalized >= 60 ? "Ready for Scoping" : normalized >= 35 ? "Needs Clarification" : "Early Concept";
    return {
      score: normalized,
      level: level2,
      explanation: String(raw.readinessAssessment?.explanation ?? "").trim() || `Calculated across 6 specification clarity dimensions (${requiredSixLabels.join(", ")}). Reflects documentation completeness\u2014not a guarantee of project success.`,
      criteria: aiCriteria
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
      label: "Objective Clarity",
      score: objectiveClarity,
      maxScore: 20,
      note: "Derived from stated problem statement, domain, and target users"
    },
    {
      label: "Requirement Completeness",
      score: reqCompleteness,
      maxScore: 20,
      note: `${confirmedCount} verified confirmed items vs ${missingCount} missing gaps`
    },
    {
      label: "Scope Clarity",
      score: scopeClarity,
      maxScore: 20,
      note: `${ambiguousCount} ambiguities and ${contradictionCount} contradictions detected`
    },
    {
      label: "Deadline Clarity",
      score: deadlineClarity,
      maxScore: 15,
      note: hasTimeline ? "Target timeline or launch window specified" : "Not mentioned in the original request"
    },
    {
      label: "Budget Clarity",
      score: budgetClarity,
      maxScore: 15,
      note: hasBudget ? "Budget parameters stated in brief" : "Not mentioned in the original request"
    },
    {
      label: "Technical Clarity",
      score: technicalClarity,
      maxScore: 10,
      note: `${techCount} architecture layers mapped`
    }
  ];
  const totalScore = criteria.reduce((sum, c) => sum + c.score, 0);
  const score = Math.max(5, Math.min(100, totalScore));
  const level = score >= 80 ? "Development Ready" : score >= 60 ? "Ready for Scoping" : score >= 35 ? "Needs Clarification" : "Early Concept";
  return {
    score,
    level,
    explanation: "Transparent 6-dimension specification readiness assessment across Objective Clarity, Requirement Completeness, Scope Clarity, Deadline Clarity, Budget Clarity, and Technical Clarity. Measures brief readiness only\u2014not an objective guarantee of project success.",
    criteria
  };
}
function normalizeAnalysisData(raw, fallbackTitle, sourceCorpus, inputMeta) {
  const obj = typeof raw === "object" && raw !== null ? raw : {};
  const arr = (v) => Array.isArray(v) ? v : [];
  const str = (v, fb = "") => typeof v === "string" && v.trim() ? v.trim() : fb;
  const normalizedCorpus = (sourceCorpus ?? "").trim();
  const hasCorpusForVerification = normalizedCorpus.length > 0;
  const confirmedRequirements = [];
  const downgradedAmbiguous = [];
  arr(obj.confirmedRequirements).forEach((item, i) => {
    const title = str(item?.title, `Requirement ${i + 1}`);
    const description = str(item?.description);
    const rawEvidence = str(item?.evidence);
    const priority = sanitizePriority(item?.priority);
    const isVerified = hasCorpusForVerification ? rawEvidence.length > 0 && normalizedCorpus.includes(rawEvidence) : Boolean(rawEvidence);
    if (!hasCorpusForVerification || isVerified) {
      confirmedRequirements.push({
        id: str(item?.id, `cr-${i + 1}`),
        title,
        description,
        priority,
        evidence: rawEvidence || "Explicitly stated in project input",
        evidenceVerified: true,
        confidence: "High",
        status: item?.status || "Confirmed",
        originalClassification: "Confirmed"
      });
    } else {
      downgradedAmbiguous.push({
        id: str(item?.id, `ar-dg-${i + 1}`),
        statement: `${title}${description ? ` \u2014 ${description}` : ""}`,
        evidence: rawEvidence,
        evidenceVerified: false,
        downgradedFromConfirmed: true,
        confidence: "Low",
        verificationNote: "Downgraded from Confirmed: quoted evidence could not be verified verbatim in the client request.",
        ambiguity: "Quoted source sentence did not match verbatim in the submitted project text.",
        clarificationNeeded: "Confirm with the client whether this requirement is explicitly requested for Phase 1.",
        priority,
        originalClassification: "Unclear"
      });
    }
  });
  const missingRequirements = arr(obj.missingRequirements).map(
    (item, i) => ({
      id: str(item?.id, `mr-${i + 1}`),
      detail: str(item?.detail),
      reason: str(item?.reason, "Not mentioned in the original request."),
      importance: sanitizePriority(item?.importance),
      notMentionedLabel: "Not mentioned in the original request.",
      originalClassification: "Missing"
    })
  );
  const rawAmbiguous = arr(obj.ambiguousRequirements).map(
    (item, i) => {
      const statement = str(item?.statement);
      const rawEvidence = str(item?.evidence);
      const evidenceVerified = hasCorpusForVerification ? rawEvidence.length > 0 && normalizedCorpus.includes(rawEvidence) : false;
      return {
        id: str(item?.id, `ar-${i + 1}`),
        statement,
        evidence: rawEvidence,
        evidenceVerified,
        confidence: evidenceVerified ? "Medium" : "Low",
        ambiguity: str(item?.ambiguity),
        clarificationNeeded: str(item?.clarificationNeeded),
        priority: sanitizePriority(item?.priority),
        originalClassification: "Unclear"
      };
    }
  );
  const ambiguousRequirements = [...downgradedAmbiguous, ...rawAmbiguous];
  const contradictions = arr(obj.contradictions).map((item, i) => ({
    id: str(item?.id, `ct-${i + 1}`),
    statementA: str(item?.statementA),
    statementB: str(item?.statementB),
    conflictExplanation: str(item?.conflictExplanation),
    resolutionNeeded: str(item?.resolutionNeeded),
    suggestedQuestion: str(
      item?.suggestedQuestion,
      str(item?.resolutionNeeded, "Which statement reflects the intended Phase 1 requirement?")
    )
  }));
  const scopeCreepItems = arr(obj.scopeCreepItems).map((item, i) => ({
    id: str(item?.id, `sc-${i + 1}`),
    request: str(item?.request),
    reasonOutsideScope: str(item?.reasonOutsideScope),
    impact: sanitizePriority(item?.impact),
    decision: sanitizeScopeDecision(item?.decision)
  }));
  const assumptions = arr(obj.assumptions).map((item, i) => ({
    id: str(item?.id, `as-${i + 1}`),
    assumption: str(item?.assumption),
    rationale: str(item?.rationale),
    riskIfWrong: str(item?.riskIfWrong)
  }));
  const functionalRequirements = arr(obj.functionalRequirements).map(
    (item, i) => ({
      id: str(item?.id, `fr-${i + 1}`),
      code: str(item?.code, `FR-${String(i + 1).padStart(2, "0")}`),
      title: str(item?.title, `Functional Requirement ${i + 1}`),
      description: str(item?.description),
      priority: sanitizePriority(item?.priority),
      dependencies: arr(item?.dependencies).map((d) => String(d)),
      status: item?.status || "Planned"
    })
  );
  const nonFunctionalRequirements = arr(obj.nonFunctionalRequirements).map(
    (item, i) => ({
      id: str(item?.id, `nfr-${i + 1}`),
      category: str(item?.category, "Reliability"),
      requirement: str(item?.requirement),
      targetMetric: str(item?.targetMetric, "To be defined with client"),
      priority: sanitizePriority(item?.priority)
    })
  );
  const userRoles = arr(obj.userRoles).map((item, i) => ({
    id: str(item?.id, `ur-${i + 1}`),
    role: str(item?.role, `Role ${i + 1}`),
    responsibilities: str(item?.responsibilities),
    permissions: str(item?.permissions)
  }));
  const technicalRecommendations = arr(obj.technicalRecommendations).map(
    (item, i) => ({
      id: str(item?.id, `tr-${i + 1}`),
      layer: str(item?.layer, "Architecture"),
      recommendation: str(item?.recommendation),
      rationale: str(item?.rationale),
      isRecommendationOnly: true
    })
  );
  const coreModules = arr(obj.coreModules).map((item, i) => ({
    id: str(item?.id, `cm-${i + 1}`),
    name: str(item?.name, `Module ${i + 1}`),
    purpose: str(item?.purpose),
    keyFeatures: arr(item?.keyFeatures).map((f) => String(f)),
    dependencies: arr(item?.dependencies).map((d) => String(d))
  }));
  const userWorkflow = arr(obj.userWorkflow).map((item, i) => ({
    id: str(item?.id, `wf-${i + 1}`),
    stepNumber: Number(item?.stepNumber) || i + 1,
    actor: str(item?.actor, "User"),
    action: str(item?.action),
    outcome: str(item?.outcome)
  }));
  const databaseRequirements = arr(obj.databaseRequirements).map(
    (item, i) => ({
      id: str(item?.id, `db-${i + 1}`),
      entity: str(item?.entity, `Entity ${i + 1}`),
      attributes: arr(item?.attributes).map((a) => String(a)),
      relationships: str(item?.relationships)
    })
  );
  const apiRequirements = arr(obj.apiRequirements).map((item, i) => ({
    id: str(item?.id, `api-${i + 1}`),
    method: sanitizeHttpMethod(item?.method),
    endpoint: str(item?.endpoint, `/api/v1/resource-${i + 1}`),
    purpose: str(item?.purpose),
    authRequired: str(item?.authRequired, "Authenticated User"),
    payloadSummary: str(item?.payloadSummary, "JSON request/response")
  }));
  const securityRequirements = arr(obj.securityRequirements).map(
    (item, i) => ({
      id: str(item?.id, `sec-${i + 1}`),
      area: str(item?.area, "Data Protection"),
      requirement: str(item?.requirement),
      priority: sanitizePriority(item?.priority)
    })
  );
  const risks = arr(obj.risks).map((item, i) => ({
    id: str(item?.id, `rk-${i + 1}`),
    category: sanitizeRiskCategory(item?.category),
    risk: str(item?.risk),
    impact: sanitizePriority(item?.impact),
    mitigation: str(item?.mitigation)
  }));
  const clientQuestions = arr(obj.clientQuestions).map(
    (item, i) => ({
      id: str(item?.id, `cq-${i + 1}`),
      question: str(item?.question),
      category: sanitizeCategory(item?.category),
      reason: str(item?.reason),
      priority: sanitizePriority(item?.priority),
      answered: Boolean(item?.answered),
      answer: str(item?.answer),
      isCustom: Boolean(item?.isCustom)
    })
  );
  const scopeObj = typeof obj.projectScope === "object" && obj.projectScope !== null ? obj.projectScope : {};
  const projectScope = {
    inScope: arr(scopeObj.inScope).map((s) => String(s)),
    outOfScope: arr(scopeObj.outOfScope).map((s) => String(s)),
    toBeConfirmed: arr(scopeObj.toBeConfirmed).map((s) => String(s))
  };
  const acceptanceCriteria = arr(obj.acceptanceCriteria).map((item, i) => ({
    id: str(item?.id, `ac-${i + 1}`),
    reqRef: str(item?.reqRef, `FR-${String(i + 1).padStart(2, "0")}`),
    criterion: str(item?.criterion),
    verificationMethod: str(item?.verificationMethod)
  }));
  const developmentMilestones = arr(obj.developmentMilestones).map(
    (item, i) => ({
      id: str(item?.id, `dm-${i + 1}`),
      phase: str(item?.phase, `Phase ${i + 1}`),
      deliverables: arr(item?.deliverables).map((d) => String(d)),
      dependencies: str(item?.dependencies, "None"),
      durationEstimate: str(item?.durationEstimate, "To be estimated after scoping"),
      status: item?.status || "Planned"
    })
  );
  const hasBudget = Boolean(inputMeta?.budget?.trim()) || /\b(\$|usd|inr|rs\.?|budget|cost)\b/i.test(normalizedCorpus);
  const hasTimeline = Boolean(inputMeta?.timeline?.trim()) || /\b(week|month|day|deadline|launch by|q[1-4])\b/i.test(normalizedCorpus);
  const readinessAssessment = computeTransparentReadiness(
    obj,
    confirmedRequirements.length,
    missingRequirements.length,
    ambiguousRequirements.length,
    contradictions.length,
    technicalRecommendations.length,
    hasBudget,
    hasTimeline
  );
  return {
    projectTitle: str(obj.projectTitle, fallbackTitle || "Untitled Project Brief"),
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
    recommendedNextSteps: arr(obj.recommendedNextSteps).map((s) => String(s)),
    readinessAssessment
  };
}
function buildSystemInstruction(language) {
  const langRule = language === "Hindi" ? "Output Language Rule: Write ALL human-readable prose, titles, descriptions, reasons, questions, mitigations, deliverables, and finalProjectBrief in clear, professional Hindi (Devanagari script). Keep industry technical terms (API, JWT, REST, SQL, UI/UX) readable. Keep JSON keys and enum fields in exact English schema values." : language === "Hinglish" || language === "Bilingual" ? "Output Language Rule: Write natural, clear Hinglish / Bilingual output (conversational English mixed with clear Hindi/Devanagari or Roman Hindi explanations where helpful for Indian stakeholders, keeping technical terms sharp and unambiguous). Keep JSON keys and enum values in exact English schema values." : "Output Language Rule: Write all prose in crisp, natural, professional English.";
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
async function callGeminiWithRetry(fn, maxAttempts = 3) {
  let lastError;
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
async function analyzeProjectWithAI(input) {
  const ai = getAiClient();
  const prompt = `Analyze the following project request and generate the complete structured requirements analysis JSON.

Project Title (user-supplied): ${input.title || "(Not specified)"}
Project Category: ${input.category || "(Not specified)"}
Project Template Context: ${input.templatePreset || "Standard"}
Preferred Analysis Language: ${input.language}
Industry: ${input.industry || "(Not specified)"}
Target Audience: ${input.targetAudience || "(Not specified)"}
Budget (if provided): ${input.budget || "(Not specified \u2014 do NOT invent)"}
Timeline (if provided): ${input.timeline || "(Not specified \u2014 do NOT invent)"}
Additional Context: ${input.additionalContext || "(None)"}

--- ORIGINAL PROJECT REQUEST ---
${input.description}
--- END PROJECT REQUEST ---`;
  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(input.language),
        responseMimeType: "application/json",
        responseSchema: analysisResponseSchema
      }
    });
    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      throw new Error("AI returned an empty response. Please try again.");
    }
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("AI returned malformed JSON that could not be parsed.");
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
      input.industry
    ].filter(Boolean).join("\n");
    return normalizeAnalysisData(validated, input.title, sourceCorpus, input);
  });
}
async function reanalyzeWithAnswersAI(input, previousAnalysis, questions) {
  const ai = getAiClient();
  const answered = questions.filter((q) => q.answered && q.answer.trim().length > 0);
  const unanswered = questions.filter((q) => !q.answered || q.answer.trim().length === 0);
  const answersText = answered.map((q, i) => `${i + 1}. [${q.category}] Q: ${q.question}
   Client Answer: ${q.answer}`).join("\n");
  const prompt = `Re-analyze and update the project documentation while preserving the original project request AND incorporating the client's clarification answers below.

Original Project Title: ${input.title || previousAnalysis.projectTitle}
Category: ${input.category}
Language: ${input.language}

--- ORIGINAL PROJECT REQUEST ---
${input.description}
--- END ORIGINAL REQUEST ---

--- CLIENT CLARIFICATION ANSWERS (${answered.length} answered) ---
${answered.length > 0 ? answersText : "(No answers provided yet)"}

--- REMAINING UNANSWERED QUESTIONS (${unanswered.length}) ---
${unanswered.length > 0 ? unanswered.map((q, i) => `${i + 1}. [${q.category}] ${q.question}`).join("\n") : "(None)"}`;
  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(input.language),
        responseMimeType: "application/json",
        responseSchema: analysisResponseSchema
      }
    });
    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      throw new Error("AI returned an empty response during re-analysis.");
    }
    const parsed = JSON.parse(rawText);
    const validated = AnalysisJsonEnvelopeSchema.parse(parsed);
    const sourceCorpus = [
      input.description,
      input.budget,
      input.timeline,
      input.additionalContext,
      answered.map((q) => q.answer).join("\n")
    ].filter(Boolean).join("\n");
    const normalized = normalizeAnalysisData(
      validated,
      input.title || previousAnalysis.projectTitle,
      sourceCorpus,
      {
        ...input,
        budget: input.budget || answered.find((q) => q.category === "Budget")?.answer || void 0,
        timeline: input.timeline || answered.find((q) => q.category === "Timeline")?.answer || void 0
      }
    );
    const mergedQuestions = [];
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
async function regenerateSectionAI(input, currentAnalysis, sectionKey, feedback) {
  const ai = getAiClient();
  const propSchema = analysisResponseSchema.properties[sectionKey];
  if (!propSchema) {
    throw new Error(`Unsupported section key for regeneration: ${sectionKey}`);
  }
  const prompt = `Regenerate and improve ONLY the "${sectionKey}" section of this project analysis.
${feedback ? `User refinement instruction: ${feedback}` : "Make this section sharper, clearer, and more actionable."}

Project Title: ${currentAnalysis.projectTitle}
Original Description: ${input.description}
Current Executive Summary: ${currentAnalysis.executiveSummary}
Current Section Value (JSON): ${JSON.stringify(currentAnalysis[sectionKey] ?? "")}

Return a JSON object containing ONLY the key "${sectionKey}".`;
  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: buildSystemInstruction(input.language),
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            [sectionKey]: propSchema
          },
          required: [sectionKey]
        }
      }
    });
    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      throw new Error("AI returned an empty response while regenerating section.");
    }
    const parsed = JSON.parse(rawText);
    const normalizedFull = normalizeAnalysisData(
      { ...currentAnalysis, [sectionKey]: parsed[sectionKey] },
      currentAnalysis.projectTitle
    );
    return {
      [sectionKey]: normalizedFull[sectionKey]
    };
  });
}
async function analystChatAI(params) {
  const ai = getAiClient();
  const { input, analysis, history, question } = params;
  const recentTurns = history.slice(-8).map((m) => `${m.role === "user" ? "User" : "AI Business Analyst"}: ${m.content}`).join("\n\n");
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
    developmentMilestones: analysis.developmentMilestones
  })}

${recentTurns ? `CONVERSATION SO FAR:
${recentTurns}

` : ""}USER QUESTION:
${question}`;
  return callGeminiWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction
      }
    });
    const text = (response.text ?? "").trim();
    if (!text) throw new Error("AI Business Analyst returned an empty response.");
    return text;
  });
}
var briefReviewResponseSchema = {
  type: Type.OBJECT,
  properties: {
    projectTypeDetected: { type: Type.STRING },
    confirmed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          requirement: { type: Type.STRING },
          evidence: { type: Type.STRING }
        },
        required: ["requirement", "evidence"]
      }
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
          riskPriority: { type: Type.STRING }
        },
        required: ["statement", "evidence", "issue", "confidence", "riskPriority"]
      }
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          gap: { type: Type.STRING },
          reason: { type: Type.STRING }
        },
        required: ["gap", "reason"]
      }
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          gapRef: { type: Type.STRING },
          riskPriority: { type: Type.STRING },
          whyNeeded: { type: Type.STRING }
        },
        required: ["question", "gapRef", "riskPriority", "whyNeeded"]
      }
    },
    brief: {
      type: Type.OBJECT,
      properties: {
        projectSummary: { type: Type.STRING },
        confirmedDeliverables: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        itemsToClarify: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        awaitingClientDetails: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
      required: [
        "projectSummary",
        "confirmedDeliverables",
        "itemsToClarify",
        "awaitingClientDetails"
      ]
    }
  },
  required: ["projectTypeDetected", "confirmed", "unclear", "missing", "questions", "brief"]
};
function sanitizeRiskPriority(val) {
  const s = String(val ?? "").trim();
  if (/^high$/i.test(s)) return "High";
  if (/^low$/i.test(s)) return "Low";
  return "Medium";
}
function sanitizeUnclearConfidence(val) {
  const s = String(val ?? "").trim();
  if (/^low$/i.test(s)) return "Low";
  return "Medium";
}
function riskRank(priority) {
  if (priority === "High") return 0;
  if (priority === "Medium") return 1;
  return 2;
}
function validateAndNormalizeBriefReview(raw, originalClientText) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Invalid JSON structure: expected a root object.");
  }
  const obj = raw;
  if (!Array.isArray(obj.confirmed) || !Array.isArray(obj.unclear) || !Array.isArray(obj.missing) || !Array.isArray(obj.questions) || typeof obj.brief !== "object" || obj.brief === null) {
    throw new Error(
      "Invalid JSON structure: missing required arrays (confirmed, unclear, missing, questions) or brief object."
    );
  }
  const str = (v, fb = "") => typeof v === "string" ? v.trim() : fb;
  const confirmed = [];
  const unclear = [];
  let downgradedCount = 0;
  obj.confirmed.forEach((item, idx) => {
    const requirement = str(item?.requirement);
    if (!requirement) return;
    const rawEvidence = str(item?.evidence);
    const isVerbatim = rawEvidence.length > 0 && originalClientText.includes(rawEvidence);
    if (isVerbatim) {
      confirmed.push({
        id: `conf-${idx + 1}`,
        requirement,
        evidence: rawEvidence,
        confidence: "High",
        evidenceVerified: true
      });
    } else {
      downgradedCount += 1;
      unclear.push({
        id: `unc-dg-${idx + 1}`,
        statement: requirement,
        evidence: rawEvidence,
        evidenceVerified: false,
        issue: "Quoted evidence could not be verified verbatim against the original client text.",
        confidence: "Low",
        riskPriority: "Medium",
        downgradedFromConfirmed: true,
        verificationNote: "Downgraded from Confirmed: quoted evidence was not found verbatim in the client request."
      });
    }
  });
  obj.unclear.forEach((item, idx) => {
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
        "Mentioned in client request, but lacks concrete, measurable acceptance criteria."
      ),
      confidence: sanitizeUnclearConfidence(item?.confidence),
      riskPriority: sanitizeRiskPriority(item?.riskPriority)
    });
  });
  const missing = obj.missing.map((item, idx) => ({
    id: `mis-${idx + 1}`,
    gap: str(item?.gap),
    reason: str(item?.reason, "Essential project detail omitted from the client request."),
    priority: "High"
  })).filter((m) => m.gap.length > 0);
  const seenQuestions = /* @__PURE__ */ new Set();
  const questions = obj.questions.map((item, idx) => ({
    id: `q-${idx + 1}`,
    question: str(item?.question),
    gapRef: str(item?.gapRef, "Clarification Gap"),
    riskPriority: sanitizeRiskPriority(item?.riskPriority),
    whyNeeded: str(item?.whyNeeded, "Needed to prevent scope ambiguity and rework.")
  })).filter((q) => {
    if (!q.question) return false;
    const key = q.question.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (seenQuestions.has(key)) return false;
    seenQuestions.add(key);
    return true;
  }).sort((a, b) => riskRank(a.riskPriority) - riskRank(b.riskPriority));
  const briefObj = obj.brief;
  const toStringList = (v) => Array.isArray(v) ? v.map((x) => String(x ?? "").trim()).filter(Boolean) : [];
  const rawDeliverables = toStringList(briefObj.confirmedDeliverables);
  const deliverableTexts = rawDeliverables.length > 0 ? rawDeliverables : confirmed.map((c) => c.requirement);
  const confirmedDeliverables = deliverableTexts.map((text, idx) => ({
    id: `deliv-${idx + 1}`,
    text,
    checked: false
  }));
  const rawClarify = toStringList(briefObj.itemsToClarify);
  const itemsToClarify = rawClarify.length > 0 ? rawClarify : unclear.map((u) => `${u.statement} \u2014 ${u.issue}`);
  const rawAwaiting = toStringList(briefObj.awaitingClientDetails);
  const awaitingClientDetails = rawAwaiting.length > 0 ? rawAwaiting : missing.map((m) => m.gap);
  return {
    clientText: originalClientText,
    projectTypeDetected: str(obj.projectTypeDetected, "Software Project"),
    confirmed,
    unclear,
    missing,
    questions,
    brief: {
      projectSummary: str(briefObj.projectSummary) || "Client request reviewed. Confirmed requirements are listed below alongside open items awaiting client confirmation.",
      confirmedDeliverables,
      itemsToClarify,
      awaitingClientDetails
    },
    validationStats: {
      confirmedCount: confirmed.length,
      unclearCount: unclear.length,
      missingCount: missing.length,
      downgradedCount
    }
  };
}
async function analyzeBriefReviewWithAI(clientRequestText) {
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
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: briefReviewResponseSchema
        }
      });
      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        throw new Error("AI provider returned an empty response.");
      }
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error("AI provider returned malformed JSON.");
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
        const errorToThrow = err instanceof Error ? err : new Error("Unable to parse valid structured brief analysis from AI provider.");
        if (!isAuthOrConfig) {
          errorToThrow.statusCode = 502;
        }
        throw errorToThrow;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Brief review analysis failed after retry.");
}

// server/storage.ts
import fs from "fs";
import path from "path";
var DATA_DIR = path.resolve(process.cwd(), "data");
var PROJECTS_FILE = path.join(DATA_DIR, "projects.json");
function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PROJECTS_FILE)) {
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify([], null, 2), "utf8");
  }
}
function readAllProjects() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(PROJECTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function writeAllProjects(projects) {
  ensureStorage();
  const tmpFile = `${PROJECTS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(projects, null, 2), "utf8");
  fs.renameSync(tmpFile, PROJECTS_FILE);
}
function getProjectById(id) {
  return readAllProjects().find((p) => p.id === id);
}
function upsertProject(record) {
  const all = readAllProjects();
  const idx = all.findIndex((p) => p.id === record.id);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const updated = {
    ...record,
    createdAt: record.createdAt || now,
    updatedAt: now
  };
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.unshift(updated);
  }
  writeAllProjects(all);
  return updated;
}
function deleteProjectById(id) {
  const all = readAllProjects();
  const filtered = all.filter((p) => p.id !== id);
  if (filtered.length === all.length) return false;
  writeAllProjects(filtered);
  return true;
}
function getProjectByShareToken(token) {
  if (!token) return void 0;
  return readAllProjects().find((p) => p.shareEnabled && p.shareToken === token);
}

// server/exportPdf.ts
import fs3 from "fs";
import { chromium } from "playwright-core";
import PDFDocument from "pdfkit";

// server/reportHtml.ts
import fs2 from "fs";

// src/types/briefready.ts
var DEFAULT_SECTION_ORDER = [
  "executiveSummary",
  "projectOverview",
  "confirmedRequirements",
  "missingRequirements",
  "ambiguousRequirements",
  "assumptions",
  "functionalRequirements",
  "nonFunctionalRequirements",
  "technicalRecommendations",
  "userRoles",
  "coreModules",
  "databaseRequirements",
  "apiRequirements",
  "securityRequirements",
  "risks",
  "clientQuestions",
  "projectScope",
  "acceptanceCriteria",
  "developmentMilestones",
  "finalProjectBrief"
];
var SECTION_LABELS = {
  executiveSummary: "01. Executive Summary",
  projectOverview: "02. Project Overview",
  confirmedRequirements: "03. Confirmed Requirements",
  missingRequirements: "04. Missing Requirements",
  ambiguousRequirements: "05. Ambiguous Requirements",
  assumptions: "06. Assumptions",
  functionalRequirements: "07. Functional Requirements",
  nonFunctionalRequirements: "08. Non-Functional Requirements",
  technicalRecommendations: "09. Technical Recommendations",
  userRoles: "10. User Roles",
  coreModules: "11. Modules",
  databaseRequirements: "12. Database Requirements",
  apiRequirements: "13. API Requirements",
  securityRequirements: "14. Security Requirements",
  risks: "15. Risks",
  clientQuestions: "16. Client Questions",
  projectScope: "17. Project Scope",
  acceptanceCriteria: "18. Acceptance Criteria",
  developmentMilestones: "19. Development Milestones",
  finalProjectBrief: "20. Final Brief"
};
var CLIENT_REPORT_SECTIONS = [
  "executiveSummary",
  "projectOverview",
  "confirmedRequirements",
  "missingRequirements",
  "ambiguousRequirements",
  "assumptions",
  "projectScope",
  "clientQuestions",
  "developmentMilestones",
  "finalProjectBrief"
];
var DEVELOPER_REPORT_SECTIONS = [
  "executiveSummary",
  "technicalRecommendations",
  "functionalRequirements",
  "nonFunctionalRequirements",
  "userRoles",
  "coreModules",
  "databaseRequirements",
  "apiRequirements",
  "securityRequirements",
  "acceptanceCriteria",
  "developmentMilestones",
  "risks"
];
var CHECKLIST_REPORT_SECTIONS = [
  "confirmedRequirements",
  "ambiguousRequirements",
  "missingRequirements",
  "functionalRequirements",
  "acceptanceCriteria",
  "projectScope"
];
var CLARIFICATION_REPORT_SECTIONS = [
  "executiveSummary",
  "missingRequirements",
  "ambiguousRequirements",
  "assumptions",
  "clientQuestions",
  "projectScope"
];
var REPORT_TYPE_META = {
  client: {
    label: "Client Project Brief",
    shortLabel: "Client Brief",
    description: "Executive summary, confirmed scope, missing gaps, questions, and launch roadmap."
  },
  developer: {
    label: "Developer Technical Brief",
    shortLabel: "Developer Brief",
    description: "Architecture recommendations, modules, database entities, APIs, and security specs."
  },
  full: {
    label: "Complete AI Analysis Report",
    shortLabel: "Full Report",
    description: "All 20 requirement, architecture, risk, scope, and brief sections combined."
  },
  checklist: {
    label: "Requirement Checklist",
    shortLabel: "Checklist",
    description: "Confirmed vs unclear vs missing checklist with functional items and acceptance criteria."
  },
  clarification: {
    label: "Client Clarification Report",
    shortLabel: "Clarification",
    description: "Focused stakeholder pack listing gaps, ambiguities, assumptions, and open questions."
  }
};
function getOrderedSectionsForReport(reportType, customizations) {
  const sectionPool = reportType === "developer" ? DEVELOPER_REPORT_SECTIONS : reportType === "full" ? DEFAULT_SECTION_ORDER : reportType === "checklist" ? CHECKLIST_REPORT_SECTIONS : reportType === "clarification" ? CLARIFICATION_REPORT_SECTIONS : CLIENT_REPORT_SECTIONS;
  const allowed = new Set(sectionPool);
  const hidden = new Set(customizations?.hiddenSections ?? []);
  const baseOrder = customizations?.sectionOrder && customizations.sectionOrder.length > 0 ? customizations.sectionOrder : DEFAULT_SECTION_ORDER;
  const ordered = baseOrder.filter((k) => allowed.has(k) && !hidden.has(k));
  for (const reqKey of allowed) {
    if (!ordered.includes(reqKey) && !hidden.has(reqKey)) ordered.push(reqKey);
  }
  return ordered;
}

// server/reportHtml.ts
function esc(val) {
  return String(val ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function getFontFacesCss() {
  const regularPath = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf";
  const boldPath = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf";
  const parts = [];
  if (fs2.existsSync(regularPath)) {
    const b64 = fs2.readFileSync(regularPath).toString("base64");
    parts.push(`
      @font-face {
        font-family: 'NotoDevanagariLocal';
        src: url('data:font/ttf;base64,${b64}') format('truetype');
        font-weight: 400;
        font-style: normal;
      }
    `);
  }
  if (fs2.existsSync(boldPath)) {
    const b64 = fs2.readFileSync(boldPath).toString("base64");
    parts.push(`
      @font-face {
        font-family: 'NotoDevanagariLocal';
        src: url('data:font/ttf;base64,${b64}') format('truetype');
        font-weight: 700;
        font-style: normal;
      }
    `);
  }
  return parts.join("\n");
}
function getTemplateTheme(template) {
  if (template === "corporate") {
    return {
      accent: "#1e3a8a",
      accentSoft: "#eff6ff",
      tableHeaderBg: "#1e3a8a",
      tableHeaderText: "#ffffff",
      headingBorder: "#1e3a8a",
      kickerColor: "#4338ca"
    };
  }
  if (template === "developer") {
    return {
      accent: "#0f172a",
      accentSoft: "#f1f5f9",
      tableHeaderBg: "#0f172a",
      tableHeaderText: "#ffffff",
      headingBorder: "#334155",
      kickerColor: "#2563eb"
    };
  }
  return {
    accent: "#0f172a",
    accentSoft: "#f8fafc",
    tableHeaderBg: "#f1f5f9",
    tableHeaderText: "#0f172a",
    headingBorder: "#cbd5e1",
    kickerColor: "#2563eb"
  };
}
function buildReportHtml(params) {
  const {
    input,
    analysis,
    reportType,
    customizations,
    includeCoverPage = true,
    includeToc = true
  } = params;
  const template = customizations?.template || (reportType === "developer" ? "developer" : "minimal");
  const theme = getTemplateTheme(template);
  const orderedSections = getOrderedSectionsForReport(reportType, customizations);
  const docTitle = customizations?.reportTitleOverride?.trim() || analysis.projectTitle || input.title;
  const reportLabel = REPORT_TYPE_META[reportType]?.label || "Client-Ready Project Brief";
  const versionLabel = customizations?.versionLabel?.trim() || "v1.0";
  const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  const headingFor = (key, idx) => {
    const custom = customizations?.sectionHeadingOverrides?.[key]?.trim();
    const base = custom || SECTION_LABELS[key] || key;
    return `${String(idx + 1).padStart(2, "0")}. ${base.replace(/^\d+\.\s+/, "")}`;
  };
  const noteFor = (key) => {
    const note = customizations?.customNotes?.[key]?.trim();
    if (!note) return "";
    return `<div class="note-box"><strong>Author Note:</strong> ${esc(note)}</div>`;
  };
  const renderPriorityBadge = (p) => {
    const cls = p === "Critical" ? "badge-critical" : p === "High" ? "badge-high" : p === "Low" ? "badge-low" : "badge-medium";
    return `<span class="badge ${cls}">${esc(p)}</span>`;
  };
  const renderSectionBody = (key) => {
    switch (key) {
      case "executiveSummary":
        return `
          <p class="prose">${esc(analysis.executiveSummary || "No executive summary provided.")}</p>
          <div class="readiness-box avoid-break">
            <div class="readiness-header">
              <span>Specification Readiness: <strong>${analysis.readinessAssessment.score}/100</strong> (${esc(analysis.readinessAssessment.level)})</span>
            </div>
            <p class="muted">${esc(analysis.readinessAssessment.explanation)}</p>
          </div>
        `;
      case "projectOverview":
        return `
          <p class="prose">${esc(analysis.projectOverview)}</p>
          ${analysis.problemStatement ? `<h3 class="subheading">Problem Statement</h3><p class="prose">${esc(analysis.problemStatement)}</p>` : ""}
          ${input.targetAudience || input.budget || input.timeline || input.industry ? `<table>
                  <thead><tr><th>Project Parameter</th><th>Client-Provided Value</th></tr></thead>
                  <tbody>
                    ${input.industry ? `<tr><td>Industry</td><td>${esc(input.industry)}</td></tr>` : ""}
                    ${input.targetAudience ? `<tr><td>Target Audience</td><td>${esc(input.targetAudience)}</td></tr>` : ""}
                    ${input.budget ? `<tr><td>Budget</td><td>${esc(input.budget)}</td></tr>` : ""}
                    ${input.timeline ? `<tr><td>Timeline</td><td>${esc(input.timeline)}</td></tr>` : ""}
                  </tbody>
                </table>` : ""}
        `;
      case "confirmedRequirements":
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
              ${analysis.confirmedRequirements.map(
          (r) => `<tr>
                    <td><strong>${esc(r.title)}</strong></td>
                    <td>${esc(r.description)}</td>
                    <td>${renderPriorityBadge(r.priority)}</td>
                    <td class="muted">${esc(r.evidence)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "missingRequirements":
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
              ${analysis.missingRequirements.map(
          (m) => `<tr>
                    <td><strong>${esc(m.detail)}</strong></td>
                    <td>${esc(m.reason)}</td>
                    <td>${renderPriorityBadge(m.importance)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "ambiguousRequirements":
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
              ${analysis.ambiguousRequirements.map(
          (a) => `<tr>
                    <td>${esc(a.statement)}</td>
                    <td>${esc(a.ambiguity)}</td>
                    <td>${esc(a.clarificationNeeded)}</td>
                    <td>${renderPriorityBadge(a.priority)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "assumptions":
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
              ${analysis.assumptions.map(
          (a) => `<tr>
                    <td><strong>${esc(a.assumption)}</strong></td>
                    <td>${esc(a.rationale)}</td>
                    <td>${esc(a.riskIfWrong)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "functionalRequirements":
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
              ${analysis.functionalRequirements.map(
          (f) => `<tr>
                    <td class="mono">${esc(f.code)}</td>
                    <td><strong>${esc(f.title)}</strong></td>
                    <td>${esc(f.description)}</td>
                    <td>${renderPriorityBadge(f.priority)}</td>
                    <td class="muted">${esc(f.dependencies.join(", ") || "None")}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "nonFunctionalRequirements":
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
              ${analysis.nonFunctionalRequirements.map(
          (n) => `<tr>
                    <td><strong>${esc(n.category)}</strong></td>
                    <td>${esc(n.requirement)}</td>
                    <td class="muted">${esc(n.targetMetric)}</td>
                    <td>${renderPriorityBadge(n.priority)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "technicalRecommendations":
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
              ${analysis.technicalRecommendations.map(
          (t) => `<tr>
                    <td><strong>${esc(t.layer)}</strong></td>
                    <td>${esc(t.recommendation)}</td>
                    <td>${esc(t.rationale)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "userRoles":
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
              ${analysis.userRoles.map(
          (u) => `<tr>
                    <td><strong>${esc(u.role)}</strong></td>
                    <td>${esc(u.responsibilities)}</td>
                    <td>${esc(u.permissions)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "coreModules":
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
              ${analysis.coreModules.map(
          (m) => `<tr>
                    <td><strong>${esc(m.name)}</strong></td>
                    <td>${esc(m.purpose)}</td>
                    <td>${esc(m.keyFeatures.join("; "))}</td>
                    <td class="muted">${esc(m.dependencies.join(", ") || "None")}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "databaseRequirements":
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
              ${analysis.databaseRequirements.map(
          (d) => `<tr>
                    <td><strong>${esc(d.entity)}</strong></td>
                    <td class="mono">${esc(d.attributes.join(", "))}</td>
                    <td>${esc(d.relationships)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "apiRequirements":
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
              ${analysis.apiRequirements.map(
          (api) => `<tr>
                    <td class="mono"><strong>${esc(api.method)}</strong></td>
                    <td class="mono">${esc(api.endpoint)}</td>
                    <td>${esc(api.purpose)}</td>
                    <td class="muted">${esc(api.authRequired)}</td>
                    <td class="muted">${esc(api.payloadSummary)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "securityRequirements":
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
              ${analysis.securityRequirements.map(
          (s) => `<tr>
                    <td><strong>${esc(s.area)}</strong></td>
                    <td>${esc(s.requirement)}</td>
                    <td>${renderPriorityBadge(s.priority)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "risks":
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
              ${analysis.risks.map(
          (r) => `<tr>
                    <td><strong>${esc(r.category)}</strong></td>
                    <td>${esc(r.risk)}</td>
                    <td>${renderPriorityBadge(r.impact)}</td>
                    <td>${esc(r.mitigation)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "clientQuestions":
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
              ${analysis.clientQuestions.map(
          (q) => `<tr>
                    <td>${esc(q.category)}</td>
                    <td><strong>${esc(q.question)}</strong><div class="muted" style="margin-top:4px;font-size:10px;">Why ask: ${esc(q.reason)}</div></td>
                    <td>${renderPriorityBadge(q.priority)}</td>
                    <td>${q.answered && q.answer ? esc(q.answer) : '<span class="muted">Pending client response</span>'}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "projectScope":
        return `
          <div class="scope-grid">
            <div class="scope-col avoid-break">
              <h3 class="subheading">In Scope</h3>
              <ul>${analysis.projectScope.inScope.map((i) => `<li>${esc(i)}</li>`).join("") || '<li class="muted">None defined</li>'}</ul>
            </div>
            <div class="scope-col avoid-break">
              <h3 class="subheading">Out of Scope</h3>
              <ul>${analysis.projectScope.outOfScope.map((i) => `<li>${esc(i)}</li>`).join("") || '<li class="muted">None defined</li>'}</ul>
            </div>
            <div class="scope-col avoid-break">
              <h3 class="subheading">To Be Confirmed</h3>
              <ul>${analysis.projectScope.toBeConfirmed.map((i) => `<li>${esc(i)}</li>`).join("") || '<li class="muted">None pending</li>'}</ul>
            </div>
          </div>
        `;
      case "acceptanceCriteria":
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
              ${analysis.acceptanceCriteria.map(
          (a) => `<tr>
                    <td class="mono">${esc(a.reqRef)}</td>
                    <td>${esc(a.criterion)}</td>
                    <td>${esc(a.verificationMethod)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "developmentMilestones":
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
              ${analysis.developmentMilestones.map(
          (m) => `<tr>
                    <td><strong>${esc(m.phase)}</strong></td>
                    <td>${esc(m.deliverables.join("; "))}</td>
                    <td class="muted">${esc(m.dependencies)}</td>
                    <td class="muted">${esc(m.durationEstimate)}</td>
                  </tr>`
        ).join("")}
            </tbody>
          </table>
        `;
      case "finalProjectBrief":
        return `
          <div class="brief-panel">
            ${esc(analysis.finalProjectBrief).split(/\n{2,}/).map((p) => `<p class="prose">${p.replace(/\n/g, "<br/>")}</p>`).join("")}
          </div>
          ${analysis.recommendedNextSteps.length > 0 ? `<h3 class="subheading" style="margin-top:14px;">Recommended Next Steps</h3>
                 <ul>${analysis.recommendedNextSteps.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
        `;
      default:
        return "";
    }
  };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(docTitle)} \u2014 BriefReady</title>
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
  ${includeCoverPage ? `<div class="cover-page">
          <div class="brand-mark">BriefReady</div>
          <div>
            <div class="doc-kicker">${esc(reportLabel)}</div>
            <h1 class="cover-title">${esc(docTitle)}</h1>
            <p class="cover-subtitle">${esc(analysis.executiveSummary.slice(0, 260))}${analysis.executiveSummary.length > 260 ? "..." : ""}</p>
            <table class="cover-meta">
              <tr><td class="label">Document Type</td><td>${esc(reportLabel)}</td></tr>
              <tr><td class="label">Template</td><td>${esc(template === "corporate" ? "Corporate Business" : template === "developer" ? "Developer Technical" : "Minimal Professional")}</td></tr>
              <tr><td class="label">Category</td><td>${esc(input.category || "Software Project")}</td></tr>
              <tr><td class="label">Language</td><td>${esc(input.language)}</td></tr>
              ${customizations?.clientName ? `<tr><td class="label">Prepared For</td><td>${esc(customizations.clientName)}</td></tr>` : ""}
              ${customizations?.authorName ? `<tr><td class="label">Prepared By</td><td>${esc(customizations.authorName)}</td></tr>` : ""}
              <tr><td class="label">Version</td><td>${esc(versionLabel)}</td></tr>
              <tr><td class="label">Date</td><td>${esc(dateStr)}</td></tr>
              <tr><td class="label">Readiness Score</td><td>${analysis.readinessAssessment.score}/100 (${esc(analysis.readinessAssessment.level)})</td></tr>
            </table>
          </div>
          <div class="cover-footer">
            <span>Generated with BriefReady</span>
            <span>${esc(versionLabel)} \xB7 ${esc(dateStr)}</span>
          </div>
        </div>` : ""}

  ${includeToc ? `<div class="toc-page">
          <h2 class="toc-title">Table of Contents</h2>
          <ul class="toc-list">
            ${orderedSections.map((key, idx) => `<li>${esc(headingFor(key, idx))}</li>`).join("")}
          </ul>
        </div>` : ""}

  ${orderedSections.map(
    (key, idx) => `
      <section class="report-section">
        <h2 class="section-heading">${esc(headingFor(key, idx))}</h2>
        ${renderSectionBody(key)}
        ${noteFor(key)}
      </section>
    `
  ).join("")}
</body>
</html>`;
}

// server/exportPdf.ts
var CHROMIUM_CANDIDATES = [
  process.env.CHROMIUM_EXECUTABLE_PATH,
  "/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell",
  "/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome"
].filter((p) => Boolean(p));
function findChromiumExecutable() {
  for (const candidate of CHROMIUM_CANDIDATES) {
    if (fs3.existsSync(candidate)) {
      return candidate;
    }
  }
  return void 0;
}
async function generateReportPdfBuffer(params) {
  const executablePath = findChromiumExecutable();
  const docTitle = params.customizations?.reportTitleOverride?.trim() || params.analysis.projectTitle || params.input.title || "BriefReady Report";
  if (executablePath) {
    const html = buildReportHtml(params);
    const browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"]
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "load" });
      const reportTypeLabel = params.reportType === "client" ? "Client-Ready Brief" : "Developer Technical Report";
      const pdfBytes = await page.pdf({
        format: "A4",
        printBackground: true,
        displayHeaderFooter: true,
        margin: {
          top: "22mm",
          right: "16mm",
          bottom: "22mm",
          left: "16mm"
        },
        headerTemplate: `
          <div style="width:100%;font-size:8px;color:#64748b;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
            <span>${docTitle.replace(/</g, "&lt;").slice(0, 60)}</span>
            <span>${reportTypeLabel}</span>
          </div>
        `,
        footerTemplate: `
          <div style="width:100%;font-size:8px;color:#64748b;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
            <span>BriefReady Documentation Platform</span>
            <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
          </div>
        `
      });
      return Buffer.from(pdfBytes);
    } finally {
      await browser.close();
    }
  }
  return generatePdfKitFallback(params);
}
async function generatePdfKitFallback(params) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50, bufferPages: true });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const notoReg = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf";
    const notoBold = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf";
    if (fs3.existsSync(notoReg)) doc.registerFont("Body", notoReg);
    if (fs3.existsSync(notoBold)) doc.registerFont("Bold", notoBold);
    const bodyFont = fs3.existsSync(notoReg) ? "Body" : "Helvetica";
    const boldFont = fs3.existsSync(notoBold) ? "Bold" : "Helvetica-Bold";
    const title = params.customizations?.reportTitleOverride?.trim() || params.analysis.projectTitle || params.input.title;
    doc.font(boldFont).fontSize(22).text(title, { align: "left" });
    doc.moveDown(0.5);
    doc.font(bodyFont).fontSize(11).fillColor("#475569").text(
      `${params.reportType === "client" ? "Client-Ready Report" : "Developer Technical Report"} \xB7 BriefReady`
    );
    doc.moveDown(1.5).fillColor("#0f172a");
    const ordered = getOrderedSectionsForReport(params.reportType, params.customizations);
    ordered.forEach((key, idx) => {
      const heading = `${idx + 1}. ${(params.customizations?.sectionHeadingOverrides?.[key] || SECTION_LABELS[key] || key).replace(/^[A-Z]\.\s+/, "")}`;
      doc.font(boldFont).fontSize(13).text(heading);
      doc.moveDown(0.3);
      doc.font(bodyFont).fontSize(10);
      const rawVal = params.analysis[key];
      if (typeof rawVal === "string") {
        doc.text(rawVal || "N/A");
      } else {
        doc.text(JSON.stringify(rawVal, null, 2));
      }
      doc.moveDown(0.8);
    });
    doc.end();
  });
}

// server/exportDocx.ts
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
  WidthType
} from "docx";
function makeCell(text, isHeader = false, widthPct, headerFill = "F1F5F9", headerTextColor = "0F172A") {
  return new TableCell({
    width: widthPct ? { size: widthPct, type: WidthType.PERCENTAGE } : void 0,
    shading: isHeader ? { type: ShadingType.SOLID, color: headerFill, fill: headerFill } : void 0,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      left: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" }
    },
    children: [
      new Paragraph({
        spacing: { before: 80, after: 80 },
        children: [
          new TextRun({
            text: text || "\u2014",
            bold: isHeader,
            size: 20,
            color: isHeader ? headerTextColor : "1E293B"
          })
        ]
      })
    ]
  });
}
function makeTableWithTheme(headers, rows, headerFill = "F1F5F9", headerTextColor = "0F172A") {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((h) => makeCell(h, true, void 0, headerFill, headerTextColor))
      }),
      ...rows.map(
        (r) => new TableRow({
          cantSplit: true,
          children: r.map((cell) => makeCell(cell, false))
        })
      )
    ]
  });
}
function makeBullets(items) {
  if (!items.length) {
    return [new Paragraph({ children: [new TextRun({ text: "None specified.", italics: true, color: "64748B" })] })];
  }
  return items.map(
    (item) => new Paragraph({
      bullet: { level: 0 },
      spacing: { after: 80 },
      children: [new TextRun({ text: item, size: 21 })]
    })
  );
}
async function generateReportDocxBuffer(params) {
  const {
    input,
    analysis,
    reportType,
    customizations,
    includeCoverPage = true,
    includeToc = true
  } = params;
  const template = customizations?.template || (reportType === "developer" ? "developer" : "minimal");
  const headerFill = template === "corporate" ? "1E3A8A" : template === "developer" ? "0F172A" : "F1F5F9";
  const headerTextColor = template === "minimal" ? "0F172A" : "FFFFFF";
  const accentColor = template === "corporate" ? "1E3A8A" : template === "developer" ? "2563EB" : "4338CA";
  const makeTable = (headers, rows) => makeTableWithTheme(headers, rows, headerFill, headerTextColor);
  const docTitle = customizations?.reportTitleOverride?.trim() || analysis.projectTitle || input.title || "BriefReady Report";
  const reportLabel = REPORT_TYPE_META[reportType]?.label || "Client-Ready Project Brief";
  const versionLabel = customizations?.versionLabel?.trim() || "v1.0";
  const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  const orderedSections = getOrderedSectionsForReport(reportType, customizations);
  const children = [];
  if (includeCoverPage) {
    children.push(
      new Paragraph({
        spacing: { before: 600, after: 120 },
        children: [new TextRun({ text: "BriefReady", bold: true, size: 28, color: accentColor })]
      }),
      new Paragraph({
        spacing: { after: 160 },
        children: [new TextRun({ text: reportLabel.toUpperCase(), bold: true, size: 20, color: accentColor })]
      }),
      new Paragraph({
        heading: HeadingLevel.TITLE,
        spacing: { after: 240 },
        children: [new TextRun({ text: docTitle, bold: true, size: 52, color: "0F172A" })]
      }),
      new Paragraph({
        spacing: { after: 360 },
        children: [
          new TextRun({
            text: analysis.executiveSummary.slice(0, 320),
            size: 22,
            color: "475569"
          })
        ]
      }),
      makeTable(
        ["Document Field", "Details"],
        [
          ["Document Type", reportLabel],
          ["Project Category", input.category || "Software Project"],
          ["Analysis Language", input.language],
          ...customizations?.clientName ? [["Prepared For", customizations.clientName]] : [],
          ...customizations?.authorName ? [["Prepared By", customizations.authorName]] : [],
          ["Version", versionLabel],
          ["Date", dateStr],
          ["Readiness Score", `${analysis.readinessAssessment.score}/100 (${analysis.readinessAssessment.level})`]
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
        children: [new TextRun({ text: "Table of Contents", bold: true, size: 32 })]
      })
    );
    orderedSections.forEach((key, idx) => {
      const label = (customizations?.sectionHeadingOverrides?.[key]?.trim() || SECTION_LABELS[key] || key).replace(/^[A-Z]\.\s+/, "");
      children.push(
        new Paragraph({
          spacing: { after: 90 },
          children: [new TextRun({ text: `${String(idx + 1).padStart(2, "0")}. ${label}`, size: 22 })]
        })
      );
    });
    children.push(new Paragraph({ children: [new PageBreak()] }));
  }
  orderedSections.forEach((key, idx) => {
    const label = (customizations?.sectionHeadingOverrides?.[key]?.trim() || SECTION_LABELS[key] || key).replace(/^[A-Z]\.\s+/, "");
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 280, after: 140 },
        keepNext: true,
        children: [
          new TextRun({
            text: `${String(idx + 1).padStart(2, "0")}. ${label}`,
            bold: true,
            size: 28,
            color: "0F172A"
          })
        ]
      })
    );
    switch (key) {
      case "executiveSummary":
        children.push(
          new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: analysis.executiveSummary, size: 21 })] }),
          new Paragraph({
            spacing: { after: 140 },
            children: [
              new TextRun({
                text: `Specification Readiness: ${analysis.readinessAssessment.score}/100 (${analysis.readinessAssessment.level}) \u2014 ${analysis.readinessAssessment.explanation}`,
                italics: true,
                color: "475569",
                size: 20
              })
            ]
          })
        );
        break;
      case "projectOverview":
        children.push(
          new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: analysis.projectOverview, size: 21 })] })
        );
        if (analysis.problemStatement) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 140, after: 80 },
              children: [new TextRun({ text: "Problem Statement", bold: true, size: 23 })]
            }),
            new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: analysis.problemStatement, size: 21 })] })
          );
        }
        break;
      case "confirmedRequirements":
        children.push(
          analysis.confirmedRequirements.length ? makeTable(
            ["Requirement", "Description", "Priority", "Source Evidence"],
            analysis.confirmedRequirements.map((r) => [r.title, r.description, r.priority, r.evidence])
          ) : new Paragraph({ children: [new TextRun({ text: "No explicit confirmed requirements yet.", italics: true })] })
        );
        break;
      case "missingRequirements":
        children.push(
          analysis.missingRequirements.length ? makeTable(
            ["Missing Detail", "Why It Matters", "Importance"],
            analysis.missingRequirements.map((m) => [m.detail, m.reason, m.importance])
          ) : new Paragraph({ children: [new TextRun({ text: "No missing requirements identified.", italics: true })] })
        );
        break;
      case "ambiguousRequirements":
        children.push(
          analysis.ambiguousRequirements.length ? makeTable(
            ["Statement", "Ambiguity", "Clarification Needed", "Priority"],
            analysis.ambiguousRequirements.map((a) => [a.statement, a.ambiguity, a.clarificationNeeded, a.priority])
          ) : new Paragraph({ children: [new TextRun({ text: "No ambiguous requirements identified.", italics: true })] })
        );
        break;
      case "contradictions":
        children.push(
          analysis.contradictions.length ? makeTable(
            ["Statement A", "Statement B", "Conflict Explanation", "Resolution Needed"],
            analysis.contradictions.map((c) => [c.statementA, c.statementB, c.conflictExplanation, c.resolutionNeeded])
          ) : new Paragraph({ children: [new TextRun({ text: "No contradictions detected.", italics: true })] })
        );
        break;
      case "assumptions":
        children.push(
          analysis.assumptions.length ? makeTable(
            ["Assumption", "Rationale", "Risk If Incorrect"],
            analysis.assumptions.map((a) => [a.assumption, a.rationale, a.riskIfWrong])
          ) : new Paragraph({ children: [new TextRun({ text: "No assumptions recorded.", italics: true })] })
        );
        break;
      case "functionalRequirements":
        children.push(
          analysis.functionalRequirements.length ? makeTable(
            ["Code", "Title", "Description", "Priority", "Dependencies"],
            analysis.functionalRequirements.map((f) => [
              f.code,
              f.title,
              f.description,
              f.priority,
              f.dependencies.join(", ") || "None"
            ])
          ) : new Paragraph({ children: [new TextRun({ text: "No functional requirements defined.", italics: true })] })
        );
        break;
      case "nonFunctionalRequirements":
        children.push(
          analysis.nonFunctionalRequirements.length ? makeTable(
            ["Category", "Requirement", "Target Metric", "Priority"],
            analysis.nonFunctionalRequirements.map((n) => [n.category, n.requirement, n.targetMetric, n.priority])
          ) : new Paragraph({ children: [new TextRun({ text: "No non-functional requirements defined.", italics: true })] })
        );
        break;
      case "userRoles":
        children.push(
          analysis.userRoles.length ? makeTable(
            ["Role", "Responsibilities", "Permissions"],
            analysis.userRoles.map((u) => [u.role, u.responsibilities, u.permissions])
          ) : new Paragraph({ children: [new TextRun({ text: "No user roles defined.", italics: true })] })
        );
        break;
      case "technicalRecommendations":
        children.push(
          analysis.technicalRecommendations.length ? makeTable(
            ["Layer", "Recommendation (Advisory)", "Rationale"],
            analysis.technicalRecommendations.map((t) => [t.layer, t.recommendation, t.rationale])
          ) : new Paragraph({ children: [new TextRun({ text: "No technical recommendations defined.", italics: true })] })
        );
        break;
      case "coreModules":
        children.push(
          analysis.coreModules.length ? makeTable(
            ["Module", "Purpose", "Key Features", "Dependencies"],
            analysis.coreModules.map((m) => [
              m.name,
              m.purpose,
              m.keyFeatures.join("; "),
              m.dependencies.join(", ") || "None"
            ])
          ) : new Paragraph({ children: [new TextRun({ text: "No core modules defined.", italics: true })] })
        );
        break;
      case "userWorkflow":
        children.push(
          analysis.userWorkflow.length ? makeTable(
            ["Step", "Actor", "Action", "Outcome"],
            analysis.userWorkflow.map((w) => [String(w.stepNumber), w.actor, w.action, w.outcome])
          ) : new Paragraph({ children: [new TextRun({ text: "No workflow steps defined.", italics: true })] })
        );
        break;
      case "databaseRequirements":
        children.push(
          analysis.databaseRequirements.length ? makeTable(
            ["Entity", "Attributes", "Relationships"],
            analysis.databaseRequirements.map((d) => [d.entity, d.attributes.join(", "), d.relationships])
          ) : new Paragraph({ children: [new TextRun({ text: "No database entities defined.", italics: true })] })
        );
        break;
      case "apiRequirements":
        children.push(
          analysis.apiRequirements?.length ? makeTable(
            ["Method", "Endpoint", "Purpose", "Auth", "Payload"],
            analysis.apiRequirements.map((a) => [
              a.method,
              a.endpoint,
              a.purpose,
              a.authRequired,
              a.payloadSummary
            ])
          ) : new Paragraph({ children: [new TextRun({ text: "No API endpoints defined.", italics: true })] })
        );
        break;
      case "securityRequirements":
        children.push(
          analysis.securityRequirements.length ? makeTable(
            ["Area", "Requirement", "Priority"],
            analysis.securityRequirements.map((s) => [s.area, s.requirement, s.priority])
          ) : new Paragraph({ children: [new TextRun({ text: "No security requirements defined.", italics: true })] })
        );
        break;
      case "risks":
        children.push(
          analysis.risks.length ? makeTable(
            ["Category", "Risk", "Impact", "Mitigation"],
            analysis.risks.map((r) => [r.category, r.risk, r.impact, r.mitigation])
          ) : new Paragraph({ children: [new TextRun({ text: "No risks defined.", italics: true })] })
        );
        break;
      case "clientQuestions":
        children.push(
          analysis.clientQuestions.length ? makeTable(
            ["Category", "Question", "Priority", "Client Answer / Status"],
            analysis.clientQuestions.map((q) => [
              q.category,
              q.question,
              q.priority,
              q.answered && q.answer ? q.answer : "Pending client response"
            ])
          ) : new Paragraph({ children: [new TextRun({ text: "No client questions generated.", italics: true })] })
        );
        break;
      case "projectScope":
        children.push(
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "In Scope", bold: true, size: 22 })] }),
          ...makeBullets(analysis.projectScope.inScope),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "Out of Scope", bold: true, size: 22 })] }),
          ...makeBullets(analysis.projectScope.outOfScope),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "To Be Confirmed", bold: true, size: 22 })] }),
          ...makeBullets(analysis.projectScope.toBeConfirmed)
        );
        break;
      case "acceptanceCriteria":
        children.push(
          analysis.acceptanceCriteria.length ? makeTable(
            ["Ref", "Criterion", "Verification Method"],
            analysis.acceptanceCriteria.map((a) => [a.reqRef, a.criterion, a.verificationMethod])
          ) : new Paragraph({ children: [new TextRun({ text: "No acceptance criteria defined.", italics: true })] })
        );
        break;
      case "developmentMilestones":
        children.push(
          analysis.developmentMilestones.length ? makeTable(
            ["Phase", "Deliverables", "Dependencies", "Estimate"],
            analysis.developmentMilestones.map((m) => [
              m.phase,
              m.deliverables.join("; "),
              m.dependencies,
              m.durationEstimate
            ])
          ) : new Paragraph({ children: [new TextRun({ text: "No milestones defined.", italics: true })] })
        );
        break;
      case "finalProjectBrief":
        analysis.finalProjectBrief.split(/\n{2,}/).forEach((para) => {
          children.push(
            new Paragraph({
              spacing: { after: 140 },
              children: [new TextRun({ text: para, size: 21 })]
            })
          );
        });
        if (analysis.recommendedNextSteps.length) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 140, after: 80 },
              children: [new TextRun({ text: "Recommended Next Steps", bold: true, size: 22 })]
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
            new TextRun({ text: "Author Note: ", bold: true, size: 20, color: "1E3A8A" }),
            new TextRun({ text: customNote, size: 20, color: "334155" })
          ]
        })
      );
    }
  });
  const doc = new Document({
    title: docTitle,
    description: `${reportLabel} generated by BriefReady`,
    creator: customizations?.authorName || "BriefReady",
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              // A4 width in twips (210mm)
              height: 16838
              // A4 height in twips (297mm)
            },
            margin: {
              top: 1134,
              // 20mm
              right: 907,
              // 16mm
              bottom: 1134,
              left: 907
            }
          }
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${docTitle} \xB7 ${reportLabel}`,
                    size: 16,
                    color: "64748B"
                  })
                ]
              })
            ]
          })
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: "BriefReady  |  Page ", size: 16, color: "64748B" }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "64748B" }),
                  new TextRun({ text: " of ", size: 16, color: "64748B" }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: "64748B" })
                ]
              })
            ]
          })
        },
        children
      }
    ]
  });
  return Buffer.from(await Packer.toBuffer(doc));
}

// server.ts
function getFirebaseProjectId() {
  try {
    const cfgPath = path2.resolve(process.cwd(), "firebase-applet-config.json");
    if (fs4.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs4.readFileSync(cfgPath, "utf8"));
      return cfg?.projectId;
    }
  } catch {
  }
  return process.env.VITE_FIREBASE_PROJECT_ID;
}
var fbProjectId = getFirebaseProjectId();
var adminApp = fbProjectId ? getApps().length ? getApp() : initializeApp({ projectId: fbProjectId }) : null;
async function attachOptionalFirebaseUser(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ") && adminApp) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const decoded = await getAuth(adminApp).verifyIdToken(token);
        req.authUid = decoded.uid;
      } catch {
      }
    }
  }
  next();
}
var app = express();
app.set("trust proxy", 1);
var PORT = Number(process.env.PORT) || 3e3;
app.use(express.json({ limit: "10mb" }));
app.use(attachOptionalFirebaseUser);
var aiRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1e3,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many AI requests. Please wait a few minutes before trying again." }
});
var uploadRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1e3,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many document uploads. Please wait a few minutes before retrying." }
});
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});
var ALLOWED_REPORT_TYPES = /* @__PURE__ */ new Set([
  "client",
  "developer",
  "full",
  "checklist",
  "clarification"
]);
function normalizeReportType(val) {
  if (typeof val === "string" && ALLOWED_REPORT_TYPES.has(val)) {
    return val;
  }
  return "client";
}
function validateUploadedFileBuffer(ext, mimetype, buf) {
  if (!buf || buf.length === 0) {
    return "Uploaded file is empty.";
  }
  if (ext === ".pdf") {
    const header = buf.subarray(0, 5).toString("ascii");
    if (header !== "%PDF-") {
      return "Invalid PDF file signature. Please upload a valid PDF document.";
    }
    return null;
  }
  if (ext === ".docx") {
    const isZip = buf.length >= 4 && buf[0] === 80 && buf[1] === 75;
    if (!isZip) {
      return "Invalid DOCX file signature. Please upload a valid Word (.docx) document.";
    }
    return null;
  }
  if (ext === ".txt" || ext === ".md") {
    if (mimetype && !mimetype.startsWith("text/") && mimetype !== "application/octet-stream" && mimetype !== "text/markdown") {
      return "Unsupported MIME type for text/markdown upload.";
    }
    if (buf.includes(0)) {
      return "Binary data detected in text/markdown file.";
    }
    return null;
  }
  return "Unsupported file format. Upload PDF, DOCX, TXT, or MD.";
}
app.get("/api/health", (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const aiConfigured = Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY");
  res.json({
    ok: true,
    aiConfigured,
    storageMode: fbProjectId ? "cloud-firestore" : "local-workspace",
    pdfEngine: findChromiumExecutable() ? "chromium-a4" : "pdfkit-fallback"
  });
});
app.get("/api/projects", (req, res) => {
  try {
    const all = readAllProjects();
    const projects = req.authUid ? all.filter((p) => !p.ownerUid || p.ownerUid === req.authUid) : all.filter((p) => !p.ownerUid);
    res.json({ projects });
  } catch {
    res.status(500).json({ error: "Failed to load projects" });
  }
});
app.get("/api/projects/:id", (req, res) => {
  const project = getProjectById(req.params.id);
  if (!project || project.ownerUid && project.ownerUid !== req.authUid) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json({ project });
});
app.post("/api/projects", (req, res) => {
  try {
    const record = req.body;
    if (!record || !record.id || !record.input) {
      res.status(400).json({ error: "Invalid project payload" });
      return;
    }
    const existing = getProjectById(record.id);
    if (existing?.ownerUid && existing.ownerUid !== req.authUid) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    const saved = upsertProject({
      ...record,
      ownerUid: req.authUid || record.ownerUid
    });
    res.json({ project: saved });
  } catch {
    res.status(500).json({ error: "Failed to save project" });
  }
});
app.put("/api/projects/:id", (req, res) => {
  try {
    const record = req.body;
    if (!record || record.id !== req.params.id) {
      res.status(400).json({ error: "Mismatched project ID" });
      return;
    }
    const existing = getProjectById(record.id);
    if (existing?.ownerUid && existing.ownerUid !== req.authUid) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    const saved = upsertProject({
      ...record,
      ownerUid: req.authUid || record.ownerUid
    });
    res.json({ project: saved });
  } catch {
    res.status(500).json({ error: "Failed to update project" });
  }
});
app.delete("/api/projects/:id", (req, res) => {
  const existing = getProjectById(req.params.id);
  if (!existing || existing.ownerUid && existing.ownerUid !== req.authUid) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  const deleted = deleteProjectById(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json({ deleted: true });
});
app.get("/api/share/:token", (req, res) => {
  const project = getProjectByShareToken(req.params.token);
  if (!project) {
    res.status(404).json({ error: "Shared report not found or sharing is disabled" });
    return;
  }
  res.json({
    project: {
      id: project.id,
      input: project.input,
      status: project.status,
      analysis: project.analysis,
      documentCustomizations: project.documentCustomizations,
      updatedAt: project.updatedAt
    }
  });
});
app.post("/api/brief-review", aiRateLimiter, async (req, res) => {
  try {
    const clientRequestText = typeof req.body?.clientRequestText === "string" ? req.body.clientRequestText.trim() : "";
    if (clientRequestText.length < 10) {
      res.status(400).json({
        error: "Please paste a client request of at least 10 characters to review."
      });
      return;
    }
    if (clientRequestText.length > 25e3) {
      res.status(400).json({
        error: "Client request exceeds the 25,000-character limit."
      });
      return;
    }
    const review = await analyzeBriefReviewWithAI(clientRequestText);
    res.setHeader("Cache-Control", "no-store");
    res.json({ review });
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err instanceof Error ? err.message : "Brief review analysis failed";
    res.status(status).json({ error: message });
  }
});
app.post("/api/analyze", aiRateLimiter, async (req, res) => {
  try {
    const input = req.body;
    if (!input || typeof input.description !== "string" || input.description.trim().length < 5) {
      res.status(400).json({
        error: "Please provide a project description of at least 5 characters."
      });
      return;
    }
    if (input.description.length > 35e3) {
      res.status(400).json({
        error: "Project description exceeds the 35,000-character limit."
      });
      return;
    }
    const analysis = await analyzeProjectWithAI(input);
    res.json({ analysis });
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err instanceof Error ? err.message : "AI analysis failed";
    res.status(status).json({ error: message });
  }
});
app.post("/api/reanalyze", aiRateLimiter, async (req, res) => {
  try {
    const { input, previousAnalysis, clientQuestions } = req.body;
    if (!input || !previousAnalysis || !Array.isArray(clientQuestions)) {
      res.status(400).json({ error: "Missing input, previousAnalysis, or clientQuestions." });
      return;
    }
    const analysis = await reanalyzeWithAnswersAI(input, previousAnalysis, clientQuestions);
    res.json({ analysis });
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err instanceof Error ? err.message : "Re-analysis failed";
    res.status(status).json({ error: message });
  }
});
app.post("/api/regenerate-section", aiRateLimiter, async (req, res) => {
  try {
    const { input, currentAnalysis, sectionKey, feedback } = req.body;
    if (!input || !currentAnalysis || !sectionKey) {
      res.status(400).json({ error: "Missing required fields for section regeneration." });
      return;
    }
    const patch = await regenerateSectionAI(input, currentAnalysis, sectionKey, feedback);
    res.json({ patch });
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err instanceof Error ? err.message : "Section regeneration failed";
    res.status(status).json({ error: message });
  }
});
app.post("/api/chat", aiRateLimiter, async (req, res) => {
  try {
    const { input, analysis, history, question } = req.body;
    if (!input || !analysis || typeof question !== "string" || !question.trim()) {
      res.status(400).json({ error: "Project context and a non-empty question are required." });
      return;
    }
    const reply = await analystChatAI({
      input,
      analysis,
      history: Array.isArray(history) ? history : [],
      question: question.trim().slice(0, 4e3)
    });
    res.json({ reply });
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err instanceof Error ? err.message : "AI Business Analyst chat failed";
    res.status(status).json({ error: message });
  }
});
app.post("/api/extract-document", uploadRateLimiter, upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "No document file uploaded." });
      return;
    }
    const ext = path2.extname(file.originalname).toLowerCase();
    const validationErr = validateUploadedFileBuffer(ext, file.mimetype, file.buffer);
    if (validationErr) {
      res.status(400).json({ error: validationErr });
      return;
    }
    let extracted = "";
    if (ext === ".txt" || ext === ".md") {
      extracted = file.buffer.toString("utf8");
    } else if (ext === ".docx") {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      extracted = result.value;
    } else if (ext === ".pdf") {
      const result = await extractPdfText(new Uint8Array(file.buffer), { mergePages: true });
      extracted = Array.isArray(result.text) ? result.text.join("\n\n") : String(result.text ?? "");
    }
    const cleaned = extracted.replace(/\r\n/g, "\n").trim();
    if (!cleaned) {
      res.status(422).json({
        error: "No readable text could be extracted from this file (it may be scanned or empty)."
      });
      return;
    }
    res.json({
      fileName: file.originalname,
      charCount: cleaned.length,
      text: cleaned
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to extract document text."
    });
  }
});
app.post("/api/export/pdf", async (req, res) => {
  try {
    const { input, analysis, reportType, customizations, includeCoverPage, includeToc } = req.body;
    if (!input || !analysis) {
      res.status(400).json({ error: "Missing project data for PDF export." });
      return;
    }
    const safeReportType = normalizeReportType(reportType);
    const buffer = await generateReportPdfBuffer({
      input,
      analysis,
      reportType: safeReportType,
      customizations,
      includeCoverPage: includeCoverPage !== false,
      includeToc: includeToc !== false
    });
    const safeTitle = (analysis.projectTitle || input.title || "briefready-report").replace(/[^a-zA-Z0-9-_]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeTitle || "briefready"}-${safeReportType}.pdf"`
    );
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "PDF generation failed."
    });
  }
});
app.post("/api/export/docx", async (req, res) => {
  try {
    const { input, analysis, reportType, customizations, includeCoverPage, includeToc } = req.body;
    if (!input || !analysis) {
      res.status(400).json({ error: "Missing project data for DOCX export." });
      return;
    }
    const safeReportType = normalizeReportType(reportType);
    const buffer = await generateReportDocxBuffer({
      input,
      analysis,
      reportType: safeReportType,
      customizations,
      includeCoverPage: includeCoverPage !== false,
      includeToc: includeToc !== false
    });
    const safeTitle = (analysis.projectTitle || input.title || "briefready-report").replace(/[^a-zA-Z0-9-_]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeTitle || "briefready"}-${safeReportType}.docx"`
    );
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "DOCX generation failed."
    });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path2.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path2.join(distDir, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BriefReady server listening on http://0.0.0.0:${PORT}`);
  });
}
startServer();
