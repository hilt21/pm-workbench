---
name: requirements-and-acceptance
description: Prepare a requirements specification and traceability matrix from elicitation evidence, MoSCoW decisions, acceptance criteria, and links to deliverables and tests.
compatibility: PM Workbench 0.1.0 checkout, pinned Node and npm ci. Local shell execution.
metadata:
  version: "0.1.0"
  playbook: requirements-and-acceptance
---

# Requirements and acceptance

For a synthetic smoke test, run this command in the PM Workbench root:

```sh
npm run --silent pmw -- playbook requirements-and-acceptance --example --json
```

For project work, inspect `npm run --silent pmw -- describe playbook:requirements-and-acceptance --json`.
Gather context and evidence. Ask the decision owner to confirm each demand's priority and rationale.
For each in-scope ID, record observable acceptance criteria and link the delivery and planned test.
Use the Playbook input Schema to prepare JSON. Run
`npm run --silent pmw -- playbook requirements-and-acceptance --input <user-authorized-path> --json`.

Read stdout as JSON. Exit 0 returns a specification and RTM with `status: needs_review`.
Exit 2 identifies invalid input or failed checks. Report the missing links or conditions.
Keep link coverage and actual test outcomes separate. Preserve CLI evidence and request
review of priorities and acceptance conditions. The user records approval in the local workspace.
