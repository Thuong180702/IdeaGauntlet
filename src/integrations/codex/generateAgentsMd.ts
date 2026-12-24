import type { IntegrationFile } from "../types.js";
import { AGENT_NATIVE_PREAMBLE } from "../../workflows/formatters/formatForAgentInstructions.js";
import { getWorkflow } from "../../workflows/definitions.js";
import { generateStandardSkills } from "../shared/generateStandardSkills.js";

export function generateCodexConfig(): IntegrationFile[] {
  const court = getWorkflow("court");
  const quick = getWorkflow("quick");
  const users = getWorkflow("users");
  const mvp = getWorkflow("mvp");
  const compare = getWorkflow("compare");

  return [
    {
      path: "AGENTS.md",
      description: "Codex agent definitions for IdeaGauntlet",
      content: `# Codex Agents -- IdeaGauntlet

${AGENT_NATIVE_PREAMBLE}

## Evidence research in court mode

If web/search tools are available, perform a brief evidence scan before the court debate. Use citations or source names for factual market, competitor, pricing, regulatory, or trend claims. If web/search is unavailable, state that no live research was performed and continue as hypothesis-only analysis.

Court research roles:
- **Market Researcher**: Researches demand, market size, growth trends, and willingness-to-pay
- **Competitor Researcher**: Researches alternatives, pricing, positioning, and user reviews
- **Distribution Researcher**: Researches channels, communities, SEO, and sales paths
- **User Behavior Researcher**: Researches user complaints, workarounds, and switching costs
- **Privacy / Trust Researcher**: Researches privacy concerns, regulations, and trust issues

## Available workflows

### Quick Critique
${quick.purpose}

Output sections: ${quick.requiredHeadings.join(", ")}

### Court Mode
${court.purpose}

Roles:
${court.roles.map((r) => `- **${r.name}**: ${r.mandate}`).join("\n")}

Output sections: ${court.requiredHeadings.join(", ")}

### Assumption Ledger
Surface the 5-7 falsifiable assumptions this idea bets on, attach a concrete numeric kill threshold to each, design zero-code tests, and order by criticality x uncertainty x cheapness (cheapest idea-killing test first).

Output sections: This Idea Is Betting On, Test Order (Cheapest Idea-Killing Test First), Budget to De-Risk

### Synthetic Users
${users.purpose}

Output: ${users.sections.map((s) => `${s.heading} (${s.purpose})`).join("; ")}

### MVP Planning
${mvp.purpose}

Output sections: ${mvp.requiredHeadings.join(", ")}

### Idea Comparison
${compare.purpose}

Output sections: ${compare.requiredHeadings.join(", ")}
`,
    },
    {
      path: ".codex/config.toml",
      description: "Codex TOML configuration",
      content: `# IdeaGauntlet configuration for Codex CLI
# The agent-native skill in skills/gauntlet/SKILL.md and AGENTS.md run directly using
# Codex's own model — no IdeaGauntlet API key required.
#
# Optional: if you also want the IdeaGauntlet MCP server (requires an LLM API key in env),
# uncomment the block below:
#
# [mcp_servers.idea-gauntlet]
# command = "npx"
# args = ["-y", "idea-gauntlet", "mcp"]
`,
    },
    ...generateStandardSkills(".codex/skills", "Codex"),
  ];
}
