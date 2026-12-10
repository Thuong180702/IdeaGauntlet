import type { IntegrationFile } from "../types.js";
import { AGENT_NATIVE_PREAMBLE } from "../../workflows/formatters/formatForAgentInstructions.js";
import { getWorkflow } from "../../workflows/definitions.js";

function yamlString(text: string): string {
  return JSON.stringify(text.replace(/\s+/g, " ").trim());
}

export function generateClaudeAgents(): IntegrationFile[] {
  const court = getWorkflow("court");
  const quick = getWorkflow("quick");

  const agents: IntegrationFile[] = [];

  // One agent per court role — standard Claude Code subagent format
  // (name, description, model string in frontmatter; system prompt in markdown body).
  for (const role of court.roles) {
    const mustAddress = role.mustAddress.map((m) => `- ${m}`).join("\n");
    agents.push({
      path: `.claude/agents/${role.id}.md`,
      description: `Claude Code subagent for ${role.name} role`,
      content: `---
name: ${role.id}
description: ${yamlString(`IdeaGauntlet ${role.name} (${role.stance}): ${role.mandate}`)}
model: sonnet
---

${AGENT_NATIVE_PREAMBLE}

You are the **${role.name}** (${role.stance}) in IdeaGauntlet.

${role.mandate}

## Must address
${mustAddress}
`,
    });
  }

  // Quick critique agent
  const quickRole = quick.roles[0];
  if (quickRole) {
    agents.push({
      path: ".claude/agents/quick-skeptic.md",
      description: "Claude Code subagent for quick critique Skeptic role",
      content: `---
name: quick-skeptic
description: ${yamlString(`IdeaGauntlet ${quickRole.name}: ${quickRole.mandate}`)}
model: sonnet
---

${AGENT_NATIVE_PREAMBLE}

You are the **${quickRole.name}** in IdeaGauntlet.

${quickRole.mandate}

## Must address
${quickRole.mustAddress.map((m) => `- ${m}`).join("\n")}
`,
    });
  }

  return agents;
}
