# Command line, MCP and library

Most people only need the [skill](README.md). This page covers everything else.

## Commands that need no API key

| Command | What it does |
|---|---|
| `research <idea>` | Competitor prices from their own sites, App Store ratings and in-app prices, GitHub activity, and verbatim Hacker News comments, each with a link. `--query "short keywords"` and `--url <competitor>` can be repeated |
| `verify <report.md>` | Re-opens every cited page and checks the numbers and quotes are on it. Exits 1 if any are not found or a page will not open |
| `card <verdict.json>` | Draws a 1200×630 PNG. `--report report.md` stamps it with a live fact-check |

`verify` works on any Markdown with links, whoever wrote it. It matches text; it cannot tell whether a claim is interpreted correctly. PNG output uses your installed Chrome or Edge, or `npx playwright install chromium`.

Searches send the idea's keywords to DuckDuckGo (or Serper), Apple, GitHub and Hacker News.

## Set up a model

**1. Install** (or use `npx idea-gauntlet ...`)

```bash
npm install -g idea-gauntlet
```

**2. Pick a model** — one of:

```bash
export ANTHROPIC_API_KEY=sk-ant-...      # Anthropic (default: claude-sonnet-5)
export OPENAI_API_KEY=sk-...             # OpenAI (default: gpt-4o-mini)
export GEMINI_API_KEY=AIza...            # Google Gemini (default: gemini-2.5-flash)
export GROQ_API_KEY=gsk_...              # Groq (default: llama-3.3-70b-versatile)
idea-gauntlet quick "..." --ollama --model llama3   # local, free
```

Any OpenAI-compatible endpoint works too (OpenRouter, Together, LM Studio…) — see
[Configuration](#configuration). Inside Claude Code, Codex, Cursor or Antigravity you need
**no API key**: use the [skill](README.md#install) instead.

**3. Run it**

```bash
idea-gauntlet quick "An AI agent that appeals denied insurance claims for dental clinics" --budget "$8000" --time "15h/week"
```

Stuck? `idea-gauntlet` with no arguments prints a getting-started screen, and
`idea-gauntlet doctor` tells you which model will be used and what to fix.

The idea can be inline text, a `.md` / `.txt` file, or `-` to read stdin:

```bash
idea-gauntlet court idea.md
cat idea.md | idea-gauntlet assumptions -
```

## Commands that use your model

**Start here**

| Command | What you get |
|---|---|
| `quick <idea>` | Verdict, scorecard, top risks and assumptions, competitors, the fastest test to run |
| `court <idea>` | Seven specialist roles debate the idea; a judge rules. Slower, deeper |
| `assumptions <idea>` | What must be true, the number that kills each assumption, and which to test first |

**Plan the next step**

| Command | What you get |
|---|---|
| `mvp <idea>` | A minimal validation plan: what not to build, experiments, kill criteria, pivots |
| `users <idea>` | Synthetic personas with objections and interview questions (fictional — not research) |
| `interview <idea>` | A simulated customer-discovery interview with one persona |
| `compare <a> <b> ...` | Side-by-side scoring to decide which idea to validate first |

**Go deeper**

| Command | What you get |
|---|---|
| `gtm <idea>` | Beachhead segment, ranked channels, first-100-customers playbook, budget split |
| `compete <idea>` | Competitor profiles, positioning map, attack vectors (`--depth deep`) |
| `revenue <idea>` | Revenue models ranked by fit, with pricing tiers |
| `founder <idea>` | Founder-market fit: advantages, gaps, co-founder profile (needs `--background`) |
| `evolve <idea>` | The main bottleneck and three structural pivots (`--focus monetization`) |
| `compliance <idea>` | Regulatory and privacy risks — GDPR, HIPAA, AI Act… (`--regions us,eu`) |
| `pitch <idea>` | Investor deck outline (`--template yc \| sequoia \| a16z`) |

**Run in bulk, track over time**

| Command | What you get |
|---|---|
| `batch <file>` | Screen many ideas, one per line (`--mode quick \| court \| users \| mvp`) |
| `ensemble <idea>` | Same idea through several models; consensus and disagreement (`--models a,b`) |
| `history [id]` | Reports saved with `--save`; `--evolve <old-id>` shows score changes |
| `trend [id]` | Re-research a saved idea for new competitors |
| `interactive [idea]` | REPL: refine the idea, switch modes, `/defend` against the court, `/drill` into a risk |

**Setup and integration:** `doctor`, `setup`, `install`, `uninstall`, `status`, `init`,
`templates`, `mcp`, `serve`, `team`. Run `idea-gauntlet <command> --help` for any of them.

> Synthetic users and simulated interviews are fictional archetypes. Scores are diagnostic
> signals, not predictions. Neither replaces talking to real customers.

## Tell it what you have

Generic advice ("run paid ads", "a 14-day sprint") is useless if you have $500 and evenings
only. Tell IdeaGauntlet your resources and every command fits its plan to them: tests you
can afford, real calendar time at your pace, your existing audience used first, and your
skill gaps called out as risks.

```bash
idea-gauntlet mvp idea.md \
  --background "Backend dev, 6 years. No mobile, design or sales experience" \
  --budget "$3000" \
  --time "10h/week alongside a full-time job" \
  --deadline "decide in 4 months whether to quit" \
  --assets "Admin of a 2,000-member Facebook group of cafe owners; a cafe that will pilot"
```

Set it once in `.ideagauntlet.json` instead of repeating flags:

```json
{
  "founder": {
    "background": "Backend dev, no sales experience",
    "team": "solo",
    "budget": "$3000",
    "time": "10h/week",
    "assets": "2,000-member Facebook group of cafe owners"
  }
}
```

This is about what is *feasible for you*, not what is *true about the market*: your
self-description is never treated as evidence and can never make a score `sourced`.

## Options

**Your situation** — all analysis commands

| Option | Example |
|---|---|
| `--background <text>` | `"Backend dev, no sales experience"` |
| `--team <text>` | `"solo"` / `"2 founders: dev + designer"` |
| `--budget <amount>` | `"$3000"` |
| `--time <text>` | `"10h/week alongside a job"` |
| `--deadline <text>` | `"decide in 4 months"` |
| `--assets <text>` | `"newsletter with 1,200 subscribers"` |

**The idea** — most analysis commands

| Option | Example |
|---|---|
| `--stage <stage>` | `napkin`, `pre-mvp`, `mvp`, `growth` |
| `--market <text>` | `"independent cafes in Vietnam"` |
| `--target-users <list>` | `"cafe owners,baristas"` |

**Output and model** — all analysis commands

| Option | Purpose |
|---|---|
| `-o, --output <file>` | Write to a file instead of stdout |
| `--json` | Machine-readable output |
| `--format <fmt>` | `html` (quick, court, users, mvp, compare), `card` (quick, court), `pdf` (quick) |
| `--lang <code>` | Answer in `vi`, `es`, `fr`, `de`, `ja`, `zh`, `ko`, `pt`, `it`, `ru`, `ar` |
| `--save` | Keep the report in history (quick, court, users, mvp, compare) |
| `--no-search` | Skip web research (faster, but every score becomes `judgment`) |
| `--model`, `--ollama`, `--api-key`, `--base-url` | Choose the model for this run |
| `--quiet` | Hide warnings |

`--lang` translates prose only; verdicts, score keys, numbers, and citations stay as-is so
evidence checking still works.

## Output formats

```bash
idea-gauntlet quick "Your idea" -o report.md                   # Markdown (default)
idea-gauntlet court "Your idea" --format html -o report.html   # styled page, radar chart, diagrams
idea-gauntlet quick "Your idea" --format card -o idea.html     # writes idea.card.html
idea-gauntlet quick "Your idea" --json                         # for scripts
```

`--format card` renders a single 1200×630 image-sized page: the one-line takeaway, top risks, every score
as a line on a receipt, and the verdict as a stamp. Made to screenshot and share.

## Integrations

### MCP

```bash
idea-gauntlet mcp
```

Exposes 22 tools. `research_idea` and `verify_report` need no key; the rest (`quick_critique`, `run_court`, `build_assumption_ledger`,
`run_gtm_strategy`, …) use your configured model. Every idea tool accepts an optional `founder` object with the
same fields as the CLI flags.

### TypeScript

```ts
import { runGauntlet, runAssumptionLedger, ClaudeProvider } from "idea-gauntlet";

const provider = new ClaudeProvider({ apiKey: process.env.ANTHROPIC_API_KEY! });

const report = await runGauntlet({
  idea: "AI insurance denial appeal agent for independent US dental clinics ($399/mo + 5% recovered)",
  mode: "court", // quick | court | users | mvp | compare
  founder: { budget: "$8000", time: "15h/week", background: "2 ex-Stripe/ML engineers, no HIPAA experience" },
  provider,
});
console.log(report.markdown);

const ledger = await runAssumptionLedger(
  { idea: "Open Dental flat-fee claim denial copilot for dental billing agencies ($599/mo)" },
  provider,
);
```

Every engine is exported (`runGTMEngine`, `runCompetitiveIntelligenceEngine`,
`runRevenueModelEngine`, …). Bring your own model by implementing `LLMProvider`
(`{ kind: "custom", complete(prompt, options) }`). Deep-dive engines reject with
`AnalysisFailedError` when the model gives no usable answer.

### REST API

```bash
idea-gauntlet serve --port 3000 --api-token "$(openssl rand -hex 16)"
```

Binds to `127.0.0.1` by default. Use `--host 0.0.0.0` only together with `--api-token`
(or `IDEAGAUNTLET_API_TOKEN`).

### GitHub Action

Critique `IDEA.md` on every pull request that changes it:

```yaml
- uses: Thuong180702/IdeaGauntlet@v0.10.0
  with:
    idea-file: IDEA.md
    mode: court            # or quick
    api-key: ${{ secrets.IDEAGAUNTLET_API_KEY }}
```

A complete workflow that posts the verdict as a PR comment is in
[`.github/workflows/example-idea-gauntlet.yml`](.github/workflows/example-idea-gauntlet.yml).

## Configuration

**Environment variables**

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Use Anthropic (default model `claude-sonnet-5`) |
| `OPENAI_API_KEY` | Use OpenAI (default model `gpt-4o-mini`) |
| `GEMINI_API_KEY` | Use Google Gemini via OpenAI-compatible endpoint (default `gemini-2.5-flash`) |
| `GROQ_API_KEY` | Use Groq (default model `llama-3.3-70b-versatile`) |
| `IDEAGAUNTLET_API_KEY`, `IDEAGAUNTLET_BASE_URL`, `IDEAGAUNTLET_MODEL` | Any OpenAI-compatible endpoint |
| `IDEAGAUNTLET_LANG` | Default report language |
| `IDEAGAUNTLET_SEARCH_PROVIDER`, `IDEAGAUNTLET_SEARCH_API_KEY` | Use Serper for web research instead of the free sources |
| `IDEAGAUNTLET_QUIET` | Hide warnings |

**`.ideagauntlet.json`** — looked up from the current directory upward. CLI flags win.

```json
{
  "model": "claude-sonnet-5",
  "lang": "vi",
  "founder": { "budget": "$3000", "time": "10h/week" }
}
```

**Custom court roles** — `idea-gauntlet court idea.md --roles roles.json`. A role with an
existing `id` replaces it; a new `id` is added.

```json
[
  {
    "id": "regulator",
    "name": "Food Safety Regulator",
    "stance": "skeptic",
    "mandate": "Attack anything that touches food handling or hygiene rules.",
    "mustAddress": ["Which permits are required?", "What happens after a failed inspection?"]
  }
]
```

