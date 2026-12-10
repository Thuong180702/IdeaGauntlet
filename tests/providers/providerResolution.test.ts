import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { resolveProvider } from "../../src/providers/providerUtils.js";
import { runCourtEngine } from "../../src/engines/courtEngine.js";
import type { LLMProvider } from "../../src/core/types.js";

const ENV_KEYS = [
  "ANTHROPIC_API_KEY",
  "GROQ_API_KEY",
  "OPENAI_API_KEY",
  "GEMINI_API_KEY",
  "IDEAGAUNTLET_API_KEY",
  "IDEAGAUNTLET_BASE_URL",
  "IDEAGAUNTLET_MODEL",
  "IDEAGAUNTLET_PROVIDER",
];

describe("provider resolution (OpenAI & Gemini auto-detection)", () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of ENV_KEYS) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (saved[k] !== undefined) process.env[k] = saved[k];
      else delete process.env[k];
    }
  });

  it("auto-detects OPENAI_API_KEY when set", () => {
    process.env.OPENAI_API_KEY = "sk-test-openai-key";
    const resolved = resolveProvider({});
    expect(resolved).not.toBeNull();
    expect(resolved!.source).toBe("openai");
    expect(resolved!.provider.kind).toBe("openai");
  });

  it("auto-detects GEMINI_API_KEY when set", () => {
    process.env.GEMINI_API_KEY = "AIza-test-gemini-key";
    const resolved = resolveProvider({});
    expect(resolved).not.toBeNull();
    expect(resolved!.source).toBe("gemini");
    expect(resolved!.provider.kind).toBe("openai");
  });

  it("keeps IDEAGAUNTLET_API_KEY ahead of OPENAI_API_KEY", () => {
    process.env.IDEAGAUNTLET_API_KEY = "sk-custom-key";
    process.env.OPENAI_API_KEY = "sk-openai-key";
    const resolved = resolveProvider({});
    expect(resolved!.source).toBe("env");
  });
});

describe("courtEngine stdout cleanliness (JSON / MCP stdio safety)", () => {
  it("writes court progress to stderr and never pollutes stdout", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const mockProvider: LLMProvider = {
      kind: "custom",
      async complete() {
        return JSON.stringify({
          keyConflicts: [],
          openQuestions: [],
          verdict: "promising_but_risky",
          summary: "Test summary",
          scoresDetailed: [],
        });
      },
    };

    try {
      await runCourtEngine(
        { idea: "Test idea", mode: "court" },
        mockProvider,
        { enableSearch: false, autoDomainRoles: false },
      );
      expect(logSpy).not.toHaveBeenCalled();
      expect(errSpy).toHaveBeenCalled();
    } finally {
      logSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});

describe("repository native plugin manifests & root skills", () => {
  const repoRoot = resolve(process.cwd());

  it("ships valid Antigravity plugin.json at repo root with allowed top-level fields", () => {
    const p = resolve(repoRoot, "plugin.json");
    expect(existsSync(p)).toBe(true);
    const manifest = JSON.parse(readFileSync(p, "utf-8"));
    expect(manifest.name).toBe("idea-gauntlet");
    expect(Array.isArray(manifest.suggestedPrompts)).toBe(true);
    expect(manifest.suggestedPrompts.length).toBeLessThanOrEqual(3);
  });

  it("ships valid Claude Code .claude-plugin marketplace and plugin manifests", () => {
    const pluginPath = resolve(repoRoot, ".claude-plugin", "plugin.json");
    const marketPath = resolve(repoRoot, ".claude-plugin", "marketplace.json");
    expect(existsSync(pluginPath)).toBe(true);
    expect(existsSync(marketPath)).toBe(true);
    const market = JSON.parse(readFileSync(marketPath, "utf-8"));
    expect(market.plugins[0].name).toBe("idea-gauntlet");
    expect(market.plugins[0].source).toBe("./");
  });

  it("ships all 6 SKILL.md files under skills/", () => {
    const expected = [
      "gauntlet-quick",
      "gauntlet-court",
      "gauntlet-assumptions",
      "gauntlet-users",
      "gauntlet-mvp",
      "gauntlet-compare",
    ];
    for (const name of expected) {
      const skillPath = resolve(repoRoot, "skills", name, "SKILL.md");
      expect(existsSync(skillPath)).toBe(true);
      const text = readFileSync(skillPath, "utf-8");
      expect(text).toContain(`name: ${name}`);
    }
  });
});
