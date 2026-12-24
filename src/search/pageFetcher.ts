import type { PageContent } from "./types.js";
import { isSafeUrlAsync } from "./ssrfGuard.js";
import { warnIfError } from "../utils/warn.js";
import { decodeEntities, htmlToText } from "../utils/htmlText.js";

/**
 * Page content fetcher — retrieves text from URLs so the LLM has
 * real-world context beyond just search snippets.
 *
 * - fetch() with AbortController timeout
 * - HTML → text extraction, each piece of text once
 * - Truncate to maxChars to avoid token explosion
 * - SSRF guard: rejects private/local IPs
 * - Logged fallback (return null on any error, warn to stderr)
 */

const DEFAULT_TIMEOUT_MS = 10_000;
// Increased from 2,000 to 4,000 — richer text for LLM research context.
const DEFAULT_MAX_CHARS = 4_000;
// SEC-06: Cap response body to 5MB — enough for rich content pages,
// while still preventing OOM from oversized/malicious responses.
const MAX_RESPONSE_BYTES = 5_000_000;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

// Tags to completely remove (script, style, nav, footer, header)
const DISCARD_TAGS = ["nav", "footer", "header", "aside", "form"];

export async function fetchPageContent(
  url: string,
  options?: { timeoutMs?: number; maxChars?: number },
): Promise<PageContent | null> {
  const html = await fetchHtml(url, options?.timeoutMs);
  if (html === null) return null;
  const body = html.replace(/<head\b[\s\S]*?<\/head>/i, " ");
  const main = htmlToText(body, DISCARD_TAGS);
  const text = (main.length >= 50 ? main : htmlToText(body)).slice(0, options?.maxChars ?? DEFAULT_MAX_CHARS);
  if (text.length < 50) return null;
  return { url, title: extractTitle(html), text, description: extractMetaDescription(html) };
}

/** Raw HTML of a public page, or null when it cannot be read. Every redirect hop is SSRF-checked. */
export async function fetchHtml(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let response: Response | undefined;
    let target = url;
    for (let hop = 0; hop < 6; hop++) {
      if (!(await isSafeUrlAsync(target))) return null;
      response = await fetch(target, {
        headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
        signal: ctrl.signal,
        redirect: "manual",
      });
      const location = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
      if (!location) break;
      target = new URL(location, target).href;
    }
    if (!response?.ok) return null;

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("text/plain")) return null;

    // SEC-06: Read response body with size limit to prevent OOM
    const reader = response.body?.getReader();
    if (!reader) return await response.text();
    const decoder = new TextDecoder();
    let html = "";
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        warnIfError(`pageFetcher: response exceeded ${MAX_RESPONSE_BYTES} bytes for ${url}`, undefined);
        return null;
      }
      html += decoder.decode(value, { stream: true });
    }
    return html + decoder.decode();
  } catch (err: any) {
    warnIfError(`pageFetcher: failed to fetch ${url}`, err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch multiple page contents concurrently.
 * Limits concurrency to avoid overwhelming network.
 * Returns only successful results (nulls filtered out).
 */
export async function fetchPageContents(
  urls: string[],
  options?: { timeoutMs?: number; maxChars?: number; concurrency?: number },
): Promise<PageContent[]> {
  const concurrency = options?.concurrency ?? 3;
  const results: PageContent[] = [];
  let index = 0;

  async function runNext(): Promise<void> {
    while (index < urls.length) {
      const currentIdx = index++;
      const content = await fetchPageContent(urls[currentIdx], options);
      if (content) results.push(content);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, urls.length) }, () => runNext());
  await Promise.all(workers);

  return results;
}

// ─── HTML extraction helpers ──────────────────────────────────

function extractTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return match ? htmlToText(match[1]).replace(/\n/g, " ") : "";
}

function extractMetaDescription(html: string): string | undefined {
  const metaMatch = html.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=(?:"([^"]+)"|'([^']+)')/i);
  return metaMatch ? decodeEntities(metaMatch[1] ?? metaMatch[2]).trim() : undefined;
}
