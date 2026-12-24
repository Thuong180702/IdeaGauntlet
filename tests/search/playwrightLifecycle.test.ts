import { describe, it, expect, vi } from "vitest";

const close = vi.fn(async () => {});
const newContext = vi.fn(async () => { throw new Error("page crashed"); });
vi.mock("playwright", () => ({ chromium: { launch: vi.fn(async () => ({ newContext, close, isConnected: () => true })) } }));
vi.mock("node:dns/promises", () => ({ lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]) }));

import { checkLiveness, fetchPagesPlaywright } from "../../src/search/playwrightFetcher.js";

describe("headless browser lifecycle", () => {
  // An open browser keeps Node alive, so a command would print its report and never exit.
  it("closes the browser when the batch is done, even if a page fails", async () => {
    expect(await fetchPagesPlaywright(["https://example.com"])).toEqual([]);
    expect(newContext).toHaveBeenCalled();
    expect(close).toHaveBeenCalledTimes(1);
  });
});

describe("liveness check", () => {
  it("does not follow redirects, which could lead to a private address", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }));
    vi.stubGlobal("fetch", fetchMock);
    await checkLiveness("https://example.com");
    vi.unstubAllGlobals();
    expect(fetchMock.mock.calls[0][1]?.redirect).toBe("manual");
  });
});
