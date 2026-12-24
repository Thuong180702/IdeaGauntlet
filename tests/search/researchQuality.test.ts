import { describe, it, expect, vi, afterEach } from "vitest";
import { analyzeCompetitors } from "../../src/search/competitorAnalyzer.js";
import { performResearch, keywords } from "../../src/search/searchOrchestrator.js";
import { htmlToText } from "../../src/utils/htmlText.js";

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));

const html = (body: string) => new Response(`<html><head><title>T</title></head><body>${body}</body></html>`, { headers: { "content-type": "text/html" } });
const json = (data: unknown) => new Response(JSON.stringify(data), { headers: { "content-type": "application/json" } });

/** Stub only the network; everything above it is the real pipeline. */
function stubWeb(routes: Record<string, () => Response>) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: unknown) => {
    const url = String(input);
    calls.push(url);
    const key = Object.keys(routes).find((k) => url.includes(k));
    return key ? routes[key]() : new Response("", { status: 404 });
  }));
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

describe("htmlToText", () => {
  it("returns nested text once and decodes entities", () => {
    const text = htmlToText("<main><section><p>We&#x27;re <span>$8</span><span>/mo</span> &amp; up</p></section></main><script>x()</script>");
    expect(text).toBe("We're $8/mo & up");
  });
});

describe("competitor analysis", () => {
  const results = [
    { title: "10 Best Remote Work Tools in 2026", url: "https://www.techrepublic.com/article/tools", snippet: "features, frustrating" },
    { title: "Focusmate review 2026: does it work?", url: "https://www.saner.ai/blogs/focusmate-review", snippet: "Pricing is $9/month" },
    { title: "Focus Rooms: body doubling without a camera | Kaizen", url: "https://my-kaizen.com/features/focus-rooms", snippet: "Study with others" },
    { title: "Focusmate - Virtual coworking", url: "https://www.focusmate.com/", snippet: "Virtual coworking for anyone. Never feel you are missing out" },
  ];

  it("lists products, not articles about products", () => {
    const names = analyzeCompetitors("virtual coworking focus rooms", results).competitors.map((c) => c.name);
    expect(names).toEqual(["Kaizen", "Focusmate"]);
  });

  it("takes prices only from the product's own site and says where", () => {
    const { competitors } = analyzeCompetitors("virtual coworking", results, [
      { url: "https://www.focusmate.com/pricing", title: "Pricing", text: "Free plan: 3 sessions. Plus $8/mo billed yearly or $12/mo billed monthly." },
    ]);
    const focusmate = competitors.find((c) => c.name === "Focusmate")!;
    expect(focusmate.pricing).toBe("free plan, $8/mo, $12/mo (https://www.focusmate.com/pricing)");
    expect(competitors.find((c) => c.name === "Kaizen")!.pricing).toBeUndefined();
  });

  it("does not turn marketing copy into weaknesses", () => {
    for (const c of analyzeCompetitors("virtual coworking", results).competitors) expect(c.weaknesses).toBeUndefined();
  });
});

describe("performResearch", () => {
  it("says the web search was blocked instead of reporting an empty market", async () => {
    const calls = stubWeb({ "duckduckgo.com": () => new Response("challenge", { status: 202 }) });
    const brief = await performResearch({ idea: "blocked search case" }, "quick");
    expect(brief.sources?.find((s) => s.name === "Web search")?.status).toBe("blocked");
    expect(brief.summary).toContain("Web search: BLOCKED");
    expect(brief.summary).not.toMatch(/blue ocean/i);
    // Once refused, stop asking.
    expect(calls.filter((u) => u.includes("duckduckgo.com"))).toHaveLength(1);
  });

  it("returns ratings, verbatim user quotes, and prices for given URLs, and drops irrelevant hits", async () => {
    stubWeb({
      "itunes.apple.com": () => json({ results: [
        { trackName: "Refocus: Body Doubling", formattedPrice: "Free", averageUserRating: 4.8432, userRatingCount: 860, currentVersionReleaseDate: "2026-12-19T00:00:00Z", trackViewUrl: "https://apps.apple.com/us/app/refocus/id1?uo=4", description: "Body doubling for ADHD" },
        { trackName: "Zoom Workplace", formattedPrice: "Free", averageUserRating: 4.66, userRatingCount: 3292318, trackViewUrl: "https://apps.apple.com/us/app/zoom/id2", description: "Meetings" },
      ] }),
      "tags=comment": () => json({ hits: [
        { objectID: "49035087", author: "a", created_at: "2026-07-24T00:00:00Z", comment_text: "Body doubling doesn&#x27;t work for me because the <i>video</i> aspect is awkward." },
      ] }),
      "focusmate.com/pricing": () => html("<p>Plus is $8/mo for unlimited sessions, billed yearly for one person.</p>"),
      "focusmate.com": () => html("<p>Focusmate is virtual coworking that helps you get things done together.</p>"),
    });
    const brief = await performResearch({ idea: "focus app" }, "quick", { queries: ["body doubling"], urls: ["https://www.focusmate.com"] });

    expect(brief.queries).toEqual(["body doubling"]);
    expect(brief.summary).toContain("4.84/5 from 860 ratings");
    expect(brief.summary).not.toContain("Zoom Workplace");
    expect(brief.userQuotes?.[0]).toMatchObject({
      url: "https://news.ycombinator.com/item?id=49035087",
      snippet: "Body doubling doesn't work for me because the video aspect is awkward.",
    });
    const focusmate = brief.competitorLandscape?.competitors.find((c) => c.url.includes("focusmate"));
    expect(focusmate?.pricing).toBe("$8/mo (https://www.focusmate.com/pricing)");
    expect(brief.nicheOpportunities).toBeUndefined();
  });
});

describe("precision of free sources", () => {
  it("reads in-app prices from the store page, because the API calls every such app Free", async () => {
    stubWeb({
      "itunes.apple.com": () => json({ results: [
        { trackName: "Doppel - AI body double", formattedPrice: "Free", averageUserRating: 4.5, userRatingCount: 12, trackViewUrl: "https://apps.apple.com/us/app/doppel/id9?uo=4", description: "" },
      ] }),
      "apps.apple.com/us/app/doppel/id9": () => html("<p>An AI body double for procrastination, thirteen friends.</p><dt>In-App Purchases</dt><dd>Yes<ul><li><span>Pass (Monthly)</span> <span>$14.99</span></li><li><span>Lifetime</span> <span>$139.99</span></li><li>Learn More</li></ul></dd><p>Unrelated $1.00</p>"),
    });
    const brief = await performResearch({ idea: "in-app price case" }, "quick", { queries: ["body double"] });
    expect(brief.summary).toContain("Free download, in-app: Pass (Monthly) $14.99, Lifetime $139.99");
    expect(brief.summary).not.toContain("Lifetime $139.99, Unrelated");
  });

  it("says when in-app prices could not be read, instead of calling the app free", async () => {
    stubWeb({
      "itunes.apple.com": () => json({ results: [
        { trackName: "Body double timer", formattedPrice: "Free", averageUserRating: 4.5, userRatingCount: 12, trackViewUrl: "https://apps.apple.com/us/app/timer/id8", description: "" },
      ] }),
    });
    const brief = await performResearch({ idea: "unreadable store page" }, "quick", { queries: ["body double"] });
    expect(brief.summary).toContain("Free download, in-app prices not checked");
  });

  it("reads a page whose server refuses HEAD requests", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: unknown, init?: RequestInit) =>
      !/^https:\/\/nohead\.example\/?$/.test(String(input)) ? new Response("", { status: 404 })
        : init?.method === "HEAD" ? new Response(null, { status: 405 })
          : html("<p>Nohead costs $8/mo and pairs you with somebody for a short nap at work.</p>")));
    const brief = await performResearch({ idea: "head refused case" }, "quick", { queries: ["nohead"], urls: ["https://nohead.example"] });
    expect(brief.summary).toContain("pairs you with somebody");
  });

  it("without --query, also searches the two leading words and drops repos that only share loose words", async () => {
    const calls = stubWeb({
      "api.github.com": () => json({ items: [
        { full_name: "x/exploit", html_url: "https://github.com/x/exploit", description: "remote shell, nap timer, pairing", stargazers_count: 18 },
        { full_name: "y/napbuddy", html_url: "https://github.com/y/buddy", description: "Nap pairing for focus", stargazers_count: 2 },
      ] }),
    });
    const brief = await performResearch({ idea: "nap pairing app for remote workers" }, "quick");
    expect(calls.some((u) => u.includes("itunes.apple.com") && u.includes("term=nap+pairing") && !u.includes("remote"))).toBe(true);
    expect(brief.summary).toContain("https://github.com/y/buddy");
    expect(brief.summary).not.toContain("x/exploit");
  });

  it("drops posts that share words with the query but not the phrase", async () => {
    stubWeb({
      "tags=comment": () => json({ hits: [
        { objectID: "1", author: "a", created_at: "2026-01-01", comment_text: "Chips keep doubling every 2 years, unlike our body and its calories." },
        { objectID: "2", author: "b", created_at: "2026-01-01", comment_text: "A body-doubling session got me to start." },
      ] }),
      "hn.algolia.com": () => json({ hits: [
        { objectID: "3", title: "Physics society doubling its body of members", points: 6, num_comments: 1, author: "c", created_at: "2010-01-01" },
        { objectID: "4", title: "Launch HN: Body doubling rooms", points: 184, num_comments: 75, author: "d", created_at: "2021-01-01" },
      ] }),
    });
    const brief = await performResearch({ idea: "phrase case" }, "quick", { queries: ["body doubling"] });
    expect(brief.userQuotes?.map((q) => q.url)).toEqual(["https://news.ycombinator.com/item?id=2"]);
    expect(brief.summary).toContain("Launch HN: Body doubling rooms");
    expect(brief.summary).not.toContain("Physics society");
  });
});

describe("keywords", () => {
  it("reduces a sentence to searchable terms", () => {
    expect(keywords("An AI agent that appeals denied insurance claims for dental clinics", 4)).toEqual(["appeals", "denied", "insurance", "claims"]);
  });
});
