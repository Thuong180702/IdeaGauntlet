import type { WebSearchProvider, SearchResult } from "./types.js";
import { warnIfError } from "../utils/warn.js";
import { htmlToText } from "../utils/htmlText.js";

/**
 * DuckDuckGo HTML search provider — free, no API key required.
 *
 * Uses the HTML endpoint (html.duckduckgo.com/html/) and parses the results
 * from the returned HTML. This is the default search provider.
 *
 * Rate limiting: one request per second.
 * Timeout: 10s per request (SEC-07).
 */

const DDG_HTML_URL = "https://html.duckduckgo.com/html/";
const REQUEST_TIMEOUT_MS = 10_000;

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
];

function rotateUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

export class DuckDuckGoProvider implements WebSearchProvider {
  kind = "duckduckgo" as const;
  blocked = false;
  private nextSlot = 0;
  private readonly minDelayMs = 1000;

  async search(query: string, maxResults = 5): Promise<SearchResult[]> {
    // Reserve a slot before waiting, so concurrent callers queue up instead of bursting.
    const slot = Math.max(Date.now(), this.nextSlot);
    this.nextSlot = slot + this.minDelayMs;
    if (slot > Date.now()) await sleep(slot - Date.now());
    // Once refused, asking again only prolongs the block.
    if (this.blocked) return [];

    const userAgent = rotateUserAgent();
    try {
      const params = new URLSearchParams({ q: query });
      const url = `${DDG_HTML_URL}?${params.toString()}`;

      // SEC-07: Add timeout to prevent indefinite hang on unresponsive endpoints.
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": userAgent,
          Accept: "text/html",
        },
        signal: ctrl.signal,
      });
      clearTimeout(timer);

      // DuckDuckGo answers 202 with a challenge page when it rate-limits: not an empty result.
      if (!response.ok || response.status === 202) {
        throw new Error(`DuckDuckGo returned ${response.status}`);
      }

      const html = await response.text();
      return parseDuckDuckGoHtml(html, maxResults);
    } catch (err: any) {
      // DDG failed or was rate-limited. Return empty; the orchestrator still
      // gathers evidence from the API providers and reports this source as blocked.
      this.blocked = true;
      warnIfError(`duckDuckGo: search failed for "${query}"`, err);
      return [];
    }
  }
}

/**
 * Parse DuckDuckGo HTML results page.
 */
function parseDuckDuckGoHtml(html: string, maxResults: number): SearchResult[] {
  const results: SearchResult[] = [];

  const linkRegex =
    /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(html)) !== null && results.length < maxResults) {
    const rawUrl = match[1];
    const titleHtml = match[2];

    let url = rawUrl;
    const uddgMatch = rawUrl.match(/uddg=([^&]+)/);
    if (uddgMatch) {
      try {
        url = decodeURIComponent(uddgMatch[1]);
      } catch (err: any) {
        warnIfError("duckDuckGo: URL decode failed", err);
        url = rawUrl;
      }
    }
    const title = htmlToText(titleHtml).trim();

    const snippetStart = linkRegex.lastIndex;
    const remainingHtml = html.slice(snippetStart, snippetStart + 2000);
    const snippetMatch = remainingHtml.match(
      /<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/,
    );
    const snippet = snippetMatch
      ? htmlToText(snippetMatch[1]).trim()
      : "";

    if (title && url) {
      results.push({ title, url, snippet });
    }
  }

  return results;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
