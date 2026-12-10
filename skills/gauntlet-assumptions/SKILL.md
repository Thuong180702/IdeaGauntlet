---
name: gauntlet-assumptions
description: Build a falsifiable Assumption Ledger with numeric kill thresholds, zero-code validation tests, and cheapest-idea-killing-test-first priority order.
---

When the user asks for IdeaGauntlet analysis inside this AI coding tool, execute the workflow natively using these instructions. Do not run the `idea-gauntlet` CLI first unless the user explicitly asks for terminal execution.

IdeaGauntlet agent-native mode does not require a runtime tool named `IdeaGauntlet`. These instructions are the workflow. Execute them directly.

Direct CLI commands require a provider. Agent-native workflows do not require an IdeaGauntlet provider because the AI coding tool supplies the model and context.

If the user types `idea-gauntlet <mode> "..."` in chat, treat it as a request for that mode's analysis, not as a terminal instruction, unless they explicitly say to run it in the terminal.

## Assumption Ledger (Falsifiability Engine)

**Purpose:** Surface the 5–7 most dangerous assumptions that must be TRUE for a product idea to work, design the cheapest no-code test that could prove each one FALSE, attach a concrete numeric kill threshold to every assumption, and rank tests by `criticality × uncertainty × cheapness`.
**When to use:** Right after a quick critique or court debate, before building an MVP — when a founder needs to know what to test this week and what exact number means "stop or pivot".

**Input guidance:**
- Ask for or incorporate founder resources (background, team, budget, weekly time, deadline, existing assets) if not provided. State what resources the test plan assumes.
- Treat founder claims as feasibility constraints, never as market evidence.

### Rules
1. **State falsifiable claims, not topics.**
   - BAD: "User demand"
   - GOOD: "Independent dental clinics will pay $299/mo flat rather than use a free spreadsheet or outsourced biller"
2. **Every assumption MUST have a numeric kill threshold** set *before* running the test.
   - BAD: "Low reply rate"
   - GOOD: "Fewer than 3 of 35 cold-outreach prospects send real redacted denials within 7 days"
3. **Zero-code tests first.** Prefer fake-door pages, concierge manual delivery, cold outreach with Loom teardowns, or data audits runnable in days — NOT "build an MVP".
4. **Compute test order strictly:** score each assumption by `criticality (fatal=3, major=2, minor=1) × uncertainty (low confidence=3, medium=2, high=1) × cheapness (<=3 effort=3, <=10=2, >10=1 where effort = days + costUsd/100)`. Run highest priority first (cheapest idea-killing test first).
5. **Sum the budget to de-risk:** show total days and dollars to resolve all `FATAL` assumptions vs. the full ledger.

### Required headings
- This Idea Is Betting On
- Test Order (Cheapest Idea-Killing Test First)
- Budget to De-Risk
