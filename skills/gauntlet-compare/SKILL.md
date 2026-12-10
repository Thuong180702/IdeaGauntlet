---
name: gauntlet-compare
description: Compare multiple product ideas side-by-side across key viability dimensions to decide which one to validate first.
---

When the user asks for IdeaGauntlet analysis inside this AI coding tool, execute the workflow natively using these instructions. Do not run the `idea-gauntlet` CLI first unless the user explicitly asks for terminal execution.

IdeaGauntlet agent-native mode does not require a runtime tool named `IdeaGauntlet`. These instructions are the workflow. Execute them directly.

Direct CLI commands require a provider. Agent-native workflows do not require an IdeaGauntlet provider because the AI coding tool supplies the model and context.

If the user types `idea-gauntlet <mode> "..."` in chat, treat it as a request for that mode's analysis, not as a terminal instruction, unless they explicitly say to run it in the terminal.

## Idea Comparison

**Purpose:** Compare multiple product ideas across structured dimensions to identify which idea to validate first, which has the best long-term potential, and which risks each carries.
**When to use:** You need to choose between multiple ideas and want a structured comparison before deciding what to validate first.

**Input guidance:**
- 2-4 product ideas with clear descriptions
- Target user segments (optional)
- Market context (optional)
- What the founder has: budget, time per week, skills/team, deadline, existing assets such as an audience or pilot customers (optional — if missing, ask once; it decides which plans are feasible)

### Roles
- **Comparison Analyst** (analyst): Objectively evaluate each idea across the same criteria. Identify relative strengths and risks. Do not play favorites — let the analysis speak.

### Required report sections
- **Comparison Matrix**: Side-by-side scores across all criteria
- **Per-Idea Strengths**: What each idea does best
- **Per-Idea Risks**: The most dangerous risk per idea
- **Best Idea for Fast Validation**: Which idea can be tested most quickly
- **Best Idea for Long-Term Upside**: Which idea has the most potential if it works
- **Kill Tests Per Idea**: Specific tests per idea that could invalidate it
- **Competitor Landscape Per Idea**: How saturated is the market for each idea?
- **Niche Opportunities Per Idea**: Edge opportunities for each idea
- **Recommendation**: Which idea to pursue and what caveats apply

### Required headings
- Comparison Matrix
- Per-Idea Strengths
- Per-Idea Risks
- Best Idea for Fast Validation
- Best Idea for Long-Term Upside
- Kill Tests Per Idea
- Competitor Landscape Per Idea
- Niche Opportunities Per Idea
- Recommendation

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
- Urgency: Do users need this now?
- Market Accessibility: Can the market be reached?
- Distribution: Can it reach users at reasonable cost?
- Monetization: Is there a credible path to revenue?
- Differentiation: Is it meaningfully different?
- Build Complexity: How complex is it to build?
- Time to Validate: How quickly can it be tested?
- Evidence: What real evidence supports it?
- Competitive Advantage: Does this idea have a real edge over existing competitors?
- Niche Potential: Can it enter an underserved niche?

### Output rules
- Score all ideas on the same criteria — do not use different standards
- Each pick (fast validation, long-term upside) must have reasoning
- Kill tests must be specific to each idea, not generic
- Recommendation must include caveats and conditions
- Do not rank ideas if the comparison is inconclusive — say so
- You MUST research and name real competitors for each idea before scoring
- If a market is saturated, score niche-potential based on real gaps found
- Cite competitors by name — do not say 'some competitors exist' without naming them
- Fit the founder: when their resources are given (budget, time, skills, team, existing assets), every test, plan step, and cost must be executable with them — state real calendar time, use their stated assets first, and name any skill or capital gap as a risk. When they are not given, state which resources your plan assumes instead of presuming a funded full-time team. Founder claims are context, never evidence

