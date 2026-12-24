import { describe, it, expect } from "vitest";
import { cac } from "cac";
import { normalizeOptions } from "../../src/utils/parseInput.js";

/** Parse with the real arg parser: the original bug was a mismatch with how it names `--no-*` flags. */
function parse(...flags: string[]): Record<string, unknown> {
  let seen: Record<string, unknown> = {};
  const cli = cac("test");
  cli
    .command("quick <idea>")
    .option("--no-search", "Disable web search")
    .action((_idea: string, options: Record<string, unknown>) => { seen = options; });
  cli.parse(["node", "test", "quick", "an idea", ...flags]);
  return normalizeOptions(seen);
}

describe("normalizeOptions", () => {
  it("turns --no-search into noSearch, which every command reads", () => {
    expect(parse("--no-search").noSearch).toBe(true);
  });

  it("leaves web search on by default", () => {
    expect(parse().noSearch).toBeFalsy();
  });
});
