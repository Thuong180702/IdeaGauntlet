/**
 * End-to-end checks of the CLI entry point as a first-time user hits it:
 * no arguments, typos, usage errors, stdin input. Runs the TypeScript entry
 * via tsx so it does not depend on a prior build.
 */
import { describe, it, expect } from "vitest";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(__dirname, "../..");
const TSX = join(ROOT, "node_modules/tsx/dist/cli.mjs");
const ENTRY = join(ROOT, "src/cli/index.ts");
const CWD = mkdtempSync(join(tmpdir(), "ig-cli-"));

function run(args: string[], opts: { input?: string; env?: Record<string, string> } = {}) {
  const env: Record<string, string | undefined> = { ...process.env, IDEAGAUNTLET_QUIET: "1", ...opts.env };
  for (const key of ["IDEAGAUNTLET_API_KEY", "ANTHROPIC_API_KEY", "GROQ_API_KEY", "IDEAGAUNTLET_PROVIDER", "IDEAGAUNTLET_LANG"]) {
    if (!opts.env?.[key]) delete env[key];
  }
  const res = spawnSync(process.execPath, [TSX, ENTRY, ...args], {
    cwd: CWD,
    env: env as NodeJS.ProcessEnv,
    input: opts.input ?? "",
    encoding: "utf-8",
    timeout: 30_000,
  });
  return { code: res.status, stdout: res.stdout, stderr: res.stderr };
}

describe("CLI usability", () => {
  it("prints a getting-started screen when run with no arguments", () => {
    const r = run([]);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain("Start here:");
    expect(r.stdout).toContain("idea-gauntlet quick");
  }, 40_000);

  it("reports an unknown command and suggests the closest one", () => {
    const r = run(["quik", "an idea"]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("Unknown command: quik");
    expect(r.stderr).toContain("idea-gauntlet quick");
  }, 40_000);

  it("turns usage errors into one line plus a help pointer, not a stack trace", () => {
    const missing = run(["quick"]);
    expect(missing.code).toBe(1);
    expect(missing.stderr).toContain("missing required args");
    expect(missing.stderr).toContain("idea-gauntlet quick --help");
    expect(missing.stderr).not.toContain("    at ");

    const unknown = run(["gtm", "idea", "--bogus"]);
    expect(unknown.code).toBe(1);
    expect(unknown.stderr).toContain("Unknown option `--bogus`");
    expect(unknown.stderr).not.toContain("    at ");
  }, 60_000);

  it("explains how to configure a provider when none is set (non-interactive)", () => {
    const r = run(["court", "an idea"]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("No provider configured");
  }, 40_000);

  it("rejects an unsupported --lang on any analysis command", () => {
    const r = run(["gtm", "an idea", "--lang", "xx"], { env: { IDEAGAUNTLET_API_KEY: "test-key" } });
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('Unsupported language "xx"');
  }, 40_000);

  it("accepts founder-resource flags on analysis commands", () => {
    for (const cmd of ["quick", "court", "mvp", "assumptions", "gtm"]) {
      const r = run([cmd, "an idea", "--budget", "$3000", "--time", "10h/week", "--background", "dev", "--assets", "pilot cafe", "--team", "solo", "--deadline", "4 months"]);
      expect(r.stderr).not.toContain("Unknown option");
      expect(r.stderr).toContain("No provider configured");
      expect(r.code).toBe(2);
    }
  }, 120_000);

  it("accepts -o as an alias for --output and exposes serve's auth flags", () => {
    expect(run(["quick", "an idea", "-o", "out.md"]).stderr).not.toContain("Unknown option");
    const help = run(["serve", "--help"]).stdout;
    expect(help).toContain("--api-token");
    expect(help).toContain("--host");
  }, 60_000);

  it("reads the idea from stdin with '-' and fails clearly when stdin is empty", () => {
    const r = run(["gtm", "-"], { env: { IDEAGAUNTLET_API_KEY: "test-key" } });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("Stdin was empty");
  }, 40_000);

  it("exits 1 without a report when the model rejects every call", async () => {
    const server = createServer((_req, res) => { res.writeHead(401); res.end("bad key"); });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const env = {
      ...process.env,
      IDEAGAUNTLET_API_KEY: "test-key",
      IDEAGAUNTLET_BASE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`,
      IDEAGAUNTLET_MODEL: "x",
    };
    const runAsync = (args: string[]) => new Promise<{ code: number | null; stdout: string; stderr: string }>((done) => {
      const child = spawn(process.execPath, [TSX, ENTRY, ...args], { cwd: CWD, env });
      let stdout = "", stderr = "";
      child.stdout.on("data", (d) => (stdout += d));
      child.stderr.on("data", (d) => (stderr += d));
      child.on("close", (code) => done({ code, stdout, stderr }));
    });
    try {
      const commands = [["quick", "an idea"], ["court", "an idea"], ["users", "an idea"], ["mvp", "an idea"], ["compare", "idea a", "idea b"], ["ensemble", "an idea", "--models", "a,b"]];
      const results = await Promise.all(commands.map((c) => runAsync([...c, "--no-search"])));
      results.forEach((r, i) => {
        expect(r.code, commands[i][0]).toBe(1);
        expect(r.stdout, commands[i][0]).toBe("");
        expect(r.stderr, commands[i][0]).toContain("could not be produced");
      });
    } finally {
      server.close();
    }
  }, 40_000);
});
