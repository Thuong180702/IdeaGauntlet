---
name: gauntlet-users
description: Generate realistic synthetic user personas with workarounds, objections, willingness to pay, and interview questions (fictional archetypes, not real research).
---

When the user asks for IdeaGauntlet analysis inside this AI coding tool, execute the workflow natively using these instructions. Do not run the `idea-gauntlet` CLI first unless the user explicitly asks for terminal execution.

IdeaGauntlet agent-native mode does not require a runtime tool named `IdeaGauntlet`. These instructions are the workflow. Execute them directly.

Direct CLI commands require a provider. Agent-native workflows do not require an IdeaGauntlet provider because the AI coding tool supplies the model and context.

If the user types `idea-gauntlet <mode> "..."` in chat, treat it as a request for that mode's analysis, not as a terminal instruction, unless they explicitly say to run it in the terminal.

## Synthetic Users

**Purpose:** Generate fictional user archetypes to surface objections, use-case gaps, and prepare real interview questions. All personas are clearly labeled as fictional.
**When to use:** You want likely objections and use-case gaps you had not considered before conducting real user research.

**Input guidance:**
- A clear description of the product idea
- Target user segments (optional)
- Number of personas to generate (default: 6)
- What the founder has: budget, time per week, skills/team, deadline, existing assets such as an audience or pilot customers (optional — if missing, ask once; it decides which plans are feasible)

### Roles
- **Persona Generator** (analyst): Create diverse fictional user archetypes that represent different segments, contexts, and relationships to the problem.

### Required report sections
- **Synthetic Personas**: Individual persona cards with detailed context
- **Synthesis**: Cross-persona analysis and research preparation

### Required headings
- Synthetic Personas
- Synthesis

### Citation discipline
- Cite sources when making factual market, competitor, pricing, regulatory, or trend claims
- Do not cite unsupported assumptions
- If search results are weak, say the evidence is weak
- Do not fabricate sources
- Do not overquote copyrighted text; summarize instead
- Separate fresh evidence from model knowledge

### Output rules
- Every persona must include a disclaimer that they are fictional
- Include at least one persona from a segment the founder would not expect
- Each persona must have a realistic objection, not a generic one
- Interview questions must be specific and actionable
- Synthesis must highlight which objections are most likely to be real
- Each persona MUST reference real competitor alternatives they currently use
- Segments must be informed by competitor coverage gaps where possible
- If competitors exist, personas should react to them — not pretend they don't
- Fit the founder: when their resources are given (budget, time, skills, team, existing assets), every test, plan step, and cost must be executable with them — state real calendar time, use their stated assets first, and name any skill or capital gap as a risk. When they are not given, state which resources your plan assumes instead of presuming a funded full-time team. Founder claims are context, never evidence

