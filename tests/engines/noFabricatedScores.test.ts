/** Core modes must not present hard-coded values as findings when the model fails or omits something. */
import { describe, it, expect } from "vitest";
import { runImmuneEngine } from "../../src/engines/immuneEngine.js";
import { runMvpPlanner } from "../../src/engines/mvpPlanner.js";
import { runUserLab } from "../../src/engines/syntheticUserLab.js";
import { runCourtEngine } from "../../src/engines/courtEngine.js";
import { runCompareEngine } from "../../src/engines/compareEngine.js";
import { runBatchEngine } from "../../src/engines/batchEngine.js";
import { runEnsemble } from "../../src/engines/ensembleEngine.js";
import { buildReport } from "../../src/core/report.js";
import { generateHtmlReport } from "../../src/visualization/htmlReport.js";
import { assertAnalysisProduced, AnalysisFailedError } from "../../src/core/analysisError.js";
import type { GauntletReport, IdeaInput, LLMProvider } from "../../src/core/types.js";

const IDEA: IdeaInput = { idea: "Inventory app for small cafes" };
const OFF = { enableSearch: false };
const down: LLMProvider = { kind: "custom", complete: async () => { throw new Error("401 unauthorized"); } };
const answering = (value: unknown): LLMProvider => ({ kind: "custom", complete: async () => JSON.stringify(value) });

describe("when the model call fails", () => {
  const modes: Array<[string, () => Promise<GauntletReport>]> = [
    ["quick", () => runImmuneEngine(IDEA, down, OFF)],
    ["court", () => runCourtEngine(IDEA, down, OFF)],
    ["users", () => runUserLab(IDEA, down, 4, OFF)],
    ["mvp", () => runMvpPlanner(IDEA, down, OFF)],
    ["compare", () => runCompareEngine([IDEA, { idea: "Dog groomer CRM" }], down, OFF)],
  ];

  for (const [name, run] of modes) {
    it(`${name}: reports the cause and carries no score, plan or ranking`, async () => {
      const report = await run();
      expect(report.partial).toBe(true);
      expect(report.failureReason).toContain("401 unauthorized");
      expect(report.scores).toBeUndefined();
      expect(report.mvpPlan).toBeUndefined();
      expect(report.comparison).toBeUndefined();
      expect(report.verdict).toBe("unclear");
      expect(buildReport(report)).not.toMatch(/\d\/10/);
      expect(() => assertAnalysisProduced(report)).toThrow(AnalysisFailedError);
    });
  }

  it("batch counts the idea as failed", async () => {
    const result = await runBatchEngine([IDEA], down, "quick", OFF);
    expect(result).toMatchObject({ succeeded: 0, failed: 1 });
    expect(result.results[0].error).toContain("401 unauthorized");
  });

  it("ensemble does not let a dead model vote", async () => {
    const result = await runEnsemble({ idea: IDEA.idea, mode: "quick", providers: [down, down], enableSearch: false });
    expect(result.reports).toHaveLength(0);
    expect(result.consensusVerdict).toBe("all_models_failed");
  });
});

describe("when the model omits scores", () => {
  it("quick: marks the missing dimensions unassessed and excludes them from Overall", async () => {
    const report = await runImmuneEngine(IDEA, answering({ oneLineVerdict: "Hard sell", scores: { pain: 9, clarity: 9 } }), OFF);
    expect(report.unassessedDimensions).toEqual(["differentiation", "buildability", "distribution", "monetization"]);
    expect(buildReport(report)).toContain("| Buildability | — |");
    expect(buildReport(report)).toContain("| **Overall** | **9/10** |");
  });

  it("quick: has no scorecard when the model scored nothing", async () => {
    const report = await runImmuneEngine(IDEA, answering({ oneLineVerdict: "Hard sell" }), OFF);
    expect(report.scores).toBeUndefined();
    expect(report.failureReason).toBeUndefined();
    expect(() => assertAnalysisProduced(report)).not.toThrow();
  });

  it("quick: a missing clarity score does not trigger a pivot verdict", async () => {
    const report = await runImmuneEngine(IDEA, answering({ scores: { pain: 5, distribution: 5, monetization: 5, evidence: 1 } }), OFF);
    expect(report.verdict).not.toBe("pivot_recommended");
  });

  it("court: marks the missing dimensions unassessed", async () => {
    const report = await runCourtEngine(IDEA, answering({
      verdictDetail: "Weak case", scoresDetailed: [{ dimension: "Pain", score: 8, reason: "r" }],
    }), OFF);
    expect(report.scores?.pain).toBe(8);
    expect(report.unassessedDimensions).toContain("clarity");
    expect(report.unassessedDimensions).not.toContain("pain");
  });

  it("html: shows no score for dimensions that have none", async () => {
    const court = await runCourtEngine(IDEA, answering({ verdictDetail: "Weak case", scoresDetailed: [] }), OFF);
    expect(generateHtmlReport(court)).toContain("No scores to visualize");
    const quick = await runImmuneEngine(IDEA, answering({ scores: { pain: 9, clarity: 9 } }), OFF);
    expect(generateHtmlReport(quick)).not.toMatch(/>\s*[05]\s*(<[^>]*>)?\s*\/\s*10/);
  });

  it("mvp: does not fill gaps with a stock plan", async () => {
    const report = await runMvpPlanner(IDEA, answering({ coreHypothesis: "Cafes will pay" }), OFF);
    const text = buildReport(report);
    expect(text).toContain("Cafes will pay");
    expect(text).not.toContain("14 days");
    expect(text).not.toContain("Fake-door landing page");
  });
});

it("caps the model's own evidence score when nothing was retrieved", async () => {
  const scores = { clarity: 7, pain: 7, differentiation: 7, buildability: 7, distribution: 7, monetization: 7, evidence: 9 };
  const report = await runImmuneEngine(IDEA, answering({ oneLineVerdict: "ok", scores }), OFF);
  expect(report.scores?.evidence).toBeLessThanOrEqual(2);
});
