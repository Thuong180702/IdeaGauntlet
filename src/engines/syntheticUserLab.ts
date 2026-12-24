import { isEmptyAnalysis } from "../core/analysisError.js";
import { randomUUID } from "node:crypto";
import type {
  LLMProvider,
  IdeaInput,
  GauntletReport,
  SyntheticPersona,
  Verdict,
  EnhancedPersona,
  UserSynthesis,
  Scorecard,
} from "../core/types.js";
import { extractJSON } from "../utils/jsonRepair.js";
import { performResearch } from "../search/searchOrchestrator.js";
import type { ResearchBrief } from "../search/types.js";
import { warnIfError } from "../utils/warn.js";
import { buildSafeUserMessage, IDEA_INJECTION_SYSTEM } from "../utils/promptGuard.js";
import { computeVerdict } from "../core/verdictMapping.js";

export async function runUserLab(
  idea: IdeaInput,
  provider: LLMProvider,
  count: number = 6,
  options?: { enableSearch?: boolean; research?: ResearchBrief },
): Promise<GauntletReport> {
  if (!idea?.idea?.trim()) {
    throw new Error("A non-empty product idea is required for user lab mode.");
  }
  // Clamp count to a sensible range.
  const safeCount = Math.min(Math.max(1, Math.floor(count)), 12);

  const id = randomUUID();
  const now = new Date().toISOString();

  // Web research — always-on unless explicitly disabled
  let research: ResearchBrief | undefined;
  const warnings: string[] = [];
  if (options?.enableSearch !== false) {
    try {
      research = options?.research ?? await performResearch(idea, "users");
    } catch (err: any) {
      warnIfError("syntheticUserLab: web research failed", err);
      warnings.push("Web research failed — personas based on LLM knowledge only.");
    }
  }

  const researchContext = research?.summary ?? "";
  const systemPrompt = `You are a Synthetic User Generator for IdeaGauntlet.
Generate ${safeCount} diverse fictional user archetypes. Each persona must be clearly labeled as fictional.

${researchContext}

For each persona include:
- name (string)
- archetype (string, e.g., "Busy Professional", "Price-Sensitive Student")
- segmentDescription (string — what segment they represent)
- context (string — their current situation)
- currentWorkaround (string — what they do now instead of this product — if competitors exist, name the specific competitor tool they use)
- triggerEvent (string — what would make them try the product)
- desiredOutcome (string — what they want to achieve)
- primaryObjection (string — why they might not use it)
- switchingCost (string — what makes it hard to switch from current solution)
- willingnessToPay ("none" | "low" | "medium" | "high")
- adoptionBlocker (string — the single biggest reason they won't adopt)
- likelyChurnReason (string — why they would stop using it)
- quote (string — a realistic quote in their voice, mentioning competitor if relevant)
- interviewQuestion (string — what to ask them in a real interview)

IMPORTANT: If the web research brief mentions competitors, each persona MUST reference at least one real competitor by name in their currentWorkaround or quote. Personas should react to real competitors — not pretend they don't exist. If the market is saturated, include personas from underserved segments that competitors miss.

Also return a synthesis object with:
- recurringObjections (string[] — objections that appear across personas)
- surprisingSegments (string[] — segments you didn't expect to care)
- segmentsLikelyToCare (string[] — segments most likely to adopt)
- segmentsUnlikelyToCare (string[] — segments unlikely to adopt)
- interviewQuestions (string[] — top 5 questions for real user interviews)
- fakeDoorTestIdeas (string[] — 2-3 fake-door test ideas)
- overallWillingnessToPayScore (number 1-10 — aggregate score across personas)
- adoptionLikelihoodScore (number 1-10 — how likely the target segment is to adopt)
- differentiationScore (number 1-10 — how differentiated the product is vs workarounds)

Return a JSON object with keys: "users" (array), "synthesis" (object). Only valid JSON.
IMPORTANT: These are fictional archetypes for hypothesis generation.
${IDEA_INJECTION_SYSTEM}`;

  const userMessage = buildSafeUserMessage(idea, [
    idea.targetUsers ? `Target users: ${idea.targetUsers.join(", ")}` : "",
    ``,
    `Generate ${safeCount} fictional user archetypes with synthesis as JSON.`,
  ]);

  let users: SyntheticPersona[] = [];
  let enhancedUsers: EnhancedPersona[] = [];
  let synthesis: UserSynthesis | undefined;
  let scores: Scorecard | undefined;
  let failureReason: string | undefined;

  try {
    const response = await provider.complete(userMessage, {
      system: systemPrompt,
      temperature: 0.5,
      maxTokens: 4096,
    });
    const parsed = extractJSON<any>(response);
    if (isEmptyAnalysis(parsed)) throw new Error("The model did not return any synthetic users");

    // Build basic SyntheticPersona[] for backward compat
    const rawUsers: any[] = (parsed.users ?? []).slice(0, safeCount);
    users = rawUsers.map((u: any) => ({
      name: u.name ?? "Unknown",
      archetype: u.archetype ?? "Unknown",
      goal: u.desiredOutcome ?? u.goal ?? "",
      currentWorkaround: u.currentWorkaround ?? "",
      triggerToTry: u.triggerEvent ?? u.triggerToTry ?? "",
      primaryObjection: u.primaryObjection ?? "",
      willingnessToPay: (u.willingnessToPay ?? "none") as any,
      likelyChurnReason: u.likelyChurnReason ?? "",
      quote: u.quote ?? "",
      interviewQuestion: u.interviewQuestion ?? "",
    }));

    enhancedUsers = rawUsers.map((u: any) => ({
      name: u.name ?? "Unknown",
      archetype: u.archetype ?? "Unknown",
      segmentDescription: u.segmentDescription ?? "",
      context: u.context ?? "",
      currentWorkaround: u.currentWorkaround ?? "",
      triggerEvent: u.triggerEvent ?? u.triggerToTry ?? "",
      desiredOutcome: u.desiredOutcome ?? u.goal ?? "",
      primaryObjection: u.primaryObjection ?? "",
      switchingCost: u.switchingCost ?? "",
      willingnessToPay: (u.willingnessToPay ?? "none") as any,
      adoptionBlocker: u.adoptionBlocker ?? "",
      likelyChurnReason: u.likelyChurnReason ?? "",
      quote: u.quote ?? "",
      interviewQuestion: u.interviewQuestion ?? "",
    }));

    if (parsed.synthesis) {
      synthesis = {
        recurringObjections: parsed.synthesis.recurringObjections ?? [],
        surprisingSegments: parsed.synthesis.surprisingSegments ?? [],
        segmentsLikelyToCare: parsed.synthesis.segmentsLikelyToCare ?? [],
        segmentsUnlikelyToCare: parsed.synthesis.segmentsUnlikelyToCare ?? [],
        interviewQuestions: parsed.synthesis.interviewQuestions ?? [],
        fakeDoorTestIdeas: parsed.synthesis.fakeDoorTestIdeas ?? [],
      };

      // Derive a meaningful scorecard from LLM-provided synthesis scores + persona signals.
      const wtpScore = clampScore(parsed.synthesis.overallWillingnessToPayScore ?? deriveWtpScore(users));
      const adoptionScore = clampScore(parsed.synthesis.adoptionLikelihoodScore ?? 5);
      const diffScore = clampScore(parsed.synthesis.differentiationScore ?? 5);
      const objectionPenalty = Math.min(synthesis.recurringObjections.length * 0.5, 2);

      // Users mode does not evaluate clarity or buildability — do NOT fake them.
      // They are reported as unassessed (see unassessedDimensions below) and
      // excluded from the overall/benchmark rather than filled with a constant.
      scores = {
        clarity: 0,
        pain: clampScore(adoptionScore + (synthesis.surprisingSegments.length > 0 ? 1 : 0)),
        differentiation: diffScore,
        buildability: 0,
        distribution: clampScore(adoptionScore - objectionPenalty),
        monetization: wtpScore,
        evidence: clampScore(parsed.synthesis.fakeDoorTestIdeas?.length > 0 ? 3 : 1),
      };
    }
  } catch (err: any) {
    warnIfError("syntheticUserLab: LLM response failed", err);
    users = [];
    enhancedUsers = [];
    scores = undefined;
    failureReason = err?.message || String(err);
    warnings.push(`LLM response failed (${failureReason}) — no personas were produced.`);
  }

  // Compute a meaningful verdict from the scorecard (not always "unclear").
  const verdict = computeUsersVerdict(scores, users);

  const report: GauntletReport = {
    id,
    createdAt: now,
    mode: "users",
    input: idea,
    verdict,
    scores: scores,
    unassessedDimensions: scores ? ["clarity", "buildability"] : undefined,
    syntheticUsers: users,
    enhancedSyntheticUsers: enhancedUsers,
    userSynthesis: synthesis,
    nextActions: users.map(
      (u) => `Interview a real user like "${u.name}": ${u.interviewQuestion}`,
    ),
    webResearch: research,
    partial: warnings.length > 0 || undefined,
    failureReason,
    warnings: warnings.length > 0 ? warnings : undefined,
    markdown: "",
  };
  return report;
}

function clampScore(v: number): number {
  return Math.min(10, Math.max(1, Math.round(v)));
}

/**
 * Derive a willingness-to-pay aggregate score from persona WTP values.
 * none=1, low=3, medium=6, high=9
 */
function deriveWtpScore(users: SyntheticPersona[]): number {
  if (users.length === 0) return 3;
  const map: Record<string, number> = { none: 1, low: 3, medium: 6, high: 9 };
  const total = users.reduce((acc, u) => acc + (map[u.willingnessToPay] ?? 3), 0);
  return total / users.length;
}

/**
 * P1-4: Compute verdict via unified computeVerdict.
 * Users mode assesses pain, monetization, differentiation, distribution.
 * clarity + buildability are unassessed.
 */
function computeUsersVerdict(scores: Scorecard | undefined, users: SyntheticPersona[]): Verdict {
  if (!scores || users.length === 0) return "unclear";
  return computeVerdict({
    scores,
    unassessed: ["clarity", "buildability"],
  });
}
