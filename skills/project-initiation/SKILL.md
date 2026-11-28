---
name: project-initiation
description: Prepare a project charter when a user needs to connect a business need, stakeholders, scope, and authorization assumptions. Produce a structured draft for the sponsor to review.
compatibility: PM Workbench 0.1.0 checkout, pinned Node and npm ci. Local shell execution.
metadata:
  version: "0.1.0"
  playbook: project-initiation
---

# Project initiation

For a synthetic smoke test, run this command in the PM Workbench root:

```sh
npm run --silent pmw -- playbook project-initiation --example --json
```

For project work, inspect `npm run --silent pmw -- describe playbook:project-initiation --json`.
Gather the business need and evidence, stakeholder ratings and rationale, scope boundaries,
constraints, sponsor, lead, and authorization assumptions. Record tailoring rationale.
Use the Playbook input Schema to prepare JSON. Ask for any missing decisions.
Run `npm run --silent pmw -- playbook project-initiation --input <user-authorized-path> --json`.

Read stdout as JSON. Exit 0 returns a charter with `status: needs_review`.
Exit 2 identifies invalid input or failed checks. Report the failing fields and pause.
Keep the command, version, checks and output as evidence. Ask the sponsor to review
the objective and authorization assumptions. The user records approval in the local workspace.
