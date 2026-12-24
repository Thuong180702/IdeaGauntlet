import type { WebSearchProvider, SearchResult } from "./types.js";
import { warnIfError } from "../utils/warn.js";
import { fetchHtml } from "./pageFetcher.js";
import { htmlToText } from "../utils/htmlText.js";
import { withConcurrency } from "../utils/concurrency.js";

/**
 * Apple App Store search (public iTunes Search API, no key).
 * Rating counts and prices are hard numbers about how much traction an existing app has.
 */
export class AppStoreProvider implements WebSearchProvider {
  kind = "appstore" as const;
  blocked = false;

  async search(query: string, maxResults = 5): Promise<SearchResult[]> {
    try {
      const params = new URLSearchParams({ media: "software", entity: "software", country: "us", limit: String(maxResults * 2), term: query });
      const response = await fetch(`https://itunes.apple.com/search?${params}`, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) {
        this.blocked = true;
        return [];
      }
      const data = JSON.parse(await response.text());
      const apps = [...(data?.results ?? [])].sort((a: any, b: any) => (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0));
      return apps.map((app: any) => ({
        title: app.trackName ?? "",
        url: String(app.trackViewUrl ?? "").split("?")[0],
        snippet: describeApp(app),
      })).filter((r: SearchResult) => r.title && r.url);
    } catch (err: any) {
      this.blocked = true;
      warnIfError(`appStore: search "${query}" failed`, err);
      return [];
    }
  }
}

/** The API reports every freemium app as "Free"; the real prices are on the store page. */
export async function addInAppPrices(apps: SearchResult[], limit = 8): Promise<SearchResult[]> {
  return withConcurrency(apps.map((app, i) => async () => {
    if (!app.snippet.startsWith("Free |")) return app;
    const html = i < limit ? await fetchHtml(app.url, 10_000) : null;
    const prices = html ? inAppPrices(htmlToText(html)) : [];
    const label = !html ? "Free download, in-app prices not checked"
      : prices.length > 0 ? `Free download, in-app: ${prices.join(", ")}` : "Free, no in-app purchases listed";
    return { ...app, snippet: app.snippet.replace("Free", label) };
  }), 3);
}

function inAppPrices(text: string): string[] {
  const lines = text.split("\n");
  const prices: string[] = [];
  for (const line of lines.slice(lines.indexOf("In-App Purchases") + 1 || lines.length)) {
    if (line === "Yes") continue;
    if (!/[$€£]\s?\d/.test(line)) break;
    prices.push(line);
  }
  return [...new Set(prices)].slice(0, 6);
}

export function describeApp(app: any): string {
  const count = app.userRatingCount ?? 0;
  return [
    app.formattedPrice,
    count > 0 ? `${Number(app.averageUserRating).toFixed(2)}/5 from ${count} ratings (US store)` : "no ratings yet (US store)",
    app.currentVersionReleaseDate ? `last updated ${String(app.currentVersionReleaseDate).slice(0, 10)}` : "",
    String(app.description ?? "").replace(/\s+/g, " ").slice(0, 200),
  ].filter(Boolean).join(" | ");
}
