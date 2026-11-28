---
name: project-health-review
description: Prepare a project health review from baseline and status-date data, earned value, risk ratings, and actions. Produce a cost and schedule report and a risk register for human review.
compatibility: PM Workbench 0.1.0 checkout, pinned Node and npm ci. Local shell execution.
metadata:
  version: "0.1.0"
  playbook: project-health-review
---

# Project health review

For a synthetic smoke test, run this command in the PM Workbench root:

```sh
npm run --silent pmw -- playbook project-health-review --example --json
```

For project work, inspect `npm run --silent pmw -- describe playbook:project-health-review --json`.
Gather PV, EV, AC, BAC and unit on the same approved scope, baseline and reporting date.
Gather the five-level risk scales, individual assessments, and proposed actions with owners.
Record sources and open assumptions. Run
`npm run --silent pmw -- playbook project-health-review --input <user-authorized-path> --json`.

Read stdout as JSON. Exit 0 returns an EVM report and risk register with `status: needs_review`.
Exit 2 identifies invalid input or failed checks. Report the failing fields and pause.
Preserve nulls and warnings. SV is expressed in value units. EAC assumes the current CPI persists.
Request human review of deviations, risks and actions. The user records approval in the local workspace.
