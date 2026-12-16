---
inclusion: always
---

# Read the readiness review first

Before you plan or write code in this repository, read `docs/wa-review.md` and `AGENTS.md`.
`docs/wa-review.md` is the team's Well-Architected review (checklist IDs S1-S7, T1-T4, C1-C5, O1-O3) with the items
still open and the top fixes. `AGENTS.md` lists the work already in progress and the team rules.

- If a change touches an open item, name its ID in the pull request.
- Do not undo anything the review marks Met (HTTPS, no secrets in Git, model time limits, API throttling, maxTokens on every model call).
- S2, S3, O1, T3, S5, S6 and C5 are already being fixed in PR #29 (branch `wip/wa-review-code-fixes`). Do not start a second fix for them;
  build on that branch if you must change the same files before it is merged.
- Do not deploy, do not run AWS commands, and do not spend the live AI budget in loops: only the team lead deploys.
