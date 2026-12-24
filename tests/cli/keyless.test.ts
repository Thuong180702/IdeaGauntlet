import { describe, it, expect } from "vitest";
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { handleToolCall, toolDefinitions } from "../../src/mcp/tools.js";

const ROOT = resolve(__dirname, "../..");
const CWD = mkdtempSync(join(tmpdir(), "ig-keyless-"));
const NO_KEYS = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/API_KEY|PROVIDER|IDEAGAUNTLET/.test(k)));

function run(...args: string[]): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((done) => {
    const child = spawn(process.execPath, [join(ROOT, "node_modules/tsx/dist/cli.mjs"), join(ROOT, "src/cli/index.ts"), ...args], { cwd: CWD, env: NO_KEYS });
    let stdout = "", stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (code) => done({ code, stdout, stderr }));
  });
}

const verdict = {
  idea: "Focus rooms", verdict: "weak", takeaway: "Free rivals already do this.",
  risks: ["No moat"], scores: { clarity: 8, pain: 5, differentiation: 2, buildability: 7, distribution: 3, monetization: 3 },
};

describe("commands that need no API key", () => {
  it("verify fails a report whose source cannot back it, and passes one that claims nothing", async () => {
    // A private address is refused by the SSRF guard, so no network is involved.
    writeFileSync(join(CWD, "bad.md"), "Rivals charge $50 (http://127.0.0.1/x).\nWorth $4 billion.\n");
    writeFileSync(join(CWD, "plain.md"), "We think this is hard [judgment].\n");
    const [bad, json, plain, missing] = await Promise.all([
      run("verify", "bad.md"), run("verify", "bad.md", "--json"), run("verify", "plain.md"), run("verify", "nope.md"),
    ]);
    expect(bad.stdout).toContain("0 of 1 cited facts found");
    expect(bad.stdout).toContain("Could not open the page (1)");
    expect(bad.stdout).toContain("$4 billion");
    expect(JSON.parse(json.stdout)).toMatchObject({ confirmed: 0, unreachable: 1 });
    expect(bad.code).toBe(1);
    expect(plain.code).toBe(0);
    expect(missing.code).toBe(1);
    expect(missing.stderr).toContain("nope.md");
  }, 40_000);

  it("card writes a page from a verdict file and rejects a malformed one", async () => {
    writeFileSync(join(CWD, "verdict.json"), JSON.stringify(verdict));
    writeFileSync(join(CWD, "broken.json"), JSON.stringify({ idea: "x", verdict: "amazing" }));
    const [ok, broken] = await Promise.all([run("card", "verdict.json", "-o", "card.html"), run("card", "broken.json", "-o", "b.html")]);
    expect(ok.code).toBe(0);
    const html = readFileSync(join(CWD, "card.html"), "utf-8");
    expect(html).toContain("Free rivals already do this.");
    expect(html).toMatch(/Evidence<\/span>.*?>n\/a</s); // evidence was not scored
    expect(broken.code).toBe(1);
    expect(broken.stderr).toContain("verdict");
  }, 40_000);

  it("MCP offers fact checking without a provider", async () => {
    expect(toolDefinitions.map((t) => t.name)).toEqual(expect.arrayContaining(["research_idea", "verify_report"]));
    const r = await handleToolCall("verify_report", { markdown: "Costs $50 (http://127.0.0.1/x)." });
    expect(r.text).toContain("0 of 1 cited facts found");
  });
});
