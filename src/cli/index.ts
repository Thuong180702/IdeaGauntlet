#!/usr/bin/env node
import { cac } from "cac";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { quickCommand } from "./commands/quick.js";
import { courtCommand } from "./commands/court.js";
import { usersCommand } from "./commands/users.js";
import { mvpCommand } from "./commands/mvp.js";
import { compareCommand } from "./commands/compare.js";
import { initCommand } from "./commands/init.js";
import { setupCommand } from "./commands/setup.js";
import { doctorCommand } from "./commands/doctor.js";
import { mcpCommand } from "./commands/mcp.js";
import { installCommand } from "./commands/install.js";
import { uninstallCommand } from "./commands/uninstall.js";
import { statusCommand } from "./commands/status.js";
import { batchCommand } from "./commands/batch.js";
import { historyCommand } from "./commands/history.js";
import { interactiveCommand } from "./interactive.js";
import { setQuiet } from "../utils/warn.js";
import { listSupportedLanguages } from "../core/i18n.js";
import { STDIN_ARG } from "../utils/loadIdeaFile.js";
import { formatWelcome, suggestCommand } from "./welcome.js";
import { loadConfig } from "../utils/config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(
  readFileSync(resolve(__dirname, "../../package.json"), "utf-8")
);

// Load config file (.ideagauntlet.json) — values serve as defaults
const fileConfig = loadConfig();
if (fileConfig.model && !process.env.IDEAGAUNTLET_MODEL) {
  process.env.IDEAGAUNTLET_MODEL = fileConfig.model;
}
if (fileConfig.baseUrl && !process.env.IDEAGAUNTLET_BASE_URL) {
  process.env.IDEAGAUNTLET_BASE_URL = fileConfig.baseUrl;
}
if (fileConfig.apiKey && !process.env.IDEAGAUNTLET_API_KEY) {
  process.env.IDEAGAUNTLET_API_KEY = fileConfig.apiKey;
}

const cli = cac("idea-gauntlet");

cli.version(pkg.version);
cli.help();

// Global --quiet option: set before commands execute
if (process.argv.includes("--quiet") || process.argv.includes("-q")) {
  setQuiet(true);
}
cli.option("--quiet", "Suppress warning messages (errors still shown)");

const LANG_HELP = `Report language: ${listSupportedLanguages().join(", ")} (default: en, or IDEAGAUNTLET_LANG)`;

// What the founder has to work with. Accepted by every analysis command so plans, tests and
// costs fit real resources; can be set once under "founder" in .ideagauntlet.json.
const FOUNDER_FLAGS: Array<[flag: string, help: string]> = [
  ["--background <text>", "Your skills, experience, and domain knowledge"],
  ["--team <text>", "Solo or team, and who covers what"],
  ["--budget <amount>", "Money you can spend (e.g. '$3000')"],
  ["--time <text>", "Time you can give (e.g. '10h/week alongside a job')"],
  ["--deadline <text>", "Runway or decision deadline (e.g. 'decide in 4 months')"],
  ["--assets <text>", "What you already have: audience, network, pilot customers, data"],
];
const founderOptions = (cmd: any) => {
  const existing = new Set<string>((cmd.options ?? []).map((o: any) => o.name));
  for (const [flag, help] of FOUNDER_FLAGS) {
    const name = flag.slice(2).split(" ")[0];
    if (!existing.has(name)) cmd.option(flag, help);
  }
  return cmd;
};

const providerOptions = (cmd: any, opts: { lang?: boolean } = {}) => {
  cmd
    .option("--model <model>", "LLM model override")
    .option("--base-url <url>", "OpenAI-compatible API base URL override")
    .option("--api-key <key>", "API key override")
    .option("--ollama", "Use local Ollama provider");
  // Every analysis command answers in the requested language; `serve` takes it per request instead.
  if (opts.lang !== false) {
    cmd.option("--lang <lang>", LANG_HELP);
    founderOptions(cmd);
  }
  return cmd;
};

providerOptions(
  cli.command("quick <idea>", "Run a fast adversarial critique")
    .option("--stage <stage>", "Idea stage: napkin, pre-mvp, mvp, growth")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--template <id>", "Use a pre-built idea template: b2b-saas, devtool, marketplace, consumer-app, ai-ml, healthtech, fintech, ecommerce")
    .option("--json", "Output JSON instead of Markdown")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
    .option("--save", "Save report to history for evolution tracking")
    .option("--stream", "Stream LLM tokens to stderr in real-time")
    .option("--format <format>", "Output format: md, html, pdf, card (shareable image card) (default: md)")
).action((idea: string, options: Record<string, unknown>) => quickCommand(idea, { ...fileConfig, ...options }));

providerOptions(
  cli.command("court <idea>", "Run a court-style debate")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
    .option("--roles <file>", "Load custom court roles from JSON file")
    .option("--save", "Save report to history for evolution tracking")
    .option("--format <format>", "Output format: md, html, card (shareable image card) (default: md)")
).action((idea: string, options: Record<string, unknown>) => courtCommand(idea, { ...fileConfig, ...options }));

providerOptions(
  cli.command("users <idea>", "Generate synthetic user personas")
    .option("--personas <number>", "Number of personas", { default: "6" })
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
    .option("--save", "Save report to history for evolution tracking")
    .option("--format <format>", "Output format: md, html (default: md)")
).action((idea: string, options: Record<string, unknown>) => usersCommand(idea, { ...fileConfig, ...options }));

providerOptions(
  cli.command("mvp <idea>", "Generate a validation/MVP plan")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
    .option("--save", "Save report to history for evolution tracking")
    .option("--format <format>", "Output format: md, html (default: md)")
).action((idea: string, options: Record<string, unknown>) => mvpCommand(idea, { ...fileConfig, ...options }));

providerOptions(
  cli.command("compare <...ideas>", "Compare multiple product ideas")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
    .option("--save", "Save report to history for evolution tracking")
    .option("--format <format>", "Output format: md, html (default: md)")
).action((ideas: string[], options: Record<string, unknown>) => compareCommand(ideas, { ...fileConfig, ...options }));

cli.command("init [directory]", "Scaffold an IdeaGauntlet workspace template")
  .option("--name <name>", "Project name")
  .option("--force", "Overwrite existing files")
  .action((directory, options) => initCommand(directory, options));

cli.command("setup", "Generate integration files for Antigravity/Claude/Codex/Cursor/MCP")
  .option("--all", "Install all integrations non-interactively in current project")
  .option("--dry-run", "Show what would be written without writing")
  .option("--force", "Overwrite existing files without confirmation")
  .option("--targets <targets>", "Comma-separated targets to install")
  .option("--global", "Use global tool config directories instead of project")
  .option("--remove", "Remove integrations (with --global)")
  .option("--status", "Show integration status (with --global)")
  .option("--claude-dir <path>", "Claude Code config directory override (with --global)")
  .option("--codex-dir <path>", "Codex config directory override (with --global)")
  .option("--cursor-dir <path>", "Cursor config directory override (with --global)")
  .option("--antigravity-dir <path>", "Antigravity config directory override (with --global)")
  .option("--config-home <path>", "IdeaGauntlet config directory override (with --global)")
  .action((options) => setupCommand(options));

cli.command("install", "Install global Antigravity/Claude/Codex/Cursor integrations")
  .option("--force", "Overwrite existing files")
  .option("--claude-dir <path>", "Claude Code config directory override")
  .option("--codex-dir <path>", "Codex config directory override")
  .option("--cursor-dir <path>", "Cursor config directory override")
  .option("--antigravity-dir <path>", "Antigravity config directory override")
  .option("--config-home <path>", "IdeaGauntlet config directory override")
  .action((options) => installCommand(options));

cli.command("uninstall", "Remove global Antigravity/Claude/Codex/Cursor integrations")
  .option("--force", "Remove even if files were modified")
  .option("--config-home <path>", "IdeaGauntlet config directory override")
  .action((options) => uninstallCommand(options));

cli.command("status", "Show global install status")
  .option("--config-home <path>", "IdeaGauntlet config directory override")
  .action((options) => statusCommand(options));

cli.command("doctor", "Check environment and configuration")
  .option("--verbose", "Detailed output")
  .action((options) => doctorCommand(options));

cli.command("mcp", "Start the MCP stdio server")
  .action((options) => mcpCommand(options));

providerOptions(
  cli.command("batch <file>", "Run quick critique on multiple ideas from a file")
    .option("--mode <mode>", "Gauntlet mode: quick, court, users, mvp (default: quick)")
    .option("-o, --output <dir>", "Write all reports to directory")
    .option("--json", "Output JSON")
    .option("--no-search", "Disable web search before analysis")
    .option("--format <format>", "Output format: md, html (default: md)")
).action((file: string, options: Record<string, unknown>) => batchCommand(file, { ...fileConfig, ...options }));

cli.command("history [id]", "View saved idea reports and track evolution")
  .option("--evolve <id>", "Compare against a saved report to see score delta")
  .option("--diff", "Auto-find oldest report with same idea and show evolution")
  .action((id: string | undefined, options: Record<string, unknown>) => historyCommand(id, options));

cli.command("interactive [idea]", "Interactive REPL — refine, re-run, drill-down")
  .action((idea: string | undefined) => interactiveCommand(idea ?? ""));

providerOptions(
  cli.command("serve", "Start REST API server")
    .option("--port <port>", "HTTP port (default: 3000)")
    .option("--api-token <token>", "Require Authorization: Bearer <token> on analysis endpoints (or IDEAGAUNTLET_API_TOKEN)")
    .option("--host <host>", "Bind address (default: 127.0.0.1; use 0.0.0.0 to expose on your network)")
    .option("--cors-origin <origin>", "Allowed CORS origin (default: none)"),
  { lang: false },
).action((options: Record<string, unknown>) => {
  import("./commands/serve.js").then(({ serveCommand }) =>
    serveCommand({
      port: options.port as string,
      apiKey: options.apiKey as string,
      baseUrl: options.baseUrl as string,
      model: options.model as string,
      apiToken: (options.apiToken as string | undefined) ?? process.env.IDEAGAUNTLET_API_TOKEN,
      host: options.host as string | undefined,
      corsOrigin: options.corsOrigin as string | undefined,
    })
  );
});

// F-12: Template list command
cli.command("templates", "List available idea templates")
  .action(async () => {
    const { listTemplateIds } = await import("../core/templates.js");
    const templates = listTemplateIds();
    console.log("Available idea templates:");
    for (const t of templates) {
      console.log(`  ${t.id} — ${t.label}`);
    }
  });

// F-07: Trend monitoring command
cli.command("trend [id]", "Re-research a saved idea and compare against historical data")
  .action((id: string | undefined, options: Record<string, unknown>) => {
    import("./commands/trend.js").then(({ trendCommand }) => trendCommand(id, options));
  });

// F-13: Team collaboration command
cli.command("team <action> [idea]", "Team collaboration: submit, vote, comment, list ideas")
  .option("--user <name>", "Your name/user ID")
  .option("--score <1-10>", "Vote score (for 'vote' action)")
  .option("--comment <text>", "Comment (for 'vote' action)")
  .option("--text <text>", "Comment text (for 'comment' action)")
  .action((action: string, idea: string | undefined, options: Record<string, unknown>) => {
    import("./commands/team.js").then(({ teamCommand }) => teamCommand(action, idea, options));
  });

// F-05/P3-12: Ensemble — multi-model analysis
providerOptions(
  cli.command("ensemble <idea>", "Run idea through multiple LLM models and show consensus + disagreement")
    .option("--models <m1,m2>", "Comma-separated model names (at least 2)")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/ensemble.js").then(({ ensembleCommand }) =>
    ensembleCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 2: GTM Strategy command
providerOptions(
  cli.command("gtm <idea>", "Generate actionable Go-To-Market strategy, channel priority & launch playbook")
    .option("--budget <budget>", "Available launch budget (e.g. '$5000')")
    .option("--timeline <timeline>", "Target launch timeline (e.g. '90 days')")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/gtm.js").then(({ gtmCommand }) =>
    gtmCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 2: Competitive Intelligence Deep Dive command
providerOptions(
  cli.command("compete <idea>", "Deep competitive intelligence: SWOT profiles, positioning map & attack vectors")
    .option("--depth <depth>", "Analysis depth: 'quick' or 'deep' (default: quick)")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/compete.js").then(({ competeCommand }) =>
    competeCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 2: Revenue Model Explorer command
providerOptions(
  cli.command("revenue <idea>", "Evaluate 12 revenue models, rank by fit & generate pricing tiers")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/revenue.js").then(({ revenueCommand }) =>
    revenueCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 2: Founder-Market Fit Analysis command
providerOptions(
  cli.command("founder <idea>", "Assess founder-market fit, unfair advantages, skill gaps & co-founder needs")
    .option("--background <background>", "Founder background, skills, domain knowledge, and network (required)")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/founder.js").then(({ founderCommand }) =>
    founderCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 3: AI-Simulated User Interview command
providerOptions(
  cli.command("interview <idea>", "Simulate customer discovery interview with a target user persona")
    .option("--persona <archetype>", "Target user persona archetype to interview")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/interview.js").then(({ interviewCommand }) =>
    interviewCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 3: Pitch Deck Generator command
providerOptions(
  cli.command("pitch <idea>", "Generate investor-ready pitch deck draft (YC, Sequoia, a16z frameworks)")
    .option("--template <template>", "Pitch deck template: 'yc', 'sequoia', 'a16z' (default: yc)")
    .option("--company <name>", "Company name override")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/pitch.js").then(({ pitchCommand }) =>
    pitchCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 3: Idea Evolution Coach command
providerOptions(
  cli.command("evolve <idea>", "Diagnose idea bottlenecks & generate 3 structural pivot variants with score deltas")
    .option("--focus <dimension>", "Focus dimension: distribution, monetization, pain, differentiation, retention")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/evolve.js").then(({ evolveCommand }) =>
    evolveCommand(idea, { ...fileConfig, ...options })
  );
});

// Phase 3: Regulatory & Compliance Scanner command
providerOptions(
  cli.command("compliance <idea>", "Scan idea for regulatory, privacy & compliance risks (GDPR, HIPAA, AI Act)")
    .option("--regions <regions>", "Comma-separated operating regions (e.g. 'us,eu')")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/compliance.js").then(({ complianceCommand }) =>
    complianceCommand(idea, { ...fileConfig, ...options })
  );
});

// Assumption Ledger — falsifiable assumptions with kill thresholds and a test order
providerOptions(
  cli.command("assumptions <idea>", "List falsifiable assumptions with kill thresholds & cheapest-test-first order")
    .option("--max <count>", "How many assumptions to surface (3-10, default 6)")
    .option("--stage <stage>", "Idea stage")
    .option("--market <market>", "Target market description")
    .option("--target-users <users>", "Comma-separated target users")
    .option("--json", "Output JSON")
    .option("-o, --output <file>", "Write to file")
    .option("--no-search", "Disable web search before analysis")
).action((idea: string, options: Record<string, unknown>) => {
  import("./commands/assumptions.js").then(({ assumptionsCommand }) =>
    assumptionsCommand(idea, { ...fileConfig, ...options })
  );
});

// Facts and fact-checking: no model, no API key. The agent skill is built on these.
cli.command("research <idea>", "Gather real prices, app ratings and user quotes with links (no API key)")
  .option("--query <text>", "Search this instead of guessed keywords; 2-4 words, repeatable")
  .option("--url <url>", "Read this page (e.g. a competitor's site) and its pricing page; repeatable")
  .option("--market <market>", "Target market description")
  .option("--json", "Output JSON")
  .option("-o, --output <file>", "Write to file")
  .action((idea: string, options: Record<string, unknown>) =>
    import("./commands/keyless.js").then(({ researchCommand }) => researchCommand(idea, options)));

cli.command("verify <report>", "Re-open every cited page and check the numbers and quotes are on it (no API key)")
  .option("--json", "Output JSON")
  .option("-o, --output <file>", "Write to file")
  .action((file: string, options: Record<string, unknown>) =>
    import("./commands/keyless.js").then(({ verifyCommand }) => verifyCommand(file, options)));

cli.command("card <verdict>", "Draw a shareable PNG from a verdict JSON file (no API key)")
  .option("--report <file>", "Fact-check this report and stamp the result on the card")
  .option("-o, --output <file>", "Output .png or .html (default: idea-card.png)")
  .action((file: string, options: Record<string, unknown>) =>
    import("./commands/keyless.js").then(({ cardCommand }) => cardCommand(file, options)));

import { checkForUpdate, formatCliUpdateBanner } from "../utils/updateChecker.js";

// Unknown command: say so (cac is silent by default) and suggest the closest match.
cli.on("command:*", () => {
  const typed = cli.args[0] ?? "";
  const known = cli.commands.map((c) => c.name).filter(Boolean);
  const suggestion = suggestCommand(typed, known);
  console.error(`Unknown command: ${typed}`);
  if (suggestion) console.error(`Did you mean:   idea-gauntlet ${suggestion}`);
  console.error("\nRun `idea-gauntlet --help` to list all commands.");
  process.exit(1);
});

/** Engine/provider failures in commands without their own try/catch: message, not a stack trace. */
function fail(err: unknown): never {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Error: ${message}`);
  if (process.env.IDEAGAUNTLET_DEBUG && err instanceof Error && err.stack) console.error(err.stack);
  process.exit(1);
}
process.on("unhandledRejection", fail);

// The arg parser drops a bare "-", so protect it: `idea-gauntlet quick -` reads the idea from stdin.
const STDIN_PLACEHOLDER = "\u0000stdin";
const argv = process.argv.map((a, i) => (i >= 2 && a === STDIN_ARG ? STDIN_PLACEHOLDER : a));

let ranCommand = false;
try {
  const parsed = cli.parse(argv, { run: false });
  if (parsed.options?.quiet) setQuiet(true);
  for (let i = 0; i < cli.args.length; i++) {
    if (cli.args[i] === STDIN_PLACEHOLDER) (cli.args as string[])[i] = STDIN_ARG;
  }

  const wantsHelpOrVersion = !!(parsed.options?.help || parsed.options?.version);
  if (cli.matchedCommand) {
    ranCommand = true;
    Promise.resolve(cli.runMatchedCommand()).catch(fail);
  } else if (!wantsHelpOrVersion && cli.args.length === 0) {
    // Bare `idea-gauntlet`: a short getting-started screen beats silence.
    console.log(formatWelcome(pkg.version));
  }
} catch (err: any) {
  // Usage errors (missing argument, unknown option): one line plus where to look.
  if (err?.name === "CACError") {
    const name = cli.matchedCommandName;
    console.error(`Error: ${err.message}`);
    console.error(`Run \`idea-gauntlet ${name ? `${name} ` : ""}--help\` for usage.`);
    process.exit(1);
  }
  fail(err);
}

// Background update check — shows update banner if newer version is published
if (ranCommand && !process.argv.includes("--quiet") && !process.argv.includes("-q") && !process.argv.includes("serve")) {
  checkForUpdate().then((update) => {
    if (update.hasUpdate) {
      console.error(formatCliUpdateBanner(update));
    }
  }).catch(() => {});
}
