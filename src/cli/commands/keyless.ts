/**
 * Commands that need no model and no API key: gather facts, check facts, draw the card.
 * They are what the agent skill calls, so the host's model reasons and code supplies the evidence.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { performResearch } from "../../search/searchOrchestrator.js";
import { checkFacts, formatFactCheck } from "../../core/factCheck.js";
import { generateReportCard } from "../../visualization/reportCard.js";
import { renderPng } from "../../visualization/renderPng.js";
import { loadIdeaInput } from "../../utils/loadIdeaFile.js";
import { safeWriteOutput } from "../../utils/safeWrite.js";
import type { GauntletReport } from "../../core/types.js";

const list = (value: unknown): string[] => (value === undefined ? [] : [value].flat().map(String));

function write(output: unknown, content: string | Uint8Array, label: string): void {
  const r = safeWriteOutput(output as string | undefined, content, label);
  if (!r.ok) throw new Error(r.message);
}

export async function researchCommand(ideaArg: string, options: Record<string, unknown>): Promise<void> {
  const idea = loadIdeaInput(ideaArg);
  const brief = await performResearch({ idea, market: options.market as string | undefined }, "quick", {
    queries: list(options.query),
    urls: list(options.url),
  });
  write(options.output, options.json ? JSON.stringify(brief, null, 2) : brief.summary, "Research");
}

export async function verifyCommand(file: string, options: Record<string, unknown>): Promise<void> {
  const result = await checkFacts(readFileSync(file, "utf-8"));
  write(options.output, options.json ? JSON.stringify(result, null, 2) : formatFactCheck(result), "Fact check");
  if (result.notFound + result.unreachable > 0) process.exitCode = 1;
}

const score = z.number().min(0).max(10);
const VerdictFile = z.object({
  idea: z.string().min(1),
  verdict: z.enum(["strong", "promising_but_risky", "unclear", "needs_real_evidence", "weak", "pivot_recommended"]),
  takeaway: z.string().default(""),
  risks: z.array(z.string()).default([]),
  scores: z.object({
    clarity: score, pain: score, differentiation: score, buildability: score,
    distribution: score, monetization: score, evidence: score,
  }).partial().default({}),
});

export async function cardCommand(file: string, options: Record<string, unknown>): Promise<void> {
  const parsed = VerdictFile.safeParse(JSON.parse(readFileSync(file, "utf-8")));
  if (!parsed.success) {
    throw new Error(`${file} is not a valid verdict file:\n${parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")}`);
  }
  const v = parsed.data;
  const dims = ["clarity", "pain", "differentiation", "buildability", "distribution", "monetization", "evidence"] as const;
  const report: GauntletReport = {
    id: "card", createdAt: new Date().toISOString(), mode: "quick", markdown: "",
    input: { idea: v.idea }, verdict: v.verdict, brutalTakeaway: v.takeaway,
    risks: v.risks.map((title) => ({ title, severity: "high" as const, explanation: "" })),
    scores: Object.keys(v.scores).length > 0 ? { clarity: 0, pain: 0, differentiation: 0, buildability: 0, distribution: 0, monetization: 0, evidence: 0, ...v.scores } : undefined,
    unassessedDimensions: dims.filter((d) => v.scores[d] === undefined),
  };
  // The stamp comes from running the check here, never from the verdict file.
  const facts = options.report ? await checkFacts(readFileSync(String(options.report), "utf-8")) : undefined;
  const html = generateReportCard(report, facts && { confirmed: facts.confirmed, checked: facts.confirmed + facts.notFound + facts.unreachable });

  const output = String(options.output ?? "idea-card.png");
  if (!/\.png$/i.test(output)) return write(output, html, "Card");
  let png: Uint8Array;
  try {
    png = await renderPng(html);
  } catch (err: any) {
    const fallback = output.replace(/\.png$/i, ".html");
    write(fallback, html, "Card");
    console.error(`Could not draw a PNG (${String(err?.message ?? err).split("\n")[0]}). Open ${fallback} and take a screenshot, or run: npx playwright install chromium`);
    return;
  }
  write(output, png, "Card");
}
