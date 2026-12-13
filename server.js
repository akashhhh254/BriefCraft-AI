// server.ts
import "dotenv/config";
import express from "express";
import path2 from "path";
import multer from "multer";
import mammoth from "mammoth";
import { extractText as extractPdfText } from "unpdf";

// server/ai.ts
import { GoogleGenAI, Type } from "@google/genai";
var MODEL_NAME = "gemini-4-hydrogen";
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
          resolutionNeeded: { type: Type.STRING }
        },
        required: ["statementA", "statementB", "conflictExplanation", "resolutionNeeded"]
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
    "assumptions",
    "functionalRequirements",
    "nonFunctionalRequirements",
    "userRoles",
    "technicalRecommendations",
    "coreModules",
    "userWorkflow",
    "databaseRequirements",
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
function computeTransparentReadiness(raw, confirmedCount, missingCount, ambiguousCount, contradictionCount, answeredQuestionsCount, totalQuestionsCount) {
  const aiCriteria = Array.isArray(raw.readinessAssessment?.criteria) ? raw.readinessAssessment.criteria.map((c) => ({
    label: String(c?.label ?? "Completeness"),
    score: Math.max(0, Math.min(Number(c?.maxScore ?? 20), Math.round(Number(c?.score ?? 0)))),
    maxScore: Math.max(5, Math.round(Number(c?.maxScore ?? 20))),
    note: String(c?.note ?? "")
  })).slice(0, 6) : [];
  if (aiCriteria.length >= 3) {
    const totalScore = aiCriteria.reduce((acc, c) => acc + c.score, 0);
    const totalMax = aiCriteria.reduce((acc, c) => acc + c.maxScore, 0);
    const normalized = totalMax > 0 ? Math.max(0, Math.min(100, Math.round(totalScore / totalMax * 100))) : 0;
    const level2 = normalized >= 80 ? "Development Ready" : normalized >= 60 ? "Ready for Scoping" : normalized >= 35 ? "Needs Clarification" : "Early Concept";
    return {
      score: normalized,
      level: level2,
      explanation: String(raw.readinessAssessment?.explanation ?? "").trim() || `Calculated from ${aiCriteria.length} completeness dimensions based on ${confirmedCount} confirmed items, ${missingCount} gaps, and ${ambiguousCount} ambiguities.`,
      criteria: aiCriteria
    };
  }
  const reqClarity = Math.max(0, Math.min(25, confirmedCount * 4 - ambiguousCount * 2));
  const scopeDef = Math.max(0, Math.min(25, 25 - missingCount * 3));
  const questionResolution = totalQuestionsCount > 0 ? Math.round(answeredQuestionsCount / totalQuestionsCount * 25) : 15;
  const consistency = Math.max(0, 25 - contradictionCount * 8);
  const score = Math.max(5, Math.min(100, reqClarity + scopeDef + questionResolution + consistency));
  const level = score >= 80 ? "Development Ready" : score >= 60 ? "Ready for Scoping" : score >= 35 ? "Needs Clarification" : "Early Concept";
  return {
    score,
    level,
    explanation: `Transparent score derived from confirmed requirement density (${confirmedCount}), unresolved missing details (${missingCount}), ambiguities (${ambiguousCount}), contradictions (${contradictionCount}), and answered client questions (${answeredQuestionsCount}/${totalQuestionsCount}).`,
    criteria: [
      {
        label: "Requirement Clarity",
        score: reqClarity,
        maxScore: 25,
        note: `${confirmedCount} confirmed vs ${ambiguousCount} ambiguous statements`
      },
      {
        label: "Specification Completeness",
        score: scopeDef,
        maxScore: 25,
        note: `${missingCount} critical/high missing details identified`
      },
      {
        label: "Clarification Resolution",
        score: questionResolution,
        maxScore: 25,
        note: `${answeredQuestionsCount} of ${totalQuestionsCount} client questions answered`
      },
      {
        label: "Internal Consistency",
        score: consistency,
        maxScore: 25,
        note: `${contradictionCount} contradiction(s) detected`
      }
    ]
  };
}
function normalizeAnalysisData(raw, fallbackTitle) {
  const obj = typeof raw === "object" && raw !== null ? raw : {};
  const arr = (v) => Array.isArray(v) ? v : [];
  const str = (v, fb = "") => typeof v === "string" && v.trim() ? v.trim() : fb;
  const confirmedRequirements = arr(obj.confirmedRequirements).map((item, i) => ({
    id: str(item?.id, `cr-${i + 1}`),
    title: str(item?.title, `Requirement ${i + 1}`),
    description: str(item?.description),
    priority: sanitizePriority(item?.priority),
    evidence: str(item?.evidence, "Explicitly stated in project input")
  }));
  const missingRequirements = arr(obj.missingRequirements).map((item, i) => ({
    id: str(item?.id, `mr-${i + 1}`),
    detail: str(item?.detail),
    reason: str(item?.reason),
    importance: sanitizePriority(item?.importance)
  }));
  const ambiguousRequirements = arr(obj.ambiguousRequirements).map((item, i) => ({
    id: str(item?.id, `ar-${i + 1}`),
    statement: str(item?.statement),
    ambiguity: str(item?.ambiguity),
    clarificationNeeded: str(item?.clarificationNeeded),
    priority: sanitizePriority(item?.priority)
  }));
  const contradictions = arr(obj.contradictions).map((item, i) => ({
    id: str(item?.id, `ct-${i + 1}`),
    statementA: str(item?.statementA),
    statementB: str(item?.statementB),
    conflictExplanation: str(item?.conflictExplanation),
    resolutionNeeded: str(item?.resolutionNeeded)
  }));
  const assumptions = arr(obj.assumptions).map((item, i) => ({
    id: str(item?.id, `as-${i + 1}`),
    assumption: str(item?.assumption),
    rationale: str(item?.rationale),
    riskIfWrong: str(item?.riskIfWrong)
  }));
  const functionalRequirements = arr(obj.functionalRequirements).map((item, i) => ({
    id: str(item?.id, `fr-${i + 1}`),
    code: str(item?.code, `FR-${String(i + 1).padStart(2, "0")}`),
    title: str(item?.title, `Functional Requirement ${i + 1}`),
    description: str(item?.description),
    priority: sanitizePriority(item?.priority),
    dependencies: arr(item?.dependencies).map((d) => String(d))
  }));
  const nonFunctionalRequirements = arr(obj.nonFunctionalRequirements).map((item, i) => ({
    id: str(item?.id, `nfr-${i + 1}`),
    category: str(item?.category, "Reliability"),
    requirement: str(item?.requirement),
    targetMetric: str(item?.targetMetric, "To be defined with client"),
    priority: sanitizePriority(item?.priority)
  }));
  const userRoles = arr(obj.userRoles).map((item, i) => ({
    id: str(item?.id, `ur-${i + 1}`),
    role: str(item?.role, `Role ${i + 1}`),
    responsibilities: str(item?.responsibilities),
    permissions: str(item?.permissions)
  }));
  const technicalRecommendations = arr(obj.technicalRecommendations).map((item, i) => ({
    id: str(item?.id, `tr-${i + 1}`),
    layer: str(item?.layer, "Architecture"),
    recommendation: str(item?.recommendation),
    rationale: str(item?.rationale),
    isRecommendationOnly: true
  }));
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
  const databaseRequirements = arr(obj.databaseRequirements).map((item, i) => ({
    id: str(item?.id, `db-${i + 1}`),
    entity: str(item?.entity, `Entity ${i + 1}`),
    attributes: arr(item?.attributes).map((a) => String(a)),
    relationships: str(item?.relationships)
  }));
  const securityRequirements = arr(obj.securityRequirements).map((item, i) => ({
    id: str(item?.id, `sec-${i + 1}`),
    area: str(item?.area, "Data Protection"),
    requirement: str(item?.requirement),
    priority: sanitizePriority(item?.priority)
  }));
  const risks = arr(obj.risks).map((item, i) => ({
    id: str(item?.id, `rk-${i + 1}`),
    category: sanitizeRiskCategory(item?.category),
    risk: str(item?.risk),
    impact: sanitizePriority(item?.impact),
    mitigation: str(item?.mitigation)
  }));
  const clientQuestions = arr(obj.clientQuestions).map((item, i) => ({
    id: str(item?.id, `cq-${i + 1}`),
    question: str(item?.question),
    category: sanitizeCategory(item?.category),
    reason: str(item?.reason),
    priority: sanitizePriority(item?.priority),
    answered: Boolean(item?.answered),
    answer: str(item?.answer),
    isCustom: Boolean(item?.isCustom)
  }));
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
  const developmentMilestones = arr(obj.developmentMilestones).map((item, i) => ({
    id: str(item?.id, `dm-${i + 1}`),
    phase: str(item?.phase, `Phase ${i + 1}`),
    deliverables: arr(item?.deliverables).map((d) => String(d)),
    dependencies: str(item?.dependencies, "None"),
    durationEstimate: str(item?.durationEstimate, "To be estimated after scoping")
  }));
  const answeredCount = clientQuestions.filter((q) => q.answered && q.answer.trim().length > 0).length;
  const readinessAssessment = computeTransparentReadiness(
    obj,
    confirmedRequirements.length,
    missingRequirements.length,
    ambiguousRequirements.length,
    contradictions.length,
    answeredCount,
    clientQuestions.length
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
    recommendedNextSteps: arr(obj.recommendedNextSteps).map((s) => String(s)),
    readinessAssessment
  };
}
function buildSystemInstruction(language) {
  const langRule = language === "Hindi" ? "Output Language Rule: Write ALL human-readable prose, titles, descriptions, reasons, questions, mitigations, deliverables, and finalProjectBrief in clear, professional Hindi (Devanagari script). Keep common industry technical terms (e.g., API, JWT, OAuth, PostgreSQL, React, UI/UX, SLA) in clean readable form where appropriate. Keep JSON keys and enum fields (priority, category, risk category, readiness level) in exact English schema values." : language === "Bilingual" ? "Output Language Rule: Write clear English paired with concise Hindi (Devanagari) summaries for key client-facing fields (executiveSummary, projectOverview, clientQuestions, finalProjectBrief). Keep JSON keys and enum values in exact English schema values." : "Output Language Rule: Write all prose in crisp, natural, professional English.";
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
    return normalizeAnalysisData(parsed, input.title);
  });
}
async function reanalyzeWithAnswersAI(input, previousAnalysis, questions) {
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
Industry: ${input.industry || "(Not specified)"}
Target Audience: ${input.targetAudience || "(Not specified)"}
Budget: ${input.budget || "(Not specified)"}
Timeline: ${input.timeline || "(Not specified)"}

--- ORIGINAL PROJECT REQUEST ---
${input.description}
--- END ORIGINAL REQUEST ---

--- CLIENT CLARIFICATION ANSWERS (${answered.length} answered) ---
${answered.length > 0 ? answered.map((q, i) => `${i + 1}. [${q.category}] Q: ${q.question}
   Client Answer: ${q.answer}`).join("\n") : "(No answers provided yet)"}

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
    const normalized = normalizeAnalysisData(parsed, input.title || previousAnalysis.projectTitle);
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
async function regenerateSectionAI(input, currentAnalysis, sectionKey, feedback) {
  const ai = getAiClient();
  const prompt = `Regenerate and improve ONLY the "${sectionKey}" section of this project analysis.
Keep all truthfulness rules intact: never invent client budget/timeline/decisions, and maintain ${input.language} language output.
${feedback ? `User refinement instruction: ${feedback}` : "Make this section sharper, clearer, and more actionable based on the project context."}

Project Title: ${currentAnalysis.projectTitle}
Original Description: ${input.description}
Current Executive Summary: ${currentAnalysis.executiveSummary}
Current Section Value (JSON): ${JSON.stringify(currentAnalysis[sectionKey] ?? "")}

Return a JSON object containing ONLY the key "${sectionKey}" with the improved value matching the schema.`;
  const propSchema = analysisResponseSchema.properties[sectionKey];
  if (!propSchema) {
    throw new Error(`Unsupported section key for regeneration: ${sectionKey}`);
  }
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
  "contradictions",
  "assumptions",
  "functionalRequirements",
  "nonFunctionalRequirements",
  "userRoles",
  "technicalRecommendations",
  "coreModules",
  "userWorkflow",
  "databaseRequirements",
  "securityRequirements",
  "risks",
  "clientQuestions",
  "projectScope",
  "acceptanceCriteria",
  "developmentMilestones",
  "finalProjectBrief"
];
var SECTION_LABELS = {
  executiveSummary: "A. Executive Summary",
  projectOverview: "B. Project Overview",
  confirmedRequirements: "C. Confirmed Requirements",
  missingRequirements: "D. Missing Information",
  ambiguousRequirements: "E. Ambiguous Requirements",
  contradictions: "Contradiction Detector",
  assumptions: "F. Assumptions",
  functionalRequirements: "G. Functional Requirements",
  nonFunctionalRequirements: "H. Non-Functional Requirements",
  userRoles: "I. User Roles & Permissions",
  technicalRecommendations: "J. Technical Recommendations",
  coreModules: "K. Core Modules",
  userWorkflow: "L. User Workflow",
  databaseRequirements: "M. Database Requirements",
  securityRequirements: "N. Security Requirements",
  risks: "O. Risks & Challenges",
  clientQuestions: "P. Client Clarification Questions",
  projectScope: "Q. Project Scope",
  acceptanceCriteria: "R. Acceptance Criteria",
  developmentMilestones: "S. Development Milestones",
  finalProjectBrief: "T. Final Project Brief"
};
var CLIENT_REPORT_SECTIONS = [
  "executiveSummary",
  "projectOverview",
  "confirmedRequirements",
  "missingRequirements",
  "ambiguousRequirements",
  "contradictions",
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
  "userWorkflow",
  "databaseRequirements",
  "securityRequirements",
  "acceptanceCriteria",
  "developmentMilestones",
  "risks"
];
function getOrderedSectionsForReport(reportType, customizations) {
  const allowed = new Set(
    reportType === "client" ? CLIENT_REPORT_SECTIONS : DEVELOPER_REPORT_SECTIONS
  );
  const baseOrder = customizations?.sectionOrder && customizations.sectionOrder.length > 0 ? customizations.sectionOrder : DEFAULT_SECTION_ORDER;
  const ordered = baseOrder.filter((k) => allowed.has(k));
  for (const reqKey of allowed) {
    if (!ordered.includes(reqKey)) ordered.push(reqKey);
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
function buildReportHtml(params) {
  const {
    input,
    analysis,
    reportType,
    customizations,
    includeCoverPage = true,
    includeToc = true
  } = params;
  const orderedSections = getOrderedSectionsForReport(reportType, customizations);
  const docTitle = customizations?.reportTitleOverride?.trim() || analysis.projectTitle || input.title;
  const reportLabel = reportType === "client" ? "Client-Ready Project Brief" : "Developer Technical Specification";
  const versionLabel = customizations?.versionLabel?.trim() || "v1.0";
  const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  const headingFor = (key, idx) => {
    const custom = customizations?.sectionHeadingOverrides?.[key]?.trim();
    const base = custom || SECTION_LABELS[key] || key;
    return `${String(idx + 1).padStart(2, "0")}. ${base.replace(/^[A-Z]\.\s+/, "")}`;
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
          ${input.targetAudience || input.budget || input.timeline ? `<table>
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
      case "contradictions":
        if (!analysis.contradictions.length) {
          return `<p class="muted">No conflicting requirements or contradictions detected in the submitted input.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:24%">Statement A</th>
                <th style="width:24%">Statement B</th>
                <th style="width:28%">Conflict</th>
                <th style="width:24%">Resolution Needed</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.contradictions.map(
          (c) => `<tr>
                    <td>${esc(c.statementA)}</td>
                    <td>${esc(c.statementB)}</td>
                    <td>${esc(c.conflictExplanation)}</td>
                    <td>${esc(c.resolutionNeeded)}</td>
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
      case "userWorkflow":
        if (!analysis.userWorkflow.length) {
          return `<p class="muted">No user workflow steps defined.</p>`;
        }
        return `
          <table>
            <thead>
              <tr>
                <th style="width:10%">Step</th>
                <th style="width:20%">Actor</th>
                <th style="width:36%">Action</th>
                <th style="width:34%">Expected Outcome</th>
              </tr>
            </thead>
            <tbody>
              ${analysis.userWorkflow.map(
          (w) => `<tr>
                    <td class="mono">${w.stepNumber}</td>
                    <td><strong>${esc(w.actor)}</strong></td>
                    <td>${esc(w.action)}</td>
                    <td>${esc(w.outcome)}</td>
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
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'NotoDevanagariLocal', 'DejaVu Sans', 'Liberation Sans', sans-serif;
      font-size: 10.5pt;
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
      color: #1e3a8a;
      letter-spacing: -0.01em;
    }
    .doc-kicker {
      font-size: 9.5pt;
      font-weight: 700;
      color: #1d4ed8;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    .cover-title {
      font-size: 26pt;
      font-weight: 700;
      line-height: 1.2;
      color: #0f172a;
      margin: 0 0 14px 0;
      word-wrap: break-word;
    }
    .cover-subtitle {
      font-size: 11.5pt;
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
      font-size: 16pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 14px 0;
      padding-bottom: 6px;
      border-bottom: 2px solid #1e3a8a;
    }
    .toc-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .toc-list li {
      padding: 6px 0;
      border-bottom: 1px dotted #cbd5e1;
      font-size: 10.5pt;
      color: #1e293b;
    }
    section.report-section {
      margin-bottom: 20px;
    }
    h2.section-heading {
      font-size: 13.5pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 8px 0;
      padding-bottom: 4px;
      border-bottom: 1.5px solid #cbd5e1;
      break-after: avoid;
      page-break-after: avoid;
    }
    h3.subheading {
      font-size: 10.5pt;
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
    p.muted, .muted {
      color: #64748b;
      font-size: 9.5pt;
    }
    .mono {
      font-family: 'DejaVu Sans Mono', monospace;
      font-size: 9pt;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 12px 0;
      table-layout: fixed;
      font-size: 9.2pt;
    }
    thead {
      display: table-header-group;
    }
    tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    th {
      background: #f1f5f9;
      color: #0f172a;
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
      font-size: 8.2pt;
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
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 10px 12px;
      border-radius: 4px;
      margin-top: 8px;
    }
    .readiness-header {
      font-size: 10pt;
      margin-bottom: 4px;
      color: #0f172a;
    }
    .avoid-break {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .scope-grid {
      display: block;
    }
    .scope-col {
      border: 1px solid #e2e8f0;
      padding: 8px 12px;
      margin-bottom: 8px;
      border-radius: 4px;
    }
    ul {
      margin: 4px 0 6px 18px;
      padding: 0;
    }
    li {
      margin-bottom: 3px;
    }
  </style>
</head>
<body>
  ${includeCoverPage ? `<div class="cover-page">
          <div>
            <div class="brand-mark">BriefReady</div>
          </div>
          <div>
            <div class="doc-kicker">${esc(reportLabel)}</div>
            <h1 class="cover-title">${esc(docTitle)}</h1>
            <p class="cover-subtitle">${esc(analysis.executiveSummary.slice(0, 260))}${analysis.executiveSummary.length > 260 ? "..." : ""}</p>
            <table class="cover-meta">
              <tr><td class="label">Document Type</td><td>${esc(reportLabel)}</td></tr>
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
function makeCell(text, isHeader = false, widthPct) {
  return new TableCell({
    width: widthPct ? { size: widthPct, type: WidthType.PERCENTAGE } : void 0,
    shading: isHeader ? { type: ShadingType.SOLID, color: "F1F5F9", fill: "F1F5F9" } : void 0,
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
            color: isHeader ? "0F172A" : "1E293B"
          })
        ]
      })
    ]
  });
}
function makeTable(headers, rows) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((h) => makeCell(h, true))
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
  const docTitle = customizations?.reportTitleOverride?.trim() || analysis.projectTitle || input.title || "BriefReady Report";
  const reportLabel = reportType === "client" ? "Client-Ready Project Brief" : "Developer Technical Specification";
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
        children: [new TextRun({ text: "BriefReady", bold: true, size: 28, color: "1E3A8A" })]
      }),
      new Paragraph({
        spacing: { after: 160 },
        children: [new TextRun({ text: reportLabel.toUpperCase(), bold: true, size: 20, color: "1D4ED8" })]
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
var app = express();
var PORT = Number(process.env.PORT) || 3e3;
app.use(express.json({ limit: "10mb" }));
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
  // 10MB max
});
app.get("/api/health", (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const aiConfigured = Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY");
  res.json({
    ok: true,
    aiConfigured,
    storageMode: "local-workspace",
    pdfEngine: findChromiumExecutable() ? "chromium-a4" : "pdfkit-fallback"
  });
});
app.get("/api/projects", (_req, res) => {
  try {
    const projects = readAllProjects();
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to load projects" });
  }
});
app.get("/api/projects/:id", (req, res) => {
  const project = getProjectById(req.params.id);
  if (!project) {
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
    const saved = upsertProject(record);
    res.json({ project: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to save project" });
  }
});
app.put("/api/projects/:id", (req, res) => {
  try {
    const record = req.body;
    if (!record || record.id !== req.params.id) {
      res.status(400).json({ error: "Mismatched project ID" });
      return;
    }
    const saved = upsertProject(record);
    res.json({ project: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to update project" });
  }
});
app.delete("/api/projects/:id", (req, res) => {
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
app.post("/api/analyze", async (req, res) => {
  try {
    const input = req.body;
    if (!input || typeof input.description !== "string" || input.description.trim().length < 5) {
      res.status(400).json({
        error: "Please provide a project description of at least 5 characters."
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
app.post("/api/reanalyze", async (req, res) => {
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
app.post("/api/regenerate-section", async (req, res) => {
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
app.post("/api/extract-document", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "No document file uploaded." });
      return;
    }
    const ext = path2.extname(file.originalname).toLowerCase();
    let extracted = "";
    if (ext === ".txt" || ext === ".md") {
      extracted = file.buffer.toString("utf8");
    } else if (ext === ".docx") {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      extracted = result.value;
    } else if (ext === ".pdf") {
      const result = await extractPdfText(new Uint8Array(file.buffer), { mergePages: true });
      extracted = Array.isArray(result.text) ? result.text.join("\n\n") : String(result.text ?? "");
    } else {
      res.status(400).json({ error: "Unsupported file format. Upload PDF, DOCX, TXT, or MD." });
      return;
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
    const buffer = await generateReportPdfBuffer({
      input,
      analysis,
      reportType: reportType === "developer" ? "developer" : "client",
      customizations,
      includeCoverPage: includeCoverPage !== false,
      includeToc: includeToc !== false
    });
    const safeTitle = (analysis.projectTitle || input.title || "briefready-report").replace(/[^a-zA-Z0-9-_]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeTitle || "briefready"}-${reportType || "client"}.pdf"`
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
    const buffer = await generateReportDocxBuffer({
      input,
      analysis,
      reportType: reportType === "developer" ? "developer" : "client",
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
      `attachment; filename="${safeTitle || "briefready"}-${reportType || "client"}.docx"`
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
