import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import type { IntegrationFile } from "../types.js";
import { resolvePackageRoot } from "../../utils/packageRoot.js";

/**
 * Copy the `gauntlet` skill under a tool's skills folder.
 * The Markdown in `skills/gauntlet/` is the only source: plugins read it from the repo,
 * the CLI installer reads it from the npm package.
 */
export function generateStandardSkills(baseDir: string, labelPrefix = "Agent"): IntegrationFile[] {
  const source = resolve(resolvePackageRoot(), "skills", "gauntlet");
  const files = ["SKILL.md", ...readdirSync(resolve(source, "references")).sort().map((f) => `references/${f}`)];
  return files.map((file) => ({
    path: `${baseDir.replace(/\/+$/, "")}/gauntlet/${file}`,
    description: `${labelPrefix} skill: ${file}`,
    content: readFileSync(resolve(source, file), "utf-8"),
  }));
}
