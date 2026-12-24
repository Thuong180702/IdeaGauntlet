import { describe, it, expect } from "vitest";
import { generateClaudeMd } from "../../src/integrations/claude/generateClaudeMd.js";
import { generateClaudeAgents } from "../../src/integrations/claude/generateAgents.js";

describe("Claude integration files", () => {
  describe("generateClaudeMd", () => {
    const files = generateClaudeMd();

    it("includes the agent-native no-CLI-first rule", () => {
      const content = files[0].content;
      expect(content).toContain("Do not run the `idea-gauntlet` CLI first");
      expect(content).toContain("execute the workflow natively");
    });

    it("does NOT contain CLI-first examples", () => {
      const content = files[0].content;
      // It may mention CLI as optional/advanced, but not as the default path
      expect(content).not.toMatch(/Run `idea-gauntlet court/);
    });

    it("includes no-tool-required clarification", () => {
      const content = files[0].content;
      expect(content).toContain("does not require a runtime tool named");
    });

    it("includes court research layer wording", () => {
      const content = files[0].content;
      expect(content).toContain("evidence scan");
      expect(content).toContain("research brief");
    });
  });

  describe("generateClaudeAgents", () => {
    const files = generateClaudeAgents();

    it("generates agents for all court roles", () => {
      const agentPaths = files.map((f) => f.path);
      expect(agentPaths).toContain(".claude/agents/market-skeptic.md");
      expect(agentPaths).toContain(".claude/agents/judge.md");
    });

    it("each agent includes the agent-native preamble", () => {
      for (const file of files) {
        expect(file.content).toContain("Do not run the `idea-gauntlet` CLI first");
      }
    });

    it("no agent tells the model to run CLI", () => {
      for (const file of files) {
        expect(file.content).not.toMatch(/run `idea-gauntlet/);
      }
    });

    it("uses valid Claude Code subagent frontmatter (name, description, model string)", () => {
      for (const file of files) {
        expect(file.content).toMatch(/^---\nname: [a-z0-9-]+\ndescription: ".+"\nmodel: sonnet\n---\n/);
        expect(file.content).not.toContain("instructions: |");
      }
    });
  });
});
