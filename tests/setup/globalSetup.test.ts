import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { globalSetup } from "../../src/setup/globalSetup.js";

let testDir: string;
let configHome: string;
let claudeDir: string;
let codexDir: string;
let cursorDir: string;
let antigravityDir: string;

beforeEach(() => {
  testDir = join(tmpdir(), `ig-global-test-${Date.now()}`);
  configHome = join(testDir, "config");
  claudeDir = join(testDir, "claude");
  codexDir = join(testDir, "codex");
  cursorDir = join(testDir, "cursor");
  antigravityDir = join(testDir, "antigravity");
  mkdirSync(configHome, { recursive: true });
  mkdirSync(claudeDir, { recursive: true });
  mkdirSync(codexDir, { recursive: true });
  mkdirSync(cursorDir, { recursive: true });
  mkdirSync(antigravityDir, { recursive: true });
  // Pre-set env vars for this test
  process.env.IDEAGAUNTLET_CONFIG_HOME = configHome;
  process.env.IDEAGAUNTLET_CLAUDE_DIR = claudeDir;
  process.env.IDEAGAUNTLET_CODEX_DIR = codexDir;
  process.env.IDEAGAUNTLET_CURSOR_DIR = cursorDir;
  process.env.IDEAGAUNTLET_ANTIGRAVITY_DIR = antigravityDir;
});

afterEach(() => {
  delete process.env.IDEAGAUNTLET_CONFIG_HOME;
  delete process.env.IDEAGAUNTLET_CLAUDE_DIR;
  delete process.env.IDEAGAUNTLET_CODEX_DIR;
  delete process.env.IDEAGAUNTLET_CURSOR_DIR;
  delete process.env.IDEAGAUNTLET_ANTIGRAVITY_DIR;
  try { rmSync(testDir, { recursive: true, force: true }); } catch { /* already cleaned */ }
});

describe("globalSetup install", () => {
  it("installs files into detected tool dirs", async () => {
    const result = await globalSetup({ mode: "install", force: false, flags: {} });
    expect(result.errors).toEqual([]);

    // Claude files should exist 
    expect(existsSync(join(claudeDir, "skills", "gauntlet", "SKILL.md"))).toBe(true);
    expect(existsSync(join(claudeDir, "skills", "gauntlet", "references", "court.md"))).toBe(true);
    expect(existsSync(join(claudeDir, "agents", "market-skeptic.md"))).toBe(true);

    // Codex files (flat config.toml, NOT nested .codex/.codex/config.toml, plus skills)
    expect(existsSync(join(codexDir, "AGENTS.md"))).toBe(true);
    expect(existsSync(join(codexDir, "config.toml"))).toBe(true);
    expect(existsSync(join(codexDir, ".codex", "config.toml"))).toBe(false);
    expect(existsSync(join(codexDir, "skills", "gauntlet", "SKILL.md"))).toBe(true);

    // Cursor files
    expect(existsSync(join(cursorDir, "rules", "idea-gauntlet-quick.mdc"))).toBe(true);

    // Antigravity plugin bundle
    expect(existsSync(join(antigravityDir, "plugins", "idea-gauntlet", "plugin.json"))).toBe(true);
    expect(existsSync(join(antigravityDir, "plugins", "idea-gauntlet", "skills", "gauntlet", "SKILL.md"))).toBe(true);

    // MCP standalone
    expect(existsSync(join(configHome, "mcp-config.json"))).toBe(true);

    // Manifest with real package version (not hardcoded 0.2.1)
    const manifestPath = join(configHome, "install-manifest.json");
    expect(existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
    expect(manifest.version).not.toBe("0.2.1");
  });

  it("is idempotent — second install reports already installed", async () => {
    await globalSetup({ mode: "install", force: false, flags: {} });
    const result2 = await globalSetup({ mode: "install", force: false, flags: {} });
    expect(result2.errors).toEqual([]);
    expect(result2.alreadyInstalled).toBeGreaterThan(0);
    expect(result2.created).toBe(0);
  });

  it("removes files an older version installed, but keeps ones the user edited", async () => {
    await globalSetup({ mode: "install", force: false, flags: {} });
    const manifestPath = join(configHome, "install-manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
    const sha256 = createHash("sha256").update("old skill").digest("hex");
    const old = join(claudeDir, "skills", "gauntlet-quick", "SKILL.md");
    const edited = join(claudeDir, "skills", "gauntlet-court", "SKILL.md");
    for (const path of [old, edited]) {
      mkdirSync(join(path, ".."), { recursive: true });
      manifest.entries.push({ tool: "claude", kind: "file", path, mode: "copy", sha256 });
    }
    writeFileSync(old, "old skill");
    writeFileSync(edited, "my own notes");
    writeFileSync(manifestPath, JSON.stringify(manifest));

    const result = await globalSetup({ mode: "install", force: false, flags: {} });
    expect(existsSync(join(old, ".."))).toBe(false);
    expect(readFileSync(edited, "utf-8")).toBe("my own notes");
    expect(result.removed).toBe(1);
    // Still tracked, so uninstall can report it.
    expect(readFileSync(manifestPath, "utf-8")).toContain("gauntlet-court");
  });

  it("does not remove files of a tool that is not detected this time", async () => {
    await globalSetup({ mode: "install", force: false, flags: {} });
    process.env.IDEAGAUNTLET_CODEX_DIR = join(testDir, "gone");
    await globalSetup({ mode: "install", force: false, flags: {} });
    expect(existsSync(join(codexDir, "skills", "gauntlet", "SKILL.md"))).toBe(true);
  });

  it("skips tools that are not detected", async () => {
    delete process.env.IDEAGAUNTLET_CODEX_DIR;
    const result = await globalSetup({ mode: "install", force: false, flags: {} });
    expect(result.errors).toEqual([]);
    // MCP always installs because it uses configHome
    expect(result.created).toBeGreaterThan(0);
  });
});

describe("globalSetup status", () => {
  it("reports not installed when no manifest", async () => {
    const result = await globalSetup({ mode: "status", force: false, flags: {} });
    expect(result.skipped).toBe(1);
  });

  it("reports installed files after install", async () => {
    await globalSetup({ mode: "install", force: false, flags: {} });
    const result = await globalSetup({ mode: "status", force: false, flags: {} });
    expect(result.alreadyInstalled).toBeGreaterThan(0);
    expect(result.skipped).toBe(0);
  });
});

describe("globalSetup uninstall", () => {
  it("removes files tracked in manifest", async () => {
    await globalSetup({ mode: "install", force: false, flags: {} });

    // Verify files exist before uninstall
    expect(existsSync(join(claudeDir, "skills", "gauntlet", "SKILL.md"))).toBe(true);

    const result = await globalSetup({ mode: "remove", force: false, flags: {} });
    expect(result.errors).toEqual([]);
    expect(result.removed).toBeGreaterThan(0);

    // Verify files are gone
    expect(existsSync(join(claudeDir, "skills", "gauntlet", "SKILL.md"))).toBe(false);

    // Manifest should be gone
    expect(existsSync(join(configHome, "install-manifest.json"))).toBe(false);
  });

  it("does not remove modified files without --force", async () => {
    await globalSetup({ mode: "install", force: false, flags: {} });
    const filePath = join(claudeDir, "skills", "gauntlet", "SKILL.md");
    // Modify the file
    writeFileSync(filePath, "modified content", "utf-8");

    const result = await globalSetup({ mode: "remove", force: false, flags: {} });
    // Modified file should be skipped with error message
    expect(result.errors.some((e) => e.includes("modified"))).toBe(true);
    expect(existsSync(filePath)).toBe(true);
  });
});
