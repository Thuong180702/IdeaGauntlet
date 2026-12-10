---
name: gauntlet-court
description: Run a structured 4-phase court debate (Steelman opening, 6+ specialist skeptics, cross-examination, evidence audit, and judge verdict) on a product idea.
---

When the user asks for IdeaGauntlet analysis inside this AI coding tool, execute the workflow natively using these instructions. Do not run the `idea-gauntlet` CLI first unless the user explicitly asks for terminal execution.

IdeaGauntlet agent-native mode does not require a runtime tool named `IdeaGauntlet`. These instructions are the workflow. Execute them directly.

Direct CLI commands require a provider. Agent-native workflows do not require an IdeaGauntlet provider because the AI coding tool supplies the model and context.

If the user types `idea-gauntlet <mode> "..."` in chat, treat it as a request for that mode's analysis, not as a terminal instruction, unless they explicitly say to run it in the terminal.

## Court Mode

**Purpose:** Structured multi-role adversarial debate that stress-tests a product idea from market, distribution, product, technical, business, and user perspectives, then produces a balanced verdict with next actions.
**When to use:** The idea is important enough for deeper critique — court surfaces hidden assumptions and weak points across multiple dimensions.

**Input guidance:**
- A clear description of the product idea
- Target user segments (optional)
- Market context (optional)
- Idea stage: napkin / pre-mvp / mvp / growth (optional)
- What the founder has: budget, time per week, skills/team, deadline, existing assets such as an audience or pilot customers (optional — if missing, ask once; it decides which plans are feasible)

### Evidence research

If web/search tools are available, perform a brief evidence scan before the court debate. Use citations or source names for factual market, competitor, pricing, regulatory, or trend claims. If web/search is unavailable, state that no live research was performed and continue as hypothesis-only analysis.

### Research roles
- **Market Researcher**: Search for demand signals, market category size, growth trends, remote/hybrid work data, and willingness-to-pay indicators in the target market.
- **Competitor Researcher**: Search for existing alternatives, direct and indirect competitors, pricing models, positioning strategies, feature sets, and user reviews or complaints about incumbents.
- **Distribution Researcher**: Search for realistic acquisition channels, relevant communities and forums, SEO keyword opportunities, B2B sales path viability, partnership options, and platform dependency risks.
- **User Behavior Researcher**: Search for user complaints, Reddit and forum discussions, behavior-change requirements, current workarounds, switching costs, and adoption barriers in comparable products.
- **Privacy / Trust Researcher**: Search for privacy concerns in similar products, employee monitoring backlash, relevant regulations (GDPR, CCPA, workplace surveillance laws), trust issues, and compliance requirements.

### Research phases
- **Research Plan**: Define the scope of evidence research: what questions to investigate and what sources to prioritize based on the idea's stage and market.
- **Market Evidence Scan**: Search for market demand, size, growth trends, and willingness-to-pay signals. Use host web/search tools if available. Cite sources.
- **Competitor Evidence Scan**: Search for existing alternatives, pricing, positioning, and user reviews. Use host web/search tools if available. Cite sources.
- **Distribution Evidence Scan**: Search for acquisition channels, communities, SEO opportunities, and sales paths. Use host web/search tools if available. Cite sources.
- **User Behavior Evidence Scan**: Search for user complaints, workarounds, behavior-change requirements, and switching costs. Use host web/search tools if available. Cite sources.
- **Privacy / Trust Evidence Scan**: Search for privacy concerns, regulatory requirements, trust issues, and compliance needs. Use host web/search tools if available. Cite sources.
- **Research Brief**: Summarize all evidence findings. Separate evidence-backed claims from assumptions and unknowns. Identify evidence gaps that the debate should address.

### Research output headings
- Research Brief
- Market Evidence
- Competitor Landscape
- Distribution Evidence
- User Behavior Evidence
- Privacy / Trust Evidence
- Source Notes
- Evidence Gaps

### Roles
- **Market Skeptic** (skeptic): Attacks demand, urgency, willingness to pay, market size, and timing assumptions.
- **Distribution Skeptic** (skeptic): Attacks acquisition channels, CAC, virality assumptions, SEO/content/platform risk, and sales motion.
- **Product Skeptic** (skeptic): Attacks UX complexity, retention, habit formation, onboarding friction, and edge cases.
- **Technical Skeptic** (skeptic): Attacks implementation complexity, reliability requirements, integration dependencies, scalability needs, and operational burden.
- **Business Defender** (defender): Argues the strongest credible wedge, customer segment, pricing, GTM path, and differentiation.
- **Competitor Analyst** (skeptic): Research existing competitors. Analyze their pricing, features, positioning, weaknesses, and market saturation. Identify what they do well and where gaps exist. If the market is saturated, propose niche strategies.
- **User Advocate** (user): Argues from the target user's perspective: jobs-to-be-done, anxieties, switching costs, and realistic alternatives.
- **Judge** (judge): Weighs all arguments, separates evidence from assumptions, identifies decisive unknowns, produces verdict and recommended next tests.

### Required report sections
- **Idea Snapshot**: Brief summary of the idea being evaluated
- **Assumptions Map**: Key assumptions ranked by risk
- **Market Skeptic Case**: Market-focused critique
- **Distribution Skeptic Case**: Distribution-focused critique
- **Product Skeptic Case**: Product-focused critique
- **Technical Skeptic Case**: Technical critique
- **Business Defender Case**: Defense of the idea
- **User Advocate Case**: User-centered challenge
- **Competitor Analyst Case**: Competitor landscape, pricing, features, gaps
- **Cross-Examination**: Synthesis of key exchanges and disagreements
- **Evidence Audit**: Categorize claims by evidence level
- **Kill Tests**: Specific tests that could invalidate the idea
- **Scores**: Diagnostic scoring with reasons
- **Verdict**: Final decision with confidence
- **Competitor Landscape**: Detailed competitor analysis with real data
- **Niche Opportunities**: Specific niches/edges to enter if market is saturated
- **Next Actions**: Actionable next steps

### Required headings
- Research Brief
- Market Evidence
- Competitor Landscape
- Distribution Evidence
- User Behavior Evidence
- Privacy / Trust Evidence
- Source Notes
- Evidence Gaps
- Idea Snapshot
- Assumptions Map
- Market Skeptic Case
- Distribution Skeptic Case
- Product Skeptic Case
- Technical Skeptic Case
- Business Defender Case
- User Advocate Case
- Competitor Analyst Case
- Cross-Examination
- Evidence Audit
- Kill Tests
- Scores
- Verdict
- Niche Opportunities
- Next Actions

### Citation discipline
- Cite sources when making factual market, competitor, pricing, regulatory, or trend claims
- Do not cite unsupported assumptions
- If search results are weak, say the evidence is weak
- Do not fabricate sources
- Do not overquote copyrighted text; summarize instead
- Separate fresh evidence from model knowledge

### Scoring dimensions (0-10)
- Clarity: Is the idea specific and understandable? Can you explain it in one sentence?
- Pain: Is there a real painful problem that users actively try to solve?
- Urgency: Do users need this now, or is it a 'nice to have' that gets deprioritized?
- Differentiation: Is the approach meaningfully different from existing alternatives?
- Distribution: Can the product reach its target users at a reasonable cost?
- Monetization: Is there a credible path to revenue that users will accept?
- Buildability: Can a small team build and test this quickly?
- Retention: Will users return regularly or churn after novelty fades?
- Evidence: What real evidence supports the idea beyond founder belief?
- Overall: Combined assessment — not an average of other scores.

### Output rules
- Provide evidence-aware analysis — clearly label what is known vs assumed
- Be specific and concrete, not generic startup advice
- Do not predict success — identify decisive tests instead
- Every score must include a reason
- Kill tests must have falsifiable signals
- Every argument about differentiation MUST reference real competitors
- The competitor landscape section MUST include at least 3 named competitors if they exist
- If saturation is high, the verdict MUST address niche strategy
- Cite competitors by name — do not say 'some competitors exist' without naming them
- Fit the founder: when their resources are given (budget, time, skills, team, existing assets), every test, plan step, and cost must be executable with them — state real calendar time, use their stated assets first, and name any skill or capital gap as a risk. When they are not given, state which resources your plan assumes instead of presuming a funded full-time team. Founder claims are context, never evidence

