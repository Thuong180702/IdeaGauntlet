# IdeaGauntlet

**Stop building products nobody pays for. Put your idea through trial before users do.**

Ask a normal AI chat about your startup idea and it cheers you on (*"Great pain point! Build an MVP!"*).
**IdeaGauntlet** puts your idea in front of an **8-role adversarial court**, checks every score against **real retrieved research** (stripping hallucinated citations), fits every plan to your **real budget & weekly hours**, and hands you the **cheapest zero-code kill test** to run this week.

[![npm version](https://img.shields.io/npm/v/idea-gauntlet)](https://www.npmjs.com/package/idea-gauntlet)
[![CI](https://github.com/Thuong180702/IdeaGauntlet/actions/workflows/ci.yml/badge.svg)](https://github.com/Thuong180702/IdeaGauntlet/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/idea-gauntlet)](LICENSE)
[![node](https://img.shields.io/node/v/idea-gauntlet)](https://nodejs.org)

![IdeaGauntlet stress-testing ClaimShield: verdict, verified sourced/judgment scorecard, hallucinated citation caught, Steelman rescue, cross-examination clash, and $120 14-day kill tests](https://raw.githubusercontent.com/Thuong180702/IdeaGauntlet/main/assets/demo.gif)

### Install in 1 command

Use it natively inside your AI coding tool (**zero API keys required**) or from the terminal:

```bash
# Antigravity (native plugin — no API key needed)
agy plugin install https://github.com/Thuong180702/IdeaGauntlet

# Claude Code (native plugin marketplace — no API key needed)
/plugin marketplace add Thuong180702/IdeaGauntlet
/plugin install idea-gauntlet@idea-gauntlet

# Codex CLI / Cursor / universal Agent Skills (no API key needed)
npx skills add Thuong180702/IdeaGauntlet

# Standalone CLI (Anthropic / OpenAI / Gemini / Groq / local Ollama)
npx idea-gauntlet court examples/IDEA.md --budget "$8000" --time "15h/week"
```

---

## Why IdeaGauntlet instead of asking ChatGPT?

| | Generic AI chat | IdeaGauntlet |
|---|---|---|
| **Bias** | Sycophantic — validates your pitch | Steelman-first, then 7+ specialist skeptics & auto-spawned domain counsel cross-examine it |
| **Citations** | Invents stats and reports freely | Verifies every citation against retrieved research; **strips hallucinations** and downgrades scores to `judgment` |
| **Your constraints** | Suggests "run paid ads" & "14-day sprints" | Tailors every test, timeline, and risk to your real `--budget`, `--time`, `--background`, and `--assets` |
| **Next step** | Vague "do customer discovery" | **Assumption Ledger** with pre-committed **numeric kill thresholds**, ordered cheapest-fatal-test-first in code |

---

## Example — watch it dismantle a "sure-fire" AI SaaS

Take an idea that sounds like a guaranteed B2B AI winner on paper ([`examples/IDEA.md`](examples/IDEA.md)):

> **ClaimShield:** An AI insurance denial appeal agent for independent US dental and physical therapy clinics (Dentrix / Eaglesoft / Open Dental / WebPT), priced at **$399/mo + 5% of recovered claims**.
> **Founders:** 2 ex-Stripe/ML engineers · `$8,000` savings · `15h/week` nights & weekends · brother-in-law owns a 3-chair dental clinic in New York.

Most LLMs respond with *"Great pain point! Build an MVP with your brother-in-law's clinic!"*
Here is what IdeaGauntlet actually surfaces — read the full reports:
[**Quick**](examples/sample-quick-report.md) · [**Court (8-role debate)**](examples/sample-court-report.md) · [**Assumption Ledger**](examples/sample-assumptions-report.md)

> 🔪 **Your $8,000 budget won't even pay for Dentrix's API setup fees and SOC 2 — and your 5% recovered-claims fee is likely illegal fee-splitting in your brother-in-law's own state (New York).**

| Dimension | Score | Basis | Evidence |
|---|---|---|---|
| Buildability | 3/10 | `sourced` | Dentrix Developer Program requires multi-thousand-dollar setup fees + monthly royalties + SOC 2 Type II — impossible on $8k. Open Dental's public REST API has $0 partner toll. |
| Monetization | 3/10 | `sourced` | Charging 5% of recovered claims collides with NY Education Law § 6509-a (fee-splitting) and Medicare 42 CFR § 424.73 — must switch to flat SaaS. |
| Distribution | 3/10 | `judgment` | Brother-in-law is a warm-family false positive; dental office managers only take calls 9am–4pm weekdays while both founders work full-time jobs. |
| Pain | 7/10 | `judgment` | Denials hurt cash flow, though post-denial prose fails when original chart notes lack X-rays. _(unverified citation stripped & downgraded)_ |

Then **Court mode** doesn't just kill the idea — its Steelman rescues the survivable wedge (**Open Dental–only, flat $299–$599/mo SaaS, sold through outsourced dental billing agencies where 1 buyer = 15 clinics**), Cross-Examination exposes the real product fork (**post-denial appeal letters vs. pre-submission chart scrubbing**), and **Assumption Ledger** turns it into a **$120, 14-day zero-code kill test** before writing a single line of code.

---

## Contents

- [Get started (CLI)](#get-started)
- [Tell it what you have](#tell-it-what-you-have)
- [Commands](#commands)
- [What it refuses to fake](#what-it-refuses-to-fake)
- [Options](#options)
- [Output formats](#output-formats)
- [Use it elsewhere](#use-it-elsewhere) — Antigravity, Claude Code, Codex, Cursor, MCP, TypeScript, REST, GitHub Action
- [Configuration](#configuration)

---

## Get started

**1. Install** (or skip this and use `npx idea-gauntlet ...`)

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
[Configuration](#configuration). Already use **Antigravity, Claude Code, Codex, or Cursor**?
You need **no API key at all** — see [Antigravity / Claude Code / Codex / Cursor](#antigravity--claude-code--codex--cursor).

**3. Run it**

```bash
idea-gauntlet quick examples/IDEA.md --budget "$8000" --time "15h/week"
```

Stuck? `idea-gauntlet` with no arguments prints a getting-started screen, and
`idea-gauntlet doctor` tells you which model will be used and what to fix.

The idea can be inline text, a `.md` / `.txt` file, or `-` to read stdin:

```bash
idea-gauntlet court idea.md
cat idea.md | idea-gauntlet assumptions -
```

---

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

---

## Commands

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

---

## What it refuses to fake

### Scores say whether they are evidence or a guess

Every score is labelled `sourced` (backed by research that was actually retrieved) or
`judgment` (the model's opinion). A model cannot promote its own guess: the sources it
cites are checked against the retrieved research, and any citation that isn't there is
stripped, flagged as unverified, and the score drops to `judgment`. Each report states the
ratio plainly:

> **Evidence-backed:** 3/7 scored dimensions `●●●○○○○` — 1 claimed citation was not found in the
> research and was not counted.

With no research available (`--no-search`, or offline), every score is `judgment` and the
report says so.

### Assumptions come with a number that kills them

```bash
idea-gauntlet assumptions examples/IDEA.md --budget "$8000" --time "15h/week"
```

| # | Assumption | If false | Test | Time | Cost | Kill threshold |
|---|---|---|---|---|---|---|
| 1 | ≥35% of denied dental claims are appealable (not missing chart/X-rays) | FATAL | Audit 40 redacted EOB denials with a freelance dental biller | 4d | $120 | Fewer than 12 of 40 denials are appealable without new chart evidence |
| 2 | Non-family clinics/agencies will send redacted denials to a 2-person team | FATAL | Cold-outreach 20 Open Dental clinics + 15 billing agencies w/ 90s Loom | 7d | $0 | Fewer than 3 of 35 orgs send ≥3 real redacted denials |
| 3 | Buyers will pay $299–$599/mo flat instead of illegal % rev-share | FATAL | Invoice pilot clinics/agencies after 5 manual appeal drafts | 3d | $0 | 0 of 4 non-family pilot orgs pay flat monthly fee |

> **Resolving every fatal assumption:** 14 days, $120 (zero code, zero live PHI). See the full [Assumption Ledger](examples/sample-assumptions-report.md).

A threshold must contain a number, decided before you run the test. The order is computed
in code (criticality × uncertainty × cheapness), not left to the model.

### Failures are failures

If the model call fails or returns nothing usable, you get an error — not a plausible-looking
placeholder. A report that is only partly usable says so at the top of the file.

---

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

---

## Output formats

```bash
idea-gauntlet quick "Your idea" -o report.md                   # Markdown (default)
idea-gauntlet court "Your idea" --format html -o report.html   # styled page, radar chart, diagrams
idea-gauntlet quick "Your idea" --format card -o idea.html     # writes idea.card.html
idea-gauntlet quick "Your idea" --json                         # for scripts
```

`--format card` renders a single 1200×630 image-sized page — verdict, score radar, top
risks, and the one-line takeaway — made to screenshot and share.

---

## Use it elsewhere

### Antigravity / Claude Code / Codex / Cursor

No IdeaGauntlet API key is needed — your AI coding tool supplies the model and runs the
6 bundled skills (`gauntlet-quick`, `gauntlet-court`, `gauntlet-assumptions`,
`gauntlet-users`, `gauntlet-mvp`, `gauntlet-compare`) natively.

**Fastest 1-command install straight from GitHub:**

- **Antigravity:**
  ```bash
  agy plugin install https://github.com/Thuong180702/IdeaGauntlet
  ```
- **Claude Code:**
  ```bash
  /plugin marketplace add Thuong180702/IdeaGauntlet
  /plugin install idea-gauntlet@idea-gauntlet
  ```
- **Codex CLI** (or universal across Claude / Codex / Cursor / Antigravity):
  ```bash
  npx skills add Thuong180702/IdeaGauntlet
  ```
  *(Or inside a Codex session: `$skill-installer https://github.com/Thuong180702/IdeaGauntlet`)*

**Or install globally via npm** (auto-detects `~/.gemini/config`, `~/.claude`, `~/.codex`,
`~/.cursor`, non-destructive, reversible with `idea-gauntlet uninstall`):

```bash
npm install -g idea-gauntlet
idea-gauntlet install   # or `idea-gauntlet setup --all` to commit into one repo
```

Then just ask in chat:

```text
Use IdeaGauntlet court mode to stress-test this idea:
An AI insurance denial appeal agent for independent US dental & PT clinics
($399/mo + 5% of recovered claims). We are 2 ex-Stripe/ML engineers with $8,000,
15 hours/week nights & weekends, and a brother-in-law who owns a dental clinic in NY.
```

### MCP

```bash
idea-gauntlet mcp
```

Exposes 20 tools (`quick_critique`, `run_court`, `build_assumption_ledger`,
`run_gtm_strategy`, …). Every idea tool accepts an optional `founder` object with the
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
- uses: Thuong180702/IdeaGauntlet@v1
  with:
    idea-file: IDEA.md
    mode: court            # or quick
    api-key: ${{ secrets.IDEAGAUNTLET_API_KEY }}
```

A complete workflow that posts the verdict as a PR comment is in
[`.github/workflows/example-idea-gauntlet.yml`](.github/workflows/example-idea-gauntlet.yml).

---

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

---

## Development

```bash
npm install
npm run lint && npm run typecheck && npm test && npm run build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

## License

MIT — Copyright © 2026 [Thuong180702](https://github.com/Thuong180702). See [LICENSE](LICENSE) for details.

---

<sub>Built by <a href="https://github.com/Thuong180702">Thuong180702</a> · Copyright © 2026 Thuong180702</sub>
