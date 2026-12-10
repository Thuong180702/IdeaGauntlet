> **How this was generated:** A realistic IdeaGauntlet **Assumption Ledger** report for
> [`examples/IDEA.md`](IDEA.md) (after applying the Steelman constraints: Open Dental–only,
> flat SaaS pricing, $8,000 founder budget, 15h/week nights & weekends).
> Test order is computed deterministically in code (`criticality × uncertainty × cheapness`),
> putting the cheapest idea-killing test first.
>
> Reproduce with your own provider:
> ```bash
> idea-gauntlet assumptions examples/IDEA.md \
>   --budget "$8000" --time "15h/week nights & weekends" \
>   --assets "Brother-in-law owns a 3-chair dental clinic in NY willing to pilot"
> ```

---

# 🎯 Assumption Ledger

**This idea is betting on:** At least 35% of denied dental insurance claims at independent clinics are caused by appealable narrative/coding disputes (not missing clinical evidence or non-covered benefits) and can be overturned with a better-written appeal packet.

ClaimShield's core bet is not whether LLMs can write persuasive appeal letters — they can. The real bet is whether independent dental practices and billing agencies actually have enough *appealable* denials (vs. missing pre-submission X-rays/notes), will hand sensitive billing work to a 2-person nights-and-weekends team, and will pay a legal flat monthly fee instead of an illegal percentage cut. Every test below is designed to run with **zero code and zero live PHI** before you spend your $8,000 savings.

## Test order — cheapest idea-killing test first

### 1. 🔴 At least 35% of denied dental claims are overturnable by better appeal drafting (rather than missing pre-submission chart notes/X-rays or non-covered benefits)

- **If false:** FATAL — If denials fail because the dentist omitted clinical measurements or legible X-rays before submission, a post-denial appeal writer polishes unwinnable claims; you must pivot to pre-submission scrubbing or walk away.
- **Confidence today:** low
- **Test:** Pull 40 recent redacted EOB denials + redacted chart notes (20 from your brother-in-law's clinic, 20 from 1–2 unrelated clinics) and classify every denial by root cause with a freelance dental biller ($120 for a 2-hour audit on Upwork).
- **Cost to find out:** 4 days, $120 (40 real denied claims across 2–3 clinics)
- **☠️ Kill threshold:** Fewer than 12 of 40 denials (30%) are genuinely appealable without new clinical documentation from the dentist.
- **✅ Survives if:** At least 16 of 40 denials (40%+) are appealable narrative/coding disputes — OR ≥50% are missing pre-submission items, giving you a clear data-backed pivot to pre-submission scrubbing.

### 2. 🔴 Non-family Open Dental practices or dental billing agencies will send redacted denials to an unknown 2-person team for a 48-hour manual appeal turnaround

- **If false:** FATAL — Your brother-in-law's clinic bypasses the trust barrier. If strangers won't even send *redacted* denials for free, they will never grant live PMS + HIPAA access for $299/mo.
- **Confidence today:** low
- **Test:** Cold-outreach 20 Open Dental practices and 15 independent dental billing agencies using a 90-second Loom teardown of a sample crown denial, offering 5 free manual appeal packets within 48 hours (strictly redacted PDFs, zero PHI).
- **Cost to find out:** 7 days, $0 (35 cold prospects: 20 clinics + 15 billing agencies)
- **☠️ Kill threshold:** Fewer than 3 of 35 non-family prospects reply and send at least 3 real redacted denials within 7 days.
- **✅ Survives if:** At least 4 non-family orgs send real denials (and track whether billing agencies convert at ≥2× solo clinics to settle your GTM channel).

### 3. 🔴 Clinics or billing agencies will pay a flat monthly fee ($299/mo clinic or $599/mo agency) instead of insisting on a percentage-of-recovery fee

- **If false:** FATAL — Percentage-of-collections billing triggers state fee-splitting bans (NY Education Law § 6509-a) and Medicare reassignment restrictions (42 CFR § 424.73). If buyers refuse flat SaaS pricing, the business is legally boxed in.
- **Confidence today:** low
- **Test:** After delivering 5 manual appeal drafts per pilot participant (no code built), send a simple Stripe payment link / pilot invoice for month 1 at $299/mo (clinic) or $599/mo (agency) with a 30-day cancel-anytime guarantee.
- **Cost to find out:** 3 days, $0 (3–5 pilot participants who received manual drafts)
- **☠️ Kill threshold:** 0 of 4 non-family pilot participants convert to paid flat-fee billing (or >75% demand pure contingency / % of recovered dollars).
- **✅ Survives if:** At least 2 non-family clinics or 1 billing agency pays the flat monthly invoice upfront.

### 4. 🟠 Source-cited AI appeal drafts actually achieve a payer overturn rate high enough to justify $299–$599/mo without hallucinating clinical facts

- **If false:** MAJOR — Even if buyers love the time savings in week 1, if overturned dollars don't clear 3× the subscription price (or a single hallucinated detail scares a dentist about False Claims Act audit risk), churn hits 100% by month 2.
- **Confidence today:** medium
- **Test:** Submit 15 concierge-drafted, biller-reviewed appeals across pilot clinics (tracking exact payer, CDT code, and every chart citation) and log payer determinations at day 30.
- **Cost to find out:** 30 days, $0 (15 submitted commercial dental appeals; passive wait time)
- **☠️ Kill threshold:** Fewer than 4 of 15 submitted appeals (<27%) overturn, OR any single draft contains an unsupported clinical claim caught by the biller.
- **✅ Survives if:** At least 6 of 15 appeals (≥40%) overturn with zero ungrounded clinical claims and <5 minutes of biller review time per packet.

### 5. 🟠 Two employed founders (15h/week nights & weekends) can deliver onboarding and support without losing buyers to 9am–4pm clinic hours

- **If false:** MAJOR — If clinic office managers churn whenever they can't get a Tuesday 11am phone call, the business cannot survive a 6-month nights-and-weekends runway before quitting day jobs.
- **Confidence today:** medium
- **Test:** During the 2-week concierge pilot, intentionally enforce async-only support (Slack/email + Loom responses within 12 hours, plus one 12–1pm lunch-hour call window) and log every escalation that demands live daytime intervention.
- **Cost to find out:** 14 days, $0 (3–5 active pilot clinics/agencies)
- **☠️ Kill threshold:** More than 50% of pilot users stall or abandon the workflow because live weekday phone support isn't available.
- **✅ Survives if:** ≥75% of pilot users complete submissions smoothly via async turnaround + lunch-hour check-ins (especially likely with billing agencies).

### 6. 🟡 HIPAA-compliant cloud LLM + cyber/E&O insurance + legal BAA templates fit within the remaining $8,000 founder budget

- **If false:** MINOR — Fixable by raising a pre-seed check or pre-selling annual agency contracts, but must be priced before quitting day jobs.
- **Confidence today:** medium
- **Test:** Get real written quotes this week for: (a) AWS Bedrock / Azure OpenAI BAA activation ($0 minimum vs. spend tiers), (b) startup cyber + E&O insurance quote (Vouch / Embroker), and (c) healthcare counsel flat-fee BAA template review.
- **Cost to find out:** 5 days, $0 (3 vendor/broker quotes)
- **☠️ Kill threshold:** Total Year-1 mandatory cash outlay exceeds $6,500 (leaving <$1,500 runway from $8,000 savings before any revenue).
- **✅ Survives if:** Verified Year-1 compliance + insurance stack comes in under $4,500 cash.

## Budget to de-risk

| | Days | Cost |
|---|---|---|
| Fatal assumptions only (3) | 14 | $120 |
| Full ledger (6) | 63 | $120 |

---

*Kill thresholds are set before running the test on purpose — deciding what counts as failure afterwards is how founders talk themselves past bad results.*
