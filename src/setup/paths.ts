import { join } from "node:path";

/**
 * Resolve the user's home directory from the provided env map.
 * Supports both POSIX `HOME` and Windows `USERPROFILE`.
 */
function resolveHomeDir(env: NodeJS.ProcessEnv): string | null {
  const home = env["HOME"] || env["USERPROFILE"];
  return home && home.length > 0 ? home : null;
}

/**
 * Resolve the IdeaGauntlet config home directory.
 *
 * Precedence: CLI flag > env var > OS standard path.
 * Accepted flag forms: --config-home, --configHome, --confighome
 */
export function getIdeaGauntletConfigHome(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
  flags: Record<string, unknown>,
): string {
  // Check all accepted flag forms
  const flagVal =
    (typeof flags["config-home"] === "string" ? flags["config-home"] : undefined) ??
    (typeof flags.configHome === "string" ? flags.configHome : undefined) ??
    (typeof flags.confighome === "string" ? flags.confighome : undefined);

  if (flagVal !== undefined && flagVal.length > 0) return flagVal;

  const envVal = env["IDEAGAUNTLET_CONFIG_HOME"];
  if (envVal !== undefined && envVal.length > 0) return envVal;

  if (platform === "win32") {
    const appData = env["APPDATA"];
    if (appData) return join(appData, "idea-gauntlet");
  } else if (platform === "darwin") {
    const home = resolveHomeDir(env);
    if (home) return join(home, "Library", "Application Support", "idea-gauntlet");
  } else {
    // linux, android, freebsd, etc.
    const xdg = env["XDG_CONFIG_HOME"];
    if (xdg) return join(xdg, "idea-gauntlet");
    const home = resolveHomeDir(env);
    if (home) return join(home, ".config", "idea-gauntlet");
  }

  // Ultimate fallback — when HOME/USERPROFILE is also missing return a relative path
  return join(resolveHomeDir(env) || "", ".config", "idea-gauntlet");
}

/**
 * Return the default root directory for a given tool, or null when the
 * platform/path cannot be determined.
 *
 * Tool paths:
 *   - claude:      ~/.claude on all OSes (Claude Code reads skills/agents/commands here,
 *                  including %USERPROFILE%\.claude on Windows).
 *   - codex:       CODEX_DIR / CODEX_CONFIG_DIR / ~/.codex (supports USERPROFILE on Windows).
 *   - cursor:      ~/.cursor on all OSes (falls back to %APPDATA%\Cursor on Windows if HOME/USERPROFILE unset).
 *   - antigravity: ANTIGRAVITY_CONFIG_DIR / ~/.gemini/config (supports USERPROFILE on Windows).
 */
export function getDefaultToolPath(
  tool: string,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): string | null {
  const home = resolveHomeDir(env);

  switch (tool) {
    case "claude": {
      if (home) return join(home, ".claude");
      return null;
    }
    case "codex": {
      const envDir = env["CODEX_DIR"] || env["CODEX_CONFIG_DIR"];
      if (envDir) return envDir;
      return home ? join(home, ".codex") : null;
    }
    case "cursor": {
      if (home) return join(home, ".cursor");
      if (platform === "win32") {
        const appData = env["APPDATA"];
        return appData ? join(appData, "Cursor") : null;
      }
      return null;
    }
    case "antigravity": {
      const envDir = env["ANTIGRAVITY_CONFIG_DIR"];
      if (envDir) return envDir;
      return home ? join(home, ".gemini", "config") : null;
    }
    default:
      return null;
  }
}

/**
 * Return the OS-standard directory where Claude Desktop stores `claude_desktop_config.json`,
 * distinct from Claude Code's `~/.claude` directory.
 */
export function getClaudeDesktopDir(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): string | null {
  if (platform === "win32") {
    const appData = env["APPDATA"];
    return appData ? join(appData, "Claude") : null;
  }
  const home = resolveHomeDir(env);
  if (platform === "darwin") {
    return home ? join(home, "Library", "Application Support", "Claude") : null;
  }
  const xdg = env["XDG_CONFIG_HOME"];
  if (xdg) return join(xdg, "Claude");
  return home ? join(home, ".config", "Claude") : null;
}

/**
 * Map a generated integration file path to its destination inside a tool's
 * detected root directory.
 *
 * Strips tool-specific prefixes so that generated files land in the correct
 * sub-directory of the tool's root (never duplicating `.claude/.claude` or `.codex/.codex`).
 */
export function mapIntegrationFileToGlobalPath(
  tool: string,
  generatedPath: string,
  detectedRoot: string,
): string {
  switch (tool) {
    case "claude":
      // Generated: .claude/skills/..., .claude/agents/..., .claude/commands/...
      // Global:   <detectedRoot>/skills/..., <detectedRoot>/agents/..., <detectedRoot>/commands/...
      return join(detectedRoot, generatedPath.replace(/^\.claude\//, ""));
    case "codex":
      // Generated: AGENTS.md, .codex/config.toml, .codex/skills/...
      // Global:   <detectedRoot>/AGENTS.md, <detectedRoot>/config.toml, <detectedRoot>/skills/...
      return join(detectedRoot, generatedPath.replace(/^\.codex\//, ""));
    case "cursor":
      // Generated: .cursor/rules/...
      // Global:   <detectedRoot>/rules/...
      return join(detectedRoot, generatedPath.replace(/^\.cursor\//, ""));
    case "antigravity":
      // Generated: plugins/idea-gauntlet/...
      // Global:   <detectedRoot>/plugins/idea-gauntlet/...
      return join(detectedRoot, generatedPath.replace(/^\.(?:gemini\/config|agents)\//, ""));
    default:
      return join(detectedRoot, generatedPath);
  }
}

/** Path to the MCP configuration file inside the config home. */
export function getMcpConfigPath(configHome: string): string {
  return join(configHome, "mcp-config.json");
}

/** Path to the install manifest file inside the config home. */
export function getManifestPath(configHome: string): string {
  return join(configHome, "install-manifest.json");
}

/**
 * Path to the Claude Desktop config file inside the Claude Desktop root
 * (e.g. %APPDATA%/Claude/claude_desktop_config.json or ~/Library/Application Support/Claude/claude_desktop_config.json).
 */
export function getClaudeDesktopConfigPath(desktopRoot: string): string {
  return join(desktopRoot, "claude_desktop_config.json");
}
