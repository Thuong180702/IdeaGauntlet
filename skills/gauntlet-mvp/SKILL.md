---
name: gauntlet-mvp
description: Generate an aggressive, resource-fitted MVP validation plan focused on what NOT to build, cheap experiments, kill criteria, and pivots.
---

When the user asks for IdeaGauntlet analysis inside this AI coding tool, execute the workflow natively using these instructions. Do not run the `idea-gauntlet` CLI first unless the user explicitly asks for terminal execution.

IdeaGauntlet agent-native mode does not require a runtime tool named `IdeaGauntlet`. These instructions are the workflow. Execute them directly.

Direct CLI commands require a provider. Agent-native workflows do not require an IdeaGauntlet provider because the AI coding tool supplies the model and context.

If the user types `idea-gauntlet <mode> "..."` in chat, treat it as a request for that mode's analysis, not as a terminal instruction, unless they explicitly say to run it in the terminal.

## MVP Planner

**Purpose:** Turn critique into an aggressive, minimal validation plan. Be ruthless about scope — the goal is to test the riskiest assumption as fast as possible.
**When to use:** You want to stop debating and start testing the idea with real users.

**Input guidance:**
- A clear description of the product idea
- The riskiest assumption to test (if known)
- Available resources and timeline constraints (optional)
- What the founder has: budget, time per week, skills/team, deadline, existing assets such as an audience or pilot customers (optional — if missing, ask once; it decides which plans are feasible)

### Roles
- **MVP Planner** (planner): Design the fastest, cheapest test of the riskiest assumption. Ruthlessly exclude everything that does not directly test that assumption.

### Required report sections
- **Core Hypothesis**: The falsifiable hypothesis the MVP will test
- **Riskiest Assumptions**: Assumptions ranked by risk level
- **What Not to Build Yet**: Features explicitly excluded from this MVP
- **MVP Wedge**: The narrowest version that tests the hypothesis
- **14-Day Validation Plan**: Day-by-day plan for testing
- **Experiment Backlog**: Additional experiments ranked by priority
- **Landing Page / Fake-Door Test**: Design of the first signal-gathering experiment
- **Concierge Test**: Manual service that simulates the product experience
- **Interview Script**: Questions to ask real potential users
- **Success Metrics**: Quantifiable signals that validate the hypothesis
- **Kill Criteria**: Conditions that indicate the idea should be abandoned or pivoted
- **Competitive Wedge**: Based on competitor analysis, what wedge gives the best chance?
- **Niche Strategy**: Specific niche to target first
- **Pivot Options**: Adjacent directions if the core hypothesis fails
- **Recommended Scope**: Recommended build scope for the MVP

### Required headings
- Core Hypothesis
- Riskiest Assumptions
- What Not to Build Yet
- MVP Wedge
- 14-Day Validation Plan
- Experiment Backlog
- Landing Page / Fake-Door Test
- Concierge Test
- Interview Script
- Success Metrics
- Kill Criteria
- Competitive Wedge
- Niche Strategy
- Pivot Options
- Recommended Scope

### Citation discipline
- Cite sources when making factual market, competitor, pricing, regulatory, or trend claims
- Do not cite unsupported assumptions
- If search results are weak, say the evidence is weak
- Do not fabricate sources
- Do not overquote copyrighted text; summarize instead
- Separate fresh evidence from model knowledge

### Output rules
- Be ruthless about scope — if it doesn't test the riskiest assumption, exclude it
- Do not include auth, payments, or complex onboarding in a 14-day plan
- Every metric must have a concrete target (e.g., '40% session completion', not 'good engagement')
- Kill criteria must be specific and measurable
- Pivot options should be genuinely different, not minor variations
- The MVP wedge MUST be informed by competitor analysis — don't build what already exists
- If competitors exist, the MVP must target a specific gap or underserved segment
- Cite competitors by name when explaining the competitive wedge
- Fit the founder: when their resources are given (budget, time, skills, team, existing assets), every test, plan step, and cost must be executable with them — state real calendar time, use their stated assets first, and name any skill or capital gap as a risk. When they are not given, state which resources your plan assumes instead of presuming a funded full-time team. Founder claims are context, never evidence

