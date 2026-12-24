import type { SearchResult, PageContent, CompetitorInfo, CompetitorLandscape } from "./types.js";

/**
 * Competitor analyzer — picks products out of raw search results.
 *
 * Deliberately conservative: articles, listicles and directories are not competitors,
 * prices count only when read on the product's own site, and nothing is inferred about
 * strengths or weaknesses. What cannot be read from a page is left out, not guessed.
 */

const ARTICLE_PATH = /\/(blogs?|articles?|news|guides?|focus-guides|knowledge|learn|resources?|posts?|pulse|reviews?|compare|best|vs|wiki|press|stories|research|topics|library|insights|category|tags?|forum|questions)(\/|$)/i;
const ARTICLE_TITLE = /^\s*(the\s+)?\d+\s|\b(best|top)\s+\d+|\b(how to|guide|reviews?|alternatives?|vs\.?|what is|what are|why|statistics|report|explained|comparison)\b/i;
const NOT_A_PRODUCT_HOST = /(^|\.)(reddit|quora|youtube|wikipedia|linkedin|facebook|instagram|twitter|x|medium|substack|g2|capterra|getapp|sourceforge|softwareadvice|trustpilot|producthunt|techrepublic|forbes|techcrunch|zapier|pcmag|cnet|statista|news\.ycombinator|play\.google)\.(com|org|net)$|\.(gov|edu)$/i;

const UNIT = "(?:user|seat|member|provider|location|clinic|letter|claim|session|month|mo|year|yr|week|wk|day|hour|hr)";
const PRICE = new RegExp(`[$€£]\\s?\\d[\\d,]*(?:\\.\\d{1,2})?\\s*(?:\\/|per|a)\\s*${UNIT}\\b(?:\\s*(?:\\/|per)\\s*${UNIT}\\b)?`, "gi");
const BARE_PRICE = /[$€£]\s?\d[\d,]*(?:\.\d{1,2})?/g;

export function analyzeCompetitors(
  idea: string,
  searchResults: SearchResult[],
  pageContents: PageContent[] = [],
): CompetitorLandscape {
  const ideaTerms = keywords(idea, 8);
  const byProduct = new Map<string, CompetitorInfo>();

  for (const r of searchResults) {
    if (!isProductPage(r)) continue;
    const key = productKey(r.url);
    if (byProduct.has(key)) continue;
    const pages = pageContents.filter((p) => productKey(p.url) === key);
    const text = `${r.title} ${r.snippet ?? ""}`.toLowerCase();
    const hits = ideaTerms.filter((t) => text.includes(stem(t))).length;
    byProduct.set(key, {
      name: productName(r),
      url: r.url,
      type: hits >= Math.max(2, Math.ceil(ideaTerms.length / 2)) ? "direct" : "indirect",
      pricing: findPricing(pages),
      notes: r.snippet?.slice(0, 300) || pages[0]?.description,
    });
  }

  const competitors = [...byProduct.values()].slice(0, 15);
  const n = competitors.length;
  const saturationLevel = n >= 8 ? "high" : n >= 4 ? "medium" : n >= 1 ? "low" : "unknown";
  return {
    competitors,
    saturationLevel,
    analysisNote:
      `${n} product(s) picked out of ${searchResults.length} search results. ` +
      "This counts what the search returned; it does not measure the market. Few or no products found is not evidence that none exist.",
  };
}

const STOP_WORDS = new Set(("a an the for and or but is are was be to in on of with that this these those it its their them they who which " +
  "into from by as at we our you your i my me app apps tool tools platform service software agent ai using use uses helps help lets let make makes " +
  "based via per where when automatically").split(" "));

/** The content words of a sentence, in order. Search APIs match keywords, not prose. */
export function keywords(text: string, max: number): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}-]*/gu) ?? [];
  return [...new Set(words.filter((w) => w.length > 2 && !STOP_WORDS.has(w)))].slice(0, max);
}

export function stem(word: string): string {
  return word.length > 4 ? word.replace(/(ies|es|s|ing|ed)$/, "") : word;
}

/** Does this hit actually talk about the query? Free search APIs pad results with popular junk. */
export function isRelevant(r: SearchResult, query: string): boolean {
  const terms = keywords(query, 6);
  const text = `${r.title} ${r.snippet}`.toLowerCase();
  return terms.filter((t) => text.includes(stem(t))).length >= Math.ceil((terms.length * 2) / 3);
}

/** Stricter: two neighbouring query words also appear next to each other, in order. */
export function mentionsPhrase(text: string, query: string): boolean {
  const terms = keywords(query, 6).map(stem);
  if (terms.length < 2) return text.toLowerCase().includes(terms[0] ?? "");
  return terms.slice(1).some((t, i) => new RegExp(`${escapeRegExp(terms[i])}[\\p{L}\\p{N}]*[^\\p{L}\\p{N}]+${escapeRegExp(t)}`, "iu").test(text));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isProductPage(r: { title: string; url: string }): boolean {
  try {
    const u = new URL(r.url);
    return !NOT_A_PRODUCT_HOST.test(u.hostname) && !ARTICLE_PATH.test(u.pathname) && !ARTICLE_TITLE.test(r.title);
  } catch {
    return false;
  }
}

/** One key per product: the site, or the individual listing on stores that host many products. */
function productKey(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    return host === "apps.apple.com" || host === "github.com" ? host + u.pathname.toLowerCase().replace(/\/$/, "") : host;
  } catch {
    return url;
  }
}

function productName(r: SearchResult): string {
  const segments = r.title.split(/\s+[-|–—·]\s+|:\s+/).map((s) => s.trim()).filter(Boolean);
  const host = new URL(r.url).hostname.replace(/^www\./, "");
  if (host === "apps.apple.com" || host === "github.com") return (segments[0] ?? r.title).slice(0, 60);
  const label = host.split(".").slice(-2)[0].replace(/[^a-z0-9]/gi, "").toLowerCase();
  const matching = segments.find((s) => {
    const n = s.replace(/[^a-z0-9]/gi, "").toLowerCase();
    return n.length > 2 && (label.includes(n) || n.includes(label));
  });
  const isHome = new URL(r.url).pathname.length <= 1;
  return (matching ?? (isHome && segments[0] ? segments[0] : label)).slice(0, 60);
}

function findPricing(pages: PageContent[]): string | undefined {
  const pricingFirst = [...pages].sort((a, b) => Number(/pric|plans/i.test(b.url)) - Number(/pric|plans/i.test(a.url)));
  for (const page of pricingFirst) {
    const free = page.text.match(/\bfree (?:plan|tier|forever)\b/i) ? ["free plan"] : [];
    let prices = page.text.match(PRICE) ?? [];
    if (prices.length === 0 && /pric|plans/i.test(page.url)) prices = page.text.match(BARE_PRICE) ?? [];
    const unique = [...new Set([...free, ...prices.map((p) => p.replace(/\s+/g, " ").replace(/\s?\/\s?(month|mo)\b/i, "/mo"))])].slice(0, 6);
    if (prices.length > 0) return `${unique.join(", ")} (${page.url})`;
  }
  return undefined;
}
