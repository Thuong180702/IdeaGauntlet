import type { IntegrationFile } from "../types.js";
import {
  AGENT_NATIVE_PREAMBLE,
  formatForAgentInstructions,
} from "../../workflows/formatters/formatForAgentInstructions.js";
import { getWorkflow } from "../../workflows/definitions.js";

export const ASSUMPTIONS_SKILL_INSTRUCTIONS = `${AGENT_NATIVE_PREAMBLE}

## Assumption Ledger (Falsifiability Engine)

**Purpose:** Surface the 5–7 most dangerous assumptions that must be TRUE for a product idea to work, design the cheapest no-code test that could prove each one FALSE, attach a concrete numeric kill threshold to every assumption, and rank tests by \`criticality × uncertainty × cheapness\`.
**When to use:** Right after a quick critique or court debate, before building an MVP — when a founder needs to know what to test this week and what exact number means "stop or pivot".

**Input guidance:**
- Ask for or incorporate founder resources (background, team, budget, weekly time, deadline, existing assets) if not provided. State what resources the test plan assumes.
- Treat founder claims as feasibility constraints, never as market evidence.

### Rules
1. **State falsifiable claims, not topics.**
   - BAD: "User demand"
   - GOOD: "Independent dental clinics will pay $299/mo flat rather than use a free spreadsheet or outsourced biller"
2. **Every assumption MUST have a numeric kill threshold** set *before* running the test.
   - BAD: "Low reply rate"
   - GOOD: "Fewer than 3 of 35 cold-outreach prospects send real redacted denials within 7 days"
3. **Zero-code tests first.** Prefer fake-door pages, concierge manual delivery, cold outreach with Loom teardowns, or data audits runnable in days — NOT "build an MVP".
4. **Compute test order strictly:** score each assumption by \`criticality (fatal=3, major=2, minor=1) × uncertainty (low confidence=3, medium=2, high=1) × cheapness (<=3 effort=3, <=10=2, >10=1 where effort = days + costUsd/100)\`. Run highest priority first (cheapest idea-killing test first).
5. **Sum the budget to de-risk:** show total days and dollars to resolve all \`FATAL\` assumptions vs. the full ledger.

### Required headings
- This Idea Is Betting On
- Test Order (Cheapest Idea-Killing Test First)
- Budget to De-Risk`;

export interface SkillSpec {
  id: string;
  description: string;
  body: string;
}

export function getStandardSkillSpecs(): SkillSpec[] {
  const quick = getWorkflow("quick");
  const court = getWorkflow("court");
  const users = getWorkflow("users");
  const mvp = getWorkflow("mvp");
  const compare = getWorkflow("compare");

  return [
    {
      id: "gauntlet-quick",
      description:
        "Run a fast adversarial critique of a product idea with scorecard, evidence provenance, top failure modes, and fastest kill test.",
      body: formatForAgentInstructions(quick, "quick"),
    },
    {
      id: "gauntlet-court",
      description:
        "Run a structured 4-phase court debate (Steelman opening, 6+ specialist skeptics, cross-examination, evidence audit, and judge verdict) on a product idea.",
      body: formatForAgentInstructions(court, "court"),
    },
    {
      id: "gauntlet-assumptions",
      description:
        "Build a falsifiable Assumption Ledger with numeric kill thresholds, zero-code validation tests, and cheapest-idea-killing-test-first priority order.",
      body: ASSUMPTIONS_SKILL_INSTRUCTIONS,
    },
    {
      id: "gauntlet-users",
      description:
        "Generate realistic synthetic user personas with workarounds, objections, willingness to pay, and interview questions (fictional archetypes, not real research).",
      body: formatForAgentInstructions(users, "users"),
    },
    {
      id: "gauntlet-mvp",
      description:
        "Generate an aggressive, resource-fitted MVP validation plan focused on what NOT to build, cheap experiments, kill criteria, and pivots.",
      body: formatForAgentInstructions(mvp, "mvp"),
    },
    {
      id: "gauntlet-compare",
      description:
        "Compare multiple product ideas side-by-side across key viability dimensions to decide which one to validate first.",
      body: formatForAgentInstructions(compare, "compare"),
    },
  ];
}

/**
 * Generate SKILL.md files for all 6 IdeaGauntlet workflows under a target base directory.
 * Example baseDir values:
 *   - ".claude/skills"
 *   - ".codex/skills"
 *   - ".agents/skills"
 *   - "plugins/idea-gauntlet/skills"
 *   - "skills"
 */
export function generateStandardSkills(baseDir: string, labelPrefix = "Agent"): IntegrationFile[] {
  const cleanBase = baseDir.replace(/\/+$/, "");
  return getStandardSkillSpecs().map((spec) => ({
    path: `${cleanBase}/${spec.id}/SKILL.md`,
    description: `${labelPrefix} skill for ${spec.id}`,
    content: `---
name: ${spec.id}
description: ${spec.description}
---

${spec.body}
`,
  }));
}
