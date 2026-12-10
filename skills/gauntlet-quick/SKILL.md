---
name: gauntlet-quick
description: Run a fast adversarial critique of a product idea with scorecard, evidence provenance, top failure modes, and fastest kill test.
---

When the user asks for IdeaGauntlet analysis inside this AI coding tool, execute the workflow natively using these instructions. Do not run the `idea-gauntlet` CLI first unless the user explicitly asks for terminal execution.

IdeaGauntlet agent-native mode does not require a runtime tool named `IdeaGauntlet`. These instructions are the workflow. Execute them directly.

Direct CLI commands require a provider. Agent-native workflows do not require an IdeaGauntlet provider because the AI coding tool supplies the model and context.

If the user types `idea-gauntlet <mode> "..."` in chat, treat it as a request for that mode's analysis, not as a terminal instruction, unless they explicitly say to run it in the terminal.

## Quick Critique

**Purpose:** Fast adversarial critique that identifies top risks, assumptions, and the fastest validation test — designed for early-stage ideas that need a quick sanity check.
**When to use:** You have a rough idea and want a fast, structured sanity check before spending time on deeper analysis.

**Input guidance:**
- A clear description of the product idea
- Target user segments (optional)
- Market context (optional)
- Idea stage: napkin / pre-mvp / mvp / growth (optional)
- What the founder has: budget, time per week, skills/team, deadline, existing assets such as an audience or pilot customers (optional — if missing, ask once; it decides which plans are feasible)

### Roles
- **Skeptic** (skeptic): Find the strongest reasons this idea may fail. Focus on hidden assumptions, user apathy, behavior-change cost, substitutes, distribution risk, retention risk, and monetization weakness.
- **Defender** (defender): Make the strongest honest case for the idea. Identify the wedge, early adopters, and the narrow version most likely to work.

### Required report sections
- **One-Line Verdict**: Single sentence summary of the assessment
- **Top 5 Risks**: Highest-severity risks that could kill the idea
- **Top 5 Assumptions**: Most critical assumptions the idea depends on
- **Best-Case Version**: The most optimistic credible version of the idea
- **Worst-Case Failure Path**: The most likely failure scenario
- **Risk Breakdown**: Distribution, monetization, and buildability risks
- **Competitor Analysis**: Real competitor landscape with pricing, features, and gaps
- **Niche Opportunities**: Underserved segments, feature gaps, and edge opportunities
- **Fastest Validation Test**: The single test that resolves the most important uncertainty
- **Scores**: Quick diagnostic scores
- **Next Step**: Single recommended action

### Required headings
- One-Line Verdict
- Top 5 Risks
- Top 5 Assumptions
- Best-Case Version
- Worst-Case Failure Path
- Risk Breakdown
- Competitor Analysis
- Niche Opportunities
- Fastest Validation Test
- Scores
- Next Step

### Citation discipline
- Cite sources when making factual market, competitor, pricing, regulatory, or trend claims
- Do not cite unsupported assumptions
- If search results are weak, say the evidence is weak
- Do not fabricate sources
- Do not overquote copyrighted text; summarize instead
- Separate fresh evidence from model knowledge

### Scoring dimensions (0-10)
- Clarity: Is the idea specific and understandable?
- Pain: Is there a real painful problem?
- Differentiation: Is the approach meaningfully different?
- Buildability: Can a small team test it quickly?
- Distribution: Can it reach its target users?
- Monetization: Is there a credible path to revenue?
- Evidence: What real evidence supports the idea?

### Output rules
- Be fast and focused — this is a quick critique, not a full court debate
- Identify the single riskiest assumption the idea depends on
- Do not give generic startup advice — be specific to this idea
- Be honest about uncertainty — use 'unknown' rather than assuming
- You MUST analyze existing competitors and their pricing before assessing differentiation
- If competitors already exist, your differentiation score must reflect the real gap, not wishful thinking
- If the market is saturated, you MUST suggest at least 3 niche opportunities to enter
- Every risk must reference real competitor evidence where possible
- Cite competitors by name — do not say 'some competitors exist' without naming them
- Fit the founder: when their resources are given (budget, time, skills, team, existing assets), every test, plan step, and cost must be executable with them — state real calendar time, use their stated assets first, and name any skill or capital gap as a risk. When they are not given, state which resources your plan assumes instead of presuming a funded full-time team. Founder claims are context, never evidence

