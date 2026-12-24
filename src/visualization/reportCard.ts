/**
 * Report Card — the verdict as a till receipt: scores are the line items, the
 * verdict is the stamp. 1200×630 (link-preview size), self-contained HTML with
 * no external assets, so it can be screenshotted or drawn by renderPng.
 */

import type { GauntletReport, Scorecard } from "../core/types.js";
import { overallScore } from "../core/scoring.js";

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** `ground` fills the card behind near-black text, so every one of them is light enough to read on. */
const VERDICT_STYLE: Record<string, { label: string; ground: string; stamp: string }> = {
  strong: { label: "STRONG", ground: "#3ddc84", stamp: "#0a7a3f" },
  promising_but_risky: { label: "PROMISING BUT RISKY", ground: "#ffc93c", stamp: "#b45309" },
  unclear: { label: "UNCLEAR", ground: "#a9c7ff", stamp: "#1d4ed8" },
  needs_real_evidence: { label: "NEEDS REAL EVIDENCE", ground: "#ffa64d", stamp: "#c2410c" },
  weak: { label: "WEAK", ground: "#ff6b4a", stamp: "#d11a1a" },
  pivot_recommended: { label: "PIVOT", ground: "#c4a7ff", stamp: "#6d28d9" },
};

const SCORECARD_KEYS: (keyof Scorecard)[] = [
  "clarity", "pain", "differentiation", "buildability",
  "distribution", "monetization", "evidence",
];

/** Map court's free-form scoresDetailed onto the 7 Scorecard dimensions. */
function scorecardFromDetailed(detailed: Array<{ dimension: string; score: number }>): Scorecard {
  const base: Scorecard = {
    clarity: 0, pain: 0, differentiation: 0, buildability: 0,
    distribution: 0, monetization: 0, evidence: 0,
  };
  for (const d of detailed) {
    const key = SCORECARD_KEYS.find((k) => d.dimension?.toLowerCase().includes(k));
    if (key) base[key] = clamp(d.score);
  }
  return base;
}

function clamp(n: number): number {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(10, Math.round(v)));
}

interface CardData {
  idea: string;
  verdict: string;
  scores?: Scorecard;
  unassessed: (keyof Scorecard)[];
  takeaway: string;
  risks: string[];
}

function extractCardData(report: GauntletReport): CardData {
  const idea = report.input?.idea ?? "";
  const verdict = report.verdict ?? "unclear";

  let scores = report.scores;
  if (!scores && report.courtDebate?.scoresDetailed?.length) {
    scores = scorecardFromDetailed(report.courtDebate.scoresDetailed);
  }

  const firstSentence = (s?: string) => s?.split(/(?<=[.!?])\s/)[0]?.trim();
  const takeaway =
    report.brutalTakeaway ??
    report.quickReport?.oneLineVerdict ??
    report.coreInsight ??
    firstSentence(report.courtDebate?.verdictDetail) ??
    "";

  let risks: string[] = [];
  if (report.risks?.length) risks = report.risks.map((r) => r.title);
  else if (report.courtDebate?.killTests?.length) risks = report.courtDebate.killTests.map((k) => k.title);
  else if (report.userSynthesis?.recurringObjections?.length) risks = report.userSynthesis.recurringObjections;

  return {
    idea,
    verdict,
    scores,
    unassessed: report.unassessedDimensions ?? [],
    takeaway,
    risks: risks.filter(Boolean).slice(0, 3),
  };
}

export function generateReportCard(
  report: GauntletReport,
  facts?: { confirmed: number; checked: number },
): string {
  const d = extractCardData(report);
  const style = VERDICT_STYLE[d.verdict] ?? VERDICT_STYLE.unclear;
  const overall = d.scores ? overallScore(d.scores, d.unassessed) : null;

  const hero = d.takeaway || d.idea;
  const heroSize = hero.length > 150 ? 38 : hero.length > 100 ? 46 : hero.length > 80 ? 54 : 60;
  const row = (label: string, value: string) =>
    `<div class="row"><span>${label}</span><i></i><b>${value}</b></div>`;
  const items = d.scores
    ? SCORECARD_KEYS.map((k) => row(k[0].toUpperCase() + k.slice(1), d.unassessed.includes(k) ? "n/a" : String(clamp(d.scores![k])))).join("")
    : "";
  const paid = facts && facts.checked > 0
    ? `<div class="paid">${facts.confirmed} of ${facts.checked} cited facts<br>found at their source</div>`
    : `<div class="paid">Cheaper than<br>building it first</div>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>IdeaGauntlet Verdict</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: ${style.ground}; }
  .card { width: 1200px; height: 630px; background: ${style.ground}; color: #141414; position: relative; overflow: hidden; font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
  .left { position: absolute; left: 56px; top: 52px; bottom: 48px; width: 620px; display: flex; flex-direction: column; }
  .idea { font-size: 22px; line-height: 1.35; font-weight: 500; max-height: 60px; overflow: hidden; }
  .takeaway { margin: auto 0; font-size: ${heroSize}px; line-height: 1.06; font-weight: 800; letter-spacing: -0.025em; text-wrap: balance; }
  .risks { font-size: 19px; line-height: 1.3; font-weight: 500; }
  .risk { border-top: 2px solid #141414; padding: 9px 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .install { margin-top: 14px; font: 600 17px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .receipt { position: absolute; right: 64px; top: -24px; width: 372px; padding: 58px 32px 44px; background: #fff; transform: rotate(2.5deg); font: 500 20px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --z: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% 100% / 18.6px 100%; -webkit-mask: var(--z); mask: var(--z); }
  .shop { text-align: center; font-weight: 700; font-size: 22px; padding-bottom: 20px; }
  .row { display: flex; align-items: baseline; padding: 8px 0; }
  .row i { flex: 1; margin: 0 8px; border-bottom: 2px dotted #9a9a9a; }
  .rule { border-top: 2px dashed #141414; margin: 12px 0; }
  .total { font-size: 34px; font-weight: 700; }
  .paid { text-align: center; font-size: 17px; line-height: 1.45; padding-top: 6px; }
  .stamp { position: absolute; right: ${style.label.length > 8 ? 120 : 200}px; bottom: 24px; max-width: 340px; text-align: center; transform: rotate(-8deg); padding: 10px 20px; border: 7px solid ${style.stamp}; border-radius: 10px; color: ${style.stamp}; background: #fff; font-size: ${style.label.length > 8 ? 32 : 64}px; line-height: 1.05; font-weight: 900; letter-spacing: 0.02em; }
</style>
</head>
<body>
  <div class="card">
    <div class="left">
      <div class="idea">${d.takeaway ? escapeHtml(d.idea) : ""}</div>
      <div class="takeaway">${escapeHtml(hero)}</div>
      <div class="risks">${d.risks.map((r) => `<div class="risk">${escapeHtml(r)}</div>`).join("")}</div>
      <div class="install">npx skills add Thuong180702/IdeaGauntlet</div>
    </div>
    <div class="receipt">
      <div class="shop">IDEAGAUNTLET</div>
      ${items}
      ${overall !== null ? `<div class="rule"></div><div class="row total"><span>Overall</span><i style="border:0"></i><b>${overall}/10</b></div>` : ""}
      <div class="rule"></div>
      ${paid}
    </div>
    <div class="stamp">${escapeHtml(style.label)}</div>
  </div>
</body>
</html>`;
}
