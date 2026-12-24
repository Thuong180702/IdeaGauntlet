# IdeaGauntlet

**Find out why your startup idea fails, with receipts.**

Ask an AI about your idea and it says "great pain point!" and invents a market size. IdeaGauntlet makes your coding agent argue against the idea using real prices, real ratings and real complaints. Then plain code, not a model, re-opens every link to check the numbers are really there.

[![npm version](https://img.shields.io/npm/v/idea-gauntlet)](https://www.npmjs.com/package/idea-gauntlet)
[![CI](https://github.com/Thuong180702/IdeaGauntlet/actions/workflows/ci.yml/badge.svg)](https://github.com/Thuong180702/IdeaGauntlet/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/idea-gauntlet)](LICENSE)

![Animation: an app idea is typed in, a receipt prints five products with prices, each line is checked against its source, a wrong price is crossed out and corrected, and the idea is stamped WEAK](https://raw.githubusercontent.com/Thuong180702/IdeaGauntlet/main/assets/demo.gif)

<sub>Prices and ratings are from the [real report](examples/quietroom-report.md). The $19 is an error we planted to show the check.</sub>

## Install

One command, every feature, no API key. Your agent does the thinking.

**Claude Code**

```
/plugin marketplace add Thuong180702/IdeaGauntlet
/plugin install idea-gauntlet@idea-gauntlet
```

**Codex, Cursor and other agents**

```bash
npx skills add Thuong180702/IdeaGauntlet
```

**Antigravity**

```bash
agy plugin install https://github.com/Thuong180702/IdeaGauntlet
```

Then ask in plain words, in any language:

> Is this worth building? An app where AI companions keep you company while you work. I'm solo, low budget, 30 days.

## What you get

A verdict you can post, drawn by `card` and stamped with a live fact-check:

[![Verdict card for Quietroom: weak, 3 out of 10. Four rivals already do this. Together they have 17 US App Store ratings.](https://raw.githubusercontent.com/Thuong180702/IdeaGauntlet/main/assets/quietroom-card.png)](examples/quietroom-report.md)

And the reasons behind it. This is from a real run on 24 December 2026:

[![Dot chart. Four AI-style rivals have 17 US ratings together; dubbii, which uses real people on video, has 860.](https://raw.githubusercontent.com/Thuong180702/IdeaGauntlet/main/assets/quietroom-ratings.png)](examples/quietroom-report.md)

It also found what each rival charges, a study in the idea's favour, and a free two-week test that would settle it. **[Read the full report](examples/quietroom-report.md).**

## Ask for what you need

| Say | You get |
|---|---|
| "quick critique" | Verdict, rivals and prices, top risks, the fastest test |
| "take it to court" | Seven roles argue it out, then a judge rules |
| "what should I test first?" | Riskiest assumptions, each with the number that means stop |
| "who else does this?" | Competitor table with prices, traction and complaints |
| "how big is the market?" | Bottom-up sizing and unit economics you can edit |
| "how do I get 100 customers?" | Channels and messages that fit your hours and budget |
| "compare these ideas" | Which to test first, and what would change the answer |

It also plans MVPs, pricing, compliance checks, interview practice, founder fit, stronger variants of the idea, and pitches. In Claude Code you can call it directly with `/idea-gauntlet:gauntlet`.

## Try it without installing

```bash
npx idea-gauntlet research "body doubling app for remote workers" --url https://www.focusmate.com
```

And check any AI-written report that has links in it:

```bash
npx idea-gauntlet verify report.md
```

## What it will not do

- **Pass off a guess as a fact.** Outside facts carry a link. Everything else is labelled `[judgment]`, `[target]` or `[founder]`.
- **Call a blocked search an empty market.** It tells you which sources refused to answer.
- **Pretend invented users are research.** Personas and practice interviews are always marked fictional.
- **Predict success.** `verify` proves a number is on the page, not that it was read correctly. Nothing here replaces talking to customers.

## More

- [Command line, MCP server, TypeScript, REST and GitHub Action](CLI.md): run it with your own model, in scripts or in CI
- [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

MIT © 2026 [Thuong180702](https://github.com/Thuong180702)
