import type { IntegrationFile } from "../types.js";
import { generateStandardSkills } from "../shared/generateStandardSkills.js";

export function generateClaudeSkills(): IntegrationFile[] {
  return generateStandardSkills(".claude/skills", "Claude Code");
}
