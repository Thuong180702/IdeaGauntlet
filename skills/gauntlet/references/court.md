# `court`

A trial with fixed roles. Each role argues from the evidence gathered in step 2 and must cite it. If your tool supports subagents, run the opening statements in parallel and give each one the research file; otherwise write them one at a time, without softening one to agree with another.

## Phase 1: opening statements

One tight paragraph per role, plus the kill test that role would run.

| Role | Must answer |
|---|---|
| Market Skeptic | Who pays today, how much, and why now? |
| Distribution Skeptic | How does the first customer hear of this, and what does that cost? |
| Product Skeptic | Why would someone come back in week 3? What habit must change? |
| Technical Skeptic | Which dependency, cost per use, or failure breaks it at small scale? |
| Competitor Analyst | Who does this already, at what price, and what do their users complain about? |
| Business Defender | What is the strongest honest case: wedge, first segment, price, path? |
| User Advocate | What does the user do today, and why is that good enough? |

## Phase 2: cross-examination

The Defender answers the three strongest attacks and concedes the ones that are right. The User Advocate challenges both sides. Record where roles still disagree, and any claim several roles treated as fact without a source.

## Phase 3: evidence audit

A table of every claim the verdict depends on: claim, status, source. Status is one of: supported (link), reasonable but untested, contradicted (link), unknown.

## Phase 4: judgment

- **Verdict**, confidence, and the single most important reason. An unsupported claim cannot decide it.
- **Scores** 0 to 10 with a reason: clarity, pain, urgency, differentiation, distribution, monetization, buildability, retention, evidence.
- **Kill tests**: 3 to 5, cheapest first. Method, sample size, days, cost, go number, stop number.
- **Next actions**: up to 5, each doable within the person's stated budget and hours.
- **Dissent**: the best argument against this verdict.
