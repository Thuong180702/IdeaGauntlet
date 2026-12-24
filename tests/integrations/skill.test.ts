import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { generateStandardSkills } from "../../src/integrations/shared/generateStandardSkills.js";

const ROOT = resolve(__dirname, "../..");
const SKILL = resolve(ROOT, "skills/gauntlet");
const main = readFileSync(resolve(SKILL, "SKILL.md"), "utf-8");
const MODES = ["quick", "court", "assumptions", "users", "mvp", "compare", "gtm", "compete", "revenue", "founder", "interview", "pitch", "evolve", "compliance", "market"];

describe("the gauntlet skill", () => {
  it("is the only skill, so one install gives everything", () => {
    expect(readdirSync(resolve(ROOT, "skills"))).toEqual(["gauntlet"]);
  });

  it("has frontmatter that agents can load", () => {
    const m = main.match(/^---\nname: gauntlet\ndescription: (.+)\n---\n/);
    expect(m).not.toBeNull();
    expect(m![1].length).toBeLessThanOrEqual(1024);
    expect(m![1]).not.toMatch(/: /); // an unquoted colon-space breaks YAML
  });

  it("routes every mode to a section that exists", () => {
    for (const mode of MODES) {
      const row = main.match(new RegExp(`^\\| \`${mode}\` \\|.*\\((references/[\\w-]+\\.md)\\).*$`, "m"));
      expect(row, `no route for ${mode}`).not.toBeNull();
      const file = resolve(SKILL, row![1]);
      expect(existsSync(file), row![1]).toBe(true);
      expect(readFileSync(file, "utf-8")).toMatch(new RegExp(`^#+ \`${mode}\``, "m"));
    }
  });

  it("only tells agents to run commands and flags the CLI has", () => {
    const cli = readFileSync(resolve(ROOT, "src/cli/index.ts"), "utf-8");
    const calls = [...main.matchAll(/idea-gauntlet@latest (\w+)([^\n]*)/g)];
    expect(new Set(calls.map((c) => c[1]))).toEqual(new Set(["research", "verify", "card"]));
    for (const [, command, rest] of calls) {
      const block = cli.slice(cli.indexOf(`cli.command("${command} `)).split(".action")[0];
      expect(block).toContain(`"${command} <`);
      for (const flag of rest.match(/--\w+/g) ?? []) expect(block, `${command} ${flag}`).toContain(flag);
    }
  });

  it("is copied unchanged to every tool", () => {
    const files = generateStandardSkills(".claude/skills/");
    expect(files.map((f) => f.path)).toContain(".claude/skills/gauntlet/SKILL.md");
    expect(files).toHaveLength(readdirSync(resolve(SKILL, "references")).length + 1);
    expect(files.find((f) => f.path.endsWith("SKILL.md"))!.content).toBe(main);
  });

  it("ships in the npm package", () => {
    expect(JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf-8")).files).toContain("skills");
  });
});
