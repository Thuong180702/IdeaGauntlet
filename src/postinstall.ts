import { globalSetup } from "./setup/globalSetup.js";

/**
 * Run the postinstall integration setup.
 *
 * Performs a best-effort global integration install for detected
 * Claude Code, Codex, Cursor, and MCP-compatible configs. All writes are
 * non-destructive (never overwrites existing files) and reversible via
 * `idea-gauntlet uninstall`.
 *
 * Does NOT download a browser or run any network install. Web-research falls
 * back to a headless browser only if you opt in with `npx playwright install
 * chromium`; without it, research degrades gracefully.
 *
 * NEVER throws — errors are caught and printed as warnings so npm
 * install always succeeds regardless of integration setup outcome.
 */
function isEphemeralNpxInstall(scriptPath?: string): boolean {
  if (!scriptPath) return false;
  const normalized = scriptPath.replace(/\\/g, "/");
  return normalized.includes("/_npx/") || normalized.includes("/npm-cache/_npx/");
}

export async function runPostinstall(): Promise<void> {
  // Never pollute global agent directories with paths pointing into an ephemeral npx cache.
  if (isEphemeralNpxInstall(process.argv[1])) {
    return;
  }

  try {
    const result = await globalSetup({
      mode: "install",
      force: false,
      flags: {},
    });

    console.log("\n  ✓ IdeaGauntlet installed.\n");

    // Build a readable summary line
    const parts: string[] = [];
    if (result.created > 0) parts.push(`${result.created} installed`);
    if (result.updated > 0) parts.push(`${result.updated} updated`);
    if (result.alreadyInstalled > 0) parts.push(`${result.alreadyInstalled} up-to-date`);
    if (result.conflicts > 0) parts.push(`${result.conflicts} unchanged (existing files differ)`);

    const detail = parts.length > 0 ? parts.join(", ") : "none installed";
    console.log(`  Integrations: ${detail}`);
    if (result.skipped > 0) console.log(`  Tools skipped (not detected): ${result.skipped}`);

    if (result.errors.length > 0) {
      console.log("");
      for (const err of result.errors) console.log(`  ! ${err}`);
    }

    console.log("");
    console.log(`  You can now ask Antigravity/Claude/Codex/Cursor:`);
    console.log(`  "Use IdeaGauntlet to stress-test this idea: ..."`);
    console.log("");
    console.log(`  Run \`idea-gauntlet status\` to inspect integrations.`);
    console.log(`  Run \`idea-gauntlet uninstall\` before npm uninstall to remove generated files.`);
    console.log(`  (Optional) For JS-rendered page research: \`npx playwright install chromium\`.`);
    console.log("");
  } catch (err) {
    // Never let postinstall fail npm install.
    // Even a code bug should not prevent the npm package from installing.
    console.error(`\n  ! IdeaGauntlet postinstall: ${err}`);
    console.error(`  Run \`idea-gauntlet install\` to retry integration setup.\n`);
  }
}

// Auto-execute only when run directly as a script (`node dist/postinstall.js`)
// When imported as a module (e.g., in tests), this guard prevents auto-run.
const runningDirectly = process.argv[1]?.replace(/\\/g, "/").endsWith("postinstall.js");
if (runningDirectly) {
  runPostinstall();
}
