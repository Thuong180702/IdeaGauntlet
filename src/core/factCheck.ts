import { fetchHtml } from "../search/pageFetcher.js";
import { isSafeUrl } from "../search/ssrfGuard.js";
import { describeApp } from "../search/appStoreProvider.js";
import { htmlToText } from "../utils/htmlText.js";
import { warnIfError } from "../utils/warn.js";

/**
 * Fact check: re-open every cited page and look for the number or quote on it.
 *
 * A model will happily attach a real URL to a figure that page never states. This is
 * plain text matching with no model involved, so the author of a report cannot talk
 * its way past it. It proves presence, not meaning, and the output says so.
 */

export type FactStatus = "confirmed" | "not_found" | "unreachable" | "link_only";

export interface FactCheckItem {
  line: number;
  text: string;
  status: FactStatus;
  urls: string[];
  /** Numbers or quotes that none of the cited pages contain. */
  missing: string[];
}

export interface FactCheckResult {
  checks: FactCheckItem[];
  confirmed: number;
  notFound: number;
  unreachable: number;
  linkOnly: number;
  /** Money and percentages stated without a source or a label. */
  uncited: Array<{ line: number; text: string }>;
}

const LABELLED = /\[(judgment|estimate|target|founder)\]/i;
const URL_PATTERN = /https?:\/\/[^\s<>"'`|\])]+(?:\([^\s<>()]*\)[^\s<>"'`|\])]*)?/g;
const SCALE = "(?:\\s?(?:thousand|million|billion|trillion|bn|mm|mn|[kmb])\\b)?";
const NUMBER = new RegExp(`[$€£]\\s?\\d[\\d,]*(?:\\.\\d+)?${SCALE}|\\d[\\d,]*(?:\\.\\d+)?\\s?(?:%|percent\\b)|\\b\\d[\\d,]*(?:\\.\\d+)?${SCALE}`, "gi");

export async function checkFacts(
  markdown: string,
  load: (url: string) => Promise<string | null> = (url) => loadSourceText(url),
): Promise<FactCheckResult> {
  const statements = splitStatements(markdown);
  const cited = statements.filter((s) => s.urls.length > 0);
  const urls = [...new Set(cited.filter((s) => s.facts.length > 0).flatMap((s) => s.urls))];

  const sources = new Map<string, string | null>();
  const bySite = new Map<string, string[]>();
  for (const url of urls) {
    const site = url.split("/")[2];
    bySite.set(site, [...(bySite.get(site) ?? []), url]);
  }
  // One page at a time per site: stores throttle bursts, and a throttled page cannot confirm anything.
  await Promise.all([...bySite.values()].map(async (siteUrls) => {
    for (const url of siteUrls) {
      const text = await load(url);
      sources.set(url, text === null ? null : normalize(text));
    }
  }));

  const checks = cited.map((s): FactCheckItem => {
    const base = { line: s.line, text: s.text, urls: s.urls };
    if (s.facts.length === 0) return { ...base, status: "link_only", missing: [] };
    const pages = s.urls.map((u) => sources.get(u)).filter((t): t is string => typeof t === "string");
    const missing = s.facts.filter((f) => !pages.some((page) => contains(page, f)));
    if (missing.length === 0) return { ...base, status: "confirmed", missing };
    // The fact may be on the page that would not open, so this is not a contradiction.
    return { ...base, status: pages.length < s.urls.length ? "unreachable" : "not_found", missing };
  });

  const count = (status: FactStatus) => checks.filter((c) => c.status === status).length;
  return {
    checks,
    confirmed: count("confirmed"),
    notFound: count("not_found"),
    unreachable: count("unreachable"),
    linkOnly: count("link_only"),
    uncited: statements
      .filter((s) => s.urls.length === 0 && s.facts.some((f) => /[$€£%]|percent/i.test(f)))
      .map(({ line, text }) => ({ line, text })),
  };
}

interface Statement { line: number; text: string; urls: string[]; facts: string[] }

function splitStatements(markdown: string): Statement[] {
  const out: Statement[] = [];
  let fenced = false;
  markdown.split(/\r?\n/).forEach((raw, i) => {
    if (/^\s*(```|~~~)/.test(raw)) { fenced = !fenced; return; }
    if (fenced || !raw.trim() || /^\s*\|?[\s:|-]+\|?\s*$/.test(raw)) return;
    // A table row is one statement; prose is split so a citation covers only its own sentence.
    const parts = /^\s*\|/.test(raw) ? [raw] : raw.split(/(?<=[.!?][)"”*_]*)\s+(?=[A-Z0-9"“[*_])/);
    for (const text of parts) {
      if (LABELLED.test(text)) continue;
      const urls = [...new Set((text.match(URL_PATTERN) ?? []).map((u) => u.replace(/[.,;:!?*_]+$/, "")))];
      out.push({ line: i + 1, text: text.trim(), urls, facts: extractFacts(text) });
    }
  });
  return out;
}

function extractFacts(text: string): string[] {
  const prose = text
    .replace(/\]\([^)]*\)/g, "]")
    .replace(URL_PATTERN, " ")
    .replace(/^\s*(?:#+|[-*+]|\d+[.)])\s+/, "")
    .replace(/\b\d+(?:\.\d+)?\s?\/\s?(?:10|5)\b/g, " "); // scores such as 7/10

  const quotes = [...prose.matchAll(/["“]([^"“”]+)["”]/g)].map((m) => m[1]).filter((q) => q.trim().split(/\s+/).length >= 4);
  let rest = prose;
  for (const q of quotes) rest = rest.replace(q, " ");

  const numbers = (rest.match(NUMBER) ?? []).map((n) => n.trim()).filter((n) => {
    if (/[$€£%]|percent|[a-z]/i.test(n)) return true;
    if (/^(19|20)\d\d$/.test(n)) return false; // a year
    return n.replace(/\D/g, "").length >= 2; // single digits match by accident
  });
  return [...new Set([...quotes, ...numbers])];
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/\s+/g, " ");
}

function contains(page: string, fact: string): boolean {
  const f = normalize(fact);
  const n = f.match(/^([$€£])?\s?(\d+(?:\.\d+)?)\s?(.*)$/);
  if (!n || f.split(" ").length >= 4) return containsQuote(page, f);
  const [, currency, digits, unit] = n;
  const suffix = /%|percent/.test(unit) ? "\\s?(?:%|percent|per cent)" : unit ? scalePattern(unit) : "";
  const decimals = digits.includes(".") ? "0*" : "(?:\\.0+)?";
  return new RegExp(`${currency ? `\\${currency}\\s?` : "(?<![\\d.])"}${digits.replace(".", "\\.")}${decimals}${suffix}(?![\\d]|\\.\\d)`).test(page);
}

function scalePattern(unit: string): string {
  const forms = { k: "k|thousand", t: "trillion|tn", m: "m|mm|mn|million", b: "b|bn|billion" } as const;
  const key = unit.startsWith("thousand") ? "k" : (unit[0] as keyof typeof forms);
  return `\\s?-?(?:${forms[key] ?? unit})\\b`;
}

function containsQuote(page: string, quote: string): boolean {
  const words = (s: string) => ` ${s.replace(/'/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const haystack = words(page);
  const parts = quote.split(/\.{3}|…|\[[^\]]*\]/).map(words).filter((p) => p.trim());
  let from = 0;
  return parts.length > 0 && parts.every((p) => {
    const at = haystack.indexOf(p, from);
    from = at + p.length - 1;
    return at >= 0;
  });
}

/** Text of a cited page, or null when it cannot be read. One retry, because stores throttle bursts. */
export async function loadSourceText(url: string, retryDelayMs = 2_000): Promise<string | null> {
  const first = await readSource(url);
  if (first !== null || !isSafeUrl(url)) return first;
  await new Promise((done) => setTimeout(done, retryDelayMs));
  return readSource(url);
}

/** Store and repository pages round their numbers, so ask their APIs too. */
async function readSource(url: string): Promise<string | null> {
  try {
    const u = new URL(url);
    const appId = u.hostname === "apps.apple.com" && u.pathname.match(/\/id(\d+)/)?.[1];
    if (appId) {
      const r = await fetch(`https://itunes.apple.com/lookup?id=${appId}&country=us`, { signal: AbortSignal.timeout(10_000) });
      const app = r.ok ? JSON.parse(await r.text())?.results?.[0] : null;
      if (!app) return null;
      const page = await fetchHtml(url, 15_000);
      if (page === null) return null; // in-app prices are only on the page, so the API alone cannot refute them
      return `${app.trackName} | ${describeApp(app)} | ${Number(app.averageUserRating).toFixed(1)} | ${app.description}\n${htmlToText(page)}`;
    }
    const repo = u.hostname === "github.com" && u.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/?$/);
    if (repo) {
      const r = await fetch(`https://api.github.com/repos/${repo[1]}/${repo[2]}`, { headers: { "User-Agent": "idea-gauntlet" }, signal: AbortSignal.timeout(10_000) });
      if (r.ok) {
        const d = JSON.parse(await r.text());
        return `${d.full_name} ${d.description} stars ${d.stargazers_count} forks ${d.forks_count} issues ${d.open_issues_count} pushed ${d.pushed_at}`;
      }
    }
  } catch (err: any) {
    warnIfError(`factCheck: could not read ${url}`, err);
    return null;
  }
  const html = await fetchHtml(url, 15_000);
  if (html === null) return null;
  const text = htmlToText(html);
  // A near-empty page is a script shell or a bot wall: unreadable, not contradicting.
  return text.length < 200 ? null : text;
}

export function formatFactCheck(r: FactCheckResult): string {
  const total = r.confirmed + r.notFound + r.unreachable;
  const lines = [total > 0 ? `${r.confirmed} of ${total} cited facts found at their source.` : "No cited numbers or quotes to check. Nothing in this report is backed by a source."];
  const section = (title: string, items: string[]) => { if (items.length) lines.push("", title, ...items.map((i) => `  ${i}`)); };
  const show = (c: FactCheckItem) => `line ${c.line}: ${c.missing.map((m) => (m.includes(" ") && !/^[$€£\d]/.test(m) ? `"${m}"` : m)).join(", ")}  ← ${c.urls.join(" , ")}`;

  section(`✗ NOT on the cited page (${r.notFound}). Correct or remove:`, r.checks.filter((c) => c.status === "not_found").map(show));
  section(`? Could not open the page (${r.unreachable}). Unconfirmed; use another source or label it [judgment]:`, r.checks.filter((c) => c.status === "unreachable").map(show));
  section(`! Money or percentages without a source (${r.uncited.length}). Cite, or label [judgment] / [target] / [founder]:`,
    r.uncited.map((u) => `line ${u.line}: ${u.text.length > 110 ? `${u.text.slice(0, 107)}...` : u.text}`));
  if (r.linkOnly > 0) lines.push("", `${r.linkOnly} link(s) have no number or quote beside them, so there was nothing to check.`);
  lines.push("", "Found means the number or quote is on the page. It does not prove the claim is interpreted correctly.");
  return lines.join("\n");
}
