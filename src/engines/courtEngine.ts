import { isEmptyAnalysis } from "../core/analysisError.js";
import { randomUUID } from "node:crypto";
import type {
  LLMProvider,
  IdeaInput,
  GauntletReport,
  CourtTurn,
  Verdict,
  EnhancedCourtDebate,
  Scorecard,
  ScoreRubricEntry,
} from "../core/types.js";
import { extractJSON } from "../utils/jsonRepair.js";
import { performResearch } from "../search/searchOrchestrator.js";
import { verifyScoreProvenance } from "../core/provenance.js";
import type { ResearchBrief } from "../search/types.js";
import { warnIfError, isQuiet } from "../utils/warn.js";
import { withProgress } from "../utils/progress.js";
import { mapVerdictFromText } from "../core/verdictMapping.js";
import {
  COURT_ROLES,
  buildOpeningPrompt,
  buildCrossExaminationPrompt,
  buildRebuttalPrompt,
  buildVerdictPrompt,
  type RoleDefinition,
} from "./courtPhases.js";
import { withConcurrency } from "../utils/concurrency.js";

/** Maximum number of LLM requests to run in parallel (avoids rate-limit 429s). */
const COURT_CONCURRENCY = 3;

/**
 * Maps a verdict string from LLM output to the Verdict enum.
 * P1-4: Delegates to unified mapVerdictFromText in verdictMapping.ts.
 */
function mapVerdict(text: string): Verdict {
  return mapVerdictFromText(text) ?? "unclear";
}

export async function runCourtEngine(
  idea: IdeaInput,
  provider: LLMProvider,
  options?: {
    enableSearch?: boolean;
    research?: ResearchBrief;
    customRoles?: RoleDefinition[];
    defenseArguments?: string[];
    autoDomainRoles?: boolean;
  },
): Promise<GauntletReport> {
  if (!idea?.idea?.trim()) {
    throw new Error("A non-empty product idea is required for court mode.");
  }

  const id = randomUUID();
  const now = new Date().toISOString();
  const transcript: CourtTurn[] = [];

  // Web research — always-on unless explicitly disabled
  let research: ResearchBrief | undefined;
  const warnings: string[] = [];
  if (options?.enableSearch !== false) {
    try {
      research = options?.research ?? await withProgress("Researching market", () => performResearch(idea, "court"));
    } catch (err: any) {
      warnIfError("courtEngine: web research failed", err);
      warnings.push("Web research failed — court debate based on LLM knowledge only.");
    }
  }

  // Dynamically generate domain specific expert roles
  let generatedRoles: RoleDefinition[] = [];
  if (options?.autoDomainRoles !== false) {
    generatedRoles = await generateDomainRoles(idea.idea, provider);
  }

  // Merge custom roles with defaults (custom replaces matching IDs, appends new)
  const combinedCustom = [...(options?.customRoles ?? []), ...generatedRoles];
  const roles = mergeRoles(COURT_ROLES, combinedCustom);

  // ─── Phase 1: Opening Statements — Steelman first ───────────────
  // The Business Defender opens first and builds the STEELMAN (strongest,
  // fairest version of the idea). Skeptics then attack that steelman rather
  // than a strawman. Remaining roles run rate-limited-parallel.
  let openingsDelivered = 0;
  let openingError: unknown;
  let failureReason: string | undefined;
  const runOpening = async (role: RoleDefinition, steelman?: string) => {
    try {
      const { system, user } = buildOpeningPrompt(role, idea, research, {
        defenseArguments: options?.defenseArguments,
        steelman,
      });
      const response = await provider.complete(user, { system, temperature: 0.5, maxTokens: 1024 });
      openingsDelivered++;
      return { roleId: role.id, roleName: role.name, argument: response.trim() };
    } catch (err: any) {
      warnIfError(`courtEngine: opening statement from ${role.name} failed`, err);
      openingError = err;
      return { roleId: role.id, roleName: role.name, argument: `[${role.name} could not present opening statement]` };
    }
  };

  // W-09: Progress indicator for court mode (15+ LLM calls total).
  // Always write progress to stderr so --json, stdout pipes, and MCP stdio stay clean.
  const courtProgress = (msg: string) => {
    if (!isQuiet()) console.error(`  [court] ${msg}...`);
  };

  courtProgress("Phase 1/4: Opening statements");
  const defenderRole = roles.find((r) => r.stance === "defender");
  const defenderOpening = defenderRole ? await runOpening(defenderRole) : null;
  const steelman =
    defenderOpening && !defenderOpening.argument.startsWith("[") ? defenderOpening.argument : undefined;

  const otherRoles = roles.filter((r) => r !== defenderRole);
  const otherOpenings = await withConcurrency(
    otherRoles.map((role) => () => runOpening(role, steelman)),
    COURT_CONCURRENCY,
  );

  // Preserve original role order in the openings array.
  const openingById = new Map<string, { roleId: string; roleName: string; argument: string }>();
  if (defenderOpening) openingById.set(defenderOpening.roleId, defenderOpening);
  for (const o of otherOpenings) openingById.set(o.roleId, o);
  const openings = roles
    .map((r) => openingById.get(r.id))
    .filter((o): o is { roleId: string; roleName: string; argument: string } => Boolean(o));

  // With no arguments on record, further calls would only repeat the same failure.
  const hasArguments = openingsDelivered > 0;

  // ─── Phase 2: Cross-Examination (single call) ───────────────────
  courtProgress("Phase 2/4: Cross-examination");
  let crossExam: { keyConflicts: any[]; openQuestions: string[] };
  try {
    if (!hasArguments) throw openingError;
    const { system, user } = buildCrossExaminationPrompt(openings, idea);
    const crossResponse = await provider.complete(user, {
      system,
      temperature: 0.3,
      maxTokens: 2048,
    });
    // The model may return valid JSON of the wrong shape — normalise before later phases map over it.
    const parsedCross = extractJSON<{ keyConflicts?: unknown; openQuestions?: unknown }>(crossResponse);
    crossExam = {
      keyConflicts: Array.isArray(parsedCross?.keyConflicts) ? parsedCross.keyConflicts : [],
      openQuestions: Array.isArray(parsedCross?.openQuestions) ? (parsedCross.openQuestions as string[]) : [],
    };
  } catch (err: any) {
    warnIfError("courtEngine: cross-examination failed", err);
    crossExam = { keyConflicts: [], openQuestions: [] };
  }

  // ─── Phase 3: Rebuttals (rate-limited parallel) ─────────────────
  // Include skeptics, defenders, and user-perspective roles in rebuttals
  // (all three stances have strong reason to respond to cross-examination).
  const rebuttalRoles = roles.filter(
    (r) => hasArguments && (r.stance === "skeptic" || r.stance === "defender" || r.stance === "user"),
  );
  courtProgress(`Phase 3/4: Rebuttals (${rebuttalRoles.length} roles)`);

  const rebuttalTasks = rebuttalRoles.map((role) => async () => {
    try {
      const { system, user } = buildRebuttalPrompt(role, openings, crossExam);
      const response = await provider.complete(user, {
        system,
        temperature: 0.5,
        maxTokens: 768,
      });
      return {
        roleId: role.id,
        roleName: role.name,
        argument: response.trim(),
      };
    } catch (err: any) {
      warnIfError(`courtEngine: rebuttal from ${role.name} failed`, err);
      return {
        roleId: role.id,
        roleName: role.name,
        argument: `[${role.name} could not present rebuttal]`,
      };
    }
  });

  const rebuttals = await withConcurrency(rebuttalTasks, COURT_CONCURRENCY);

  // ─── Phase 4: Final Verdict (single call) ────────────────────────
  courtProgress("Phase 4/4: Verdict synthesis");
  let courtDebate: EnhancedCourtDebate;
  let reportVerdict: Verdict = "unclear";
  let brutalTakeaway: string | undefined;

  try {
    if (!hasArguments) throw openingError;
    const { system, user } = buildVerdictPrompt(
      openings,
      crossExam,
      rebuttals,
      idea,
      research,
      { defenseArguments: options?.defenseArguments },
    );
    const verdictResponse = await provider.complete(user, {
      system,
      temperature: 0.3,
      maxTokens: 4096,
    });

    const parsed = extractJSON<any>(verdictResponse);
    if (isEmptyAnalysis(parsed)) throw new Error("The model did not return a usable verdict");

    // Build transcript for backward compat
    for (const o of openings) {
      transcript.push({ role: o.roleName, argument: o.argument });
    }
    for (const r of rebuttals) {
      transcript.push({ role: `${r.roleName} (rebuttal)`, argument: r.argument });
    }

    courtDebate = {
      ideaSnapshot: parsed.ideaSnapshot ?? {
        idea: idea.idea,
        targetUser: idea.targetUsers?.join(", ") ?? "",
        market: idea.market ?? "",
        stage: idea.stage ?? "",
        keyPromise: "",
      },
      assumptionsMap: parsed.assumptionsMap ?? [],
      roleArguments: parsed.roleArguments?.length > 0
        ? parsed.roleArguments
        : [
            ...openings.map((o) => ({ roleId: o.roleId, roleName: o.roleName, argument: o.argument })),
            ...rebuttals.map((r) => ({ roleId: `${r.roleId}-rebuttal`, roleName: `${r.roleName} Rebuttal`, argument: r.argument })),
          ],
      crossExamination: parsed.crossExamination ?? crossExam.keyConflicts.map((c) => c.conflict).join("; "),
      evidenceAudit: parsed.evidenceAudit ?? "",
      verdictDetail: parsed.verdictDetail ?? "",
      killTests: parsed.killTests ?? [],
      scoresDetailed: parsed.scoresDetailed ?? [],
      nextActions: parsed.nextActions ?? [],
      competitorLandscape: parsed.competitorLandscape,
      nicheOpportunities: parsed.nicheOpportunities,
    };

    reportVerdict = mapVerdict(parsed.verdictDetail ?? "");
    if (typeof parsed.brutalTakeaway === "string") brutalTakeaway = parsed.brutalTakeaway;
  } catch (err: any) {
    // Fallback — construct minimal debate from openings + rebuttals
    warnIfError("courtEngine: verdict synthesis failed", err);
    warnings.push("Verdict synthesis failed — report contains partial debate only.");
    // No argument was ever made and there is no verdict: nothing was produced.
    if (!hasArguments) failureReason = err?.message || String(err);
    for (const o of openings) {
      transcript.push({ role: o.roleName, argument: o.argument });
    }

    courtDebate = {
      ideaSnapshot: { idea: idea.idea, targetUser: "", market: "", stage: "", keyPromise: "" },
      assumptionsMap: [],
      roleArguments: [
        ...openings.map((o) => ({ roleId: o.roleId, roleName: o.roleName, argument: o.argument })),
        ...rebuttals.map((r) => ({ roleId: `${r.roleId}-rebuttal`, roleName: `${r.roleName} Rebuttal`, argument: r.argument })),
      ],
      crossExamination: crossExam.keyConflicts.map((c) => c.conflict).join("; "),
      evidenceAudit: "Verdict parsing failed. Evidence audit unavailable.",
      verdictDetail: "Court debate encountered an error during verdict synthesis.",
      killTests: [],
      scoresDetailed: [],
      nextActions: ["Retry the court analysis with a shorter idea description."],
      competitorLandscape: research?.competitorLandscape,
      nicheOpportunities: research?.nicheOpportunities,
    };
    reportVerdict = "unclear";
  }

  const verdictText = courtDebate.verdictDetail || "Court debate completed.";

  // W-04: Build Scorecard from scoresDetailed for quantitative comparison.
  const courtScores = buildCourtScorecard(courtDebate.scoresDetailed);
  const unassessed = courtScores
    ? (Object.keys(courtScores) as (keyof Scorecard)[]).filter((dim) => courtScores[dim] === 0)
    : [];

  // Court reaches its scores through debate rather than a single rubric call,
  // but the honesty requirement is the same: the judge's citations are checked
  // against the brief that was actually retrieved before any dimension is
  // allowed to read as evidence-backed.
  const { rubric: courtRubric, calibration } = verifyScoreProvenance(
    buildCourtRubric(courtDebate.scoresDetailed),
    research,
  );

  const report: GauntletReport = {
    id,
    createdAt: now,
    mode: "court",
    input: idea,
    verdict: reportVerdict,
    scores: courtScores,
    unassessedDimensions: unassessed.length > 0 ? unassessed : undefined,
    scoreRubric: courtRubric,
    calibration: courtScores ? calibration : undefined,
    court: {
      transcript,
      verdict: verdictText,
      unresolvedQuestions: crossExam.openQuestions,
    },
    courtDebate,
    brutalTakeaway,
    webResearch: research,
    partial: warnings.length > 0 || undefined,
    failureReason,
    warnings: warnings.length > 0 ? warnings : undefined,
    markdown: "",
  };
  return report;
}

async function generateDomainRoles(idea: string, provider: LLMProvider): Promise<RoleDefinition[]> {
  const prompt = `Analyze the following startup idea: "${idea}"
Determine which business/technical domain it belongs to (e.g. Healthcare, Web3/Crypto, Enterprise SaaS, AI/ML, Consumer Marketplace, Biotech, Hardware).
Then, propose 1 to 2 specialized domain expert critique roles (with 'skeptic' stance) that would be highly relevant to audit this specific domain.
For example, for Biotech, you could propose "FDA/Regulatory Consultant" or "Clinical Trials Assessor".
For each role, provide:
- id (string: e.g. "healthcare-compliance-skeptic")
- name (string: e.g. "Healthcare Compliance Skeptic")
- stance (must be "skeptic")
- mandate (string: what they challenge)
- mustAddress (array of 3-4 specific questions they challenge)

Return ONLY a JSON array of these roles. No markdown code blocks, no other text.`;

  try {
    const response = await provider.complete(prompt, { temperature: 0.2, maxTokens: 1024 });
    const parsed = extractJSON<RoleDefinition[]>(response);
    if (Array.isArray(parsed)) {
      return parsed.filter(r => r && r.id && r.name && r.mandate && Array.isArray(r.mustAddress));
    }
  } catch (err: any) {
    // Silent fallback
    warnIfError("courtEngine: domain role generation failed", err);
  }
  return [];
}

/**
 * Merge custom roles into default roles.
 * Custom roles with matching IDs replace defaults; new roles are appended.
 */
function mergeRoles(
  defaults: RoleDefinition[],
  custom?: RoleDefinition[],
): RoleDefinition[] {
  if (!custom || custom.length === 0) return defaults;

  const customIds = new Set(custom.map((r) => r.id));
  const kept = defaults.filter((r) => !customIds.has(r.id));
  return [...kept, ...custom];
}

/** Judge dimension names -> Scorecard keys, shared by both court score builders. */
const COURT_DIMENSION_MAP: Record<string, keyof Scorecard> = {
  clarity: "clarity", pain: "pain", differentiation: "differentiation",
  buildability: "buildability", distribution: "distribution",
  monetization: "monetization", evidence: "evidence",
};

/**
 * Convert the judge's per-dimension detail into the keyed rubric shape the
 * report renders and `verifyScoreProvenance` consumes.
 *
 * Court emits an array keyed by free-text dimension names; quick mode emits an
 * object. Normalising here means both modes render an identical Basis column.
 */
function buildCourtRubric(
  scoresDetailed: EnhancedCourtDebate["scoresDetailed"],
): Partial<Record<keyof Scorecard, ScoreRubricEntry>> | undefined {
  if (!scoresDetailed || scoresDetailed.length === 0) return undefined;

  const out: Partial<Record<keyof Scorecard, ScoreRubricEntry>> = {};
  for (const s of scoresDetailed) {
    const key = COURT_DIMENSION_MAP[s.dimension?.toLowerCase?.()?.trim() ?? ""];
    if (!key) continue;
    const citations = Array.isArray(s.citations)
      ? s.citations.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
      : [];
    out[key] = {
      evidence: typeof s.reason === "string" ? s.reason : "",
      sensitivity: typeof s.sensitivity === "string" ? s.sensitivity : "",
      // `basis` is intentionally absent — verifyScoreProvenance assigns it.
      ...(citations.length > 0 ? { citations } : {}),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * W-04: Build a Scorecard from courtDebate.scoresDetailed.
 * Maps LLM-provided dimension names to Scorecard keys, clamps to 1-10.
 * Dimensions the judge did not score stay 0 (outside the 1-10 scale) and are
 * reported as unassessed. Returns undefined if no scores found.
 */
function buildCourtScorecard(
  scoresDetailed: Array<{ dimension: string; score: number }>,
): Scorecard | undefined {
  if (!scoresDetailed || scoresDetailed.length === 0) return undefined;

  const clamp = (v: number) => Math.min(10, Math.max(1, Math.round(v)));
  const map = COURT_DIMENSION_MAP;

  const scorecard: Scorecard = {
    clarity: 0, pain: 0, differentiation: 0,
    buildability: 0, distribution: 0, monetization: 0, evidence: 0,
  };

  let found = 0;
  for (const s of scoresDetailed) {
    const key = map[s.dimension?.toLowerCase()?.trim()];
    if (key && typeof s.score === "number" && !isNaN(s.score)) {
      scorecard[key] = clamp(s.score);
      found++;
    }
  }

  return found > 0 ? scorecard : undefined;
}
