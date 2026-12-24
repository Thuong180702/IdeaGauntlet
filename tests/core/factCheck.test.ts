import { describe, it, expect, vi, afterEach } from "vitest";
import { checkFacts, formatFactCheck, loadSourceText } from "../../src/core/factCheck.js";

vi.mock("node:dns/promises", () => ({ lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]) }));
afterEach(() => vi.unstubAllGlobals());

const PAGES: Record<string, string> = {
  "https://focusmate.com/pricing": "Plus\n$8/mo billed yearly\n$12/mo billed monthly",
  "https://kff.org/denials": "In 2023, insurers denied 19% of in-network claims, about 73 million. Fewer than 1 percent were appealed.",
  "https://news.ycombinator.com/item?id=1": "I hate having a webcam turned on all day with strangers. It’s a “damn shame”.",
  "https://apps.apple.com/us/app/x/id1": "4.84/5 from 7443 ratings",
};
const load = async (url: string) => PAGES[url] ?? null;
const statuses = async (md: string) => (await checkFacts(md, load)).checks.map((c) => c.status);

describe("checkFacts", () => {
  it("confirms numbers and quotes that are on the cited page", async () => {
    expect(await statuses("- [Focusmate](https://focusmate.com/pricing) costs $8/mo, or $12 monthly.")).toEqual(["confirmed"]);
    expect(await statuses("Insurers denied 19% of claims, 73 million ([KFF](https://kff.org/denials)).")).toEqual(["confirmed"]);
    expect(await statuses("| X | 4.84 | 7,443 ratings | https://apps.apple.com/us/app/x/id1 |")).toEqual(["confirmed"]);
    expect(await statuses('One user: "I hate having a webcam ... with strangers" (https://news.ycombinator.com/item?id=1)')).toEqual(["confirmed"]);
  });

  it("flags a number the page does not contain and names it", async () => {
    const r = await checkFacts("Focusmate costs $8/mo or $19/mo ([pricing](https://focusmate.com/pricing)).", load);
    expect(r.checks[0]).toMatchObject({ status: "not_found", missing: ["$19"], line: 1 });
    expect(r.notFound).toBe(1);
  });

  it("does not accept a longer number, another unit, or a reworded quote", async () => {
    expect(await statuses("73% denied ([KFF](https://kff.org/denials))")).toEqual(["not_found"]);
    expect(await statuses("7 billion claims, $12 ([KFF](https://kff.org/denials))")).toEqual(["not_found"]);
    expect(await statuses("$1 a month ([p](https://focusmate.com/pricing))")).toEqual(["not_found"]);
    expect(await statuses('"Everybody loves having a webcam on" (https://news.ycombinator.com/item?id=1)')).toEqual(["not_found"]);
  });

  it("never counts an unreadable page as confirmed", async () => {
    expect(await statuses("Costs $50 (https://dead.example/x)")).toEqual(["unreachable"]);
  });

  it("does not confirm a fact because of a source cited for another sentence", async () => {
    const r = await checkFacts("Focusmate is $8 (https://focusmate.com/pricing). Insurers deny $8 (https://kff.org/denials).", load);
    expect(r.checks.map((c) => c.status)).toEqual(["confirmed", "not_found"]);
  });

  it("lists money and percentages with no source, unless labelled as a judgment or target", async () => {
    const r = await checkFacts([
      "The market is worth $4 billion.",
      "We would charge $15 [judgment].",
      "Stop if fewer than 5% reply [target].",
      "Pain: 7/10",
      "```", "costs $99", "```",
    ].join("\n"), load);
    expect(r.uncited.map((u) => u.line)).toEqual([1]);
    expect(r.checks).toEqual([]);
  });

  it("separates a link without a checkable fact from a confirmed fact", async () => {
    const r = await checkFacts("Popular with students ([site](https://focusmate.com/pricing)).", load);
    expect(r).toMatchObject({ confirmed: 0, linkOnly: 1 });
  });
});

describe("formatFactCheck", () => {
  it("states what a pass means and what to fix", async () => {
    const r = await checkFacts("Costs $19 ([p](https://focusmate.com/pricing)).\nWorth $4 billion.", load);
    const text = formatFactCheck(r);
    expect(text).toContain("0 of 1 cited facts found at their source");
    expect(text).toMatch(/line 1.*\$19.*focusmate\.com\/pricing/s);
    expect(text).toContain("line 2");
    expect(text).toContain("does not prove the claim is interpreted correctly");
  });
});

describe("politeness", () => {
  it("opens one page at a time per site", async () => {
    let open = 0, most = 0;
    await checkFacts([1, 2, 3].map((n) => `Costs $${n}0 (https://shop.example/${n}).`).join("\n"), async () => {
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return "";
    });
    expect(most).toBe(1);
  });
});

describe("loadSourceText", () => {
  const app = { results: [{ trackName: "X", formattedPrice: "Free", averageUserRating: 4.5, userRatingCount: 13, description: "" }] };
  const stub = (pageStatuses: number[]) => vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    String(url).includes("itunes.apple.com")
      ? new Response(JSON.stringify(app))
      : new Response("<li>Monthly</li><li>$14.99</li>", { status: pageStatuses.shift() ?? 500, headers: { "content-type": "text/html" } })));

  it("retries a page that fails once", async () => {
    stub([503, 200]);
    expect(await loadSourceText("https://apps.apple.com/us/app/x/id1", 0)).toContain("$14.99");
  });

  it("reports a store page it cannot open as unreadable, not as missing the price", async () => {
    stub([503, 503]);
    expect(await loadSourceText("https://apps.apple.com/us/app/x/id1", 0)).toBeNull();
  });
});
