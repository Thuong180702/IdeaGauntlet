import type { IntegrationFile } from "../types.js";
import { generateStandardSkills } from "../shared/generateStandardSkills.js";

export function buildAntigravityPluginManifest(version = "0.9.0"): string {
  return JSON.stringify(
    {
      name: "idea-gauntlet",
      displayName: "IdeaGauntlet",
      version,
      description:
        "Adversarial product idea stress-tester: quick critique, multi-role court debate, falsifiable assumption ledgers, synthetic users, and resource-fitted MVP plans.",
      author: {
        name: "Thuong180702",
        url: "https://github.com/Thuong180702",
      },
      homepage: "https://github.com/Thuong180702/IdeaGauntlet#readme",
      repository: "https://github.com/Thuong180702/IdeaGauntlet",
      suggestedPrompts: [
        "Use IdeaGauntlet court mode to stress-test my product idea with my budget and time constraints",
        "Build an IdeaGauntlet assumption ledger with numeric kill thresholds for this startup idea",
        "Run an IdeaGauntlet quick critique and tell me the single fastest test to disprove this idea this week",
      ],
    },
    null,
    2,
  );
}

/**
 * Generate a native Antigravity global plugin bundle under `plugins/idea-gauntlet/`.
 * Installs cleanly into `~/.gemini/config/plugins/idea-gauntlet/`.
 */
export function generateAntigravityPlugin(version = "0.9.0"): IntegrationFile[] {
  return [
    {
      path: "plugins/idea-gauntlet/plugin.json",
      description: "Antigravity plugin manifest for IdeaGauntlet",
      content: buildAntigravityPluginManifest(version) + "\n",
    },
    ...generateStandardSkills("plugins/idea-gauntlet/skills", "Antigravity"),
  ];
}

/**
 * Generate workspace-scoped skills under `.agents/skills/` (discovered natively by
 * Antigravity, Codex CLI, and other Agent Skills compatible tools).
 */
export function generateWorkspaceAgentSkills(): IntegrationFile[] {
  return generateStandardSkills(".agents/skills", "Workspace agent");
}
