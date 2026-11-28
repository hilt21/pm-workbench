---
name: earned-value-analysis
description: Calculate and interpret EVM metrics from explicitly supplied project values; use when asked to review cost or schedule performance.
---
# Earned value analysis (review preview)
1. Confirm PV, EV, AC, BAC, unit, same approved baseline and reporting date. Ask for missing inputs; do not invent values.
2. From the repository root with Node 22.16+ and installed dependencies (`npm ci` after a lockfile exists), execute `npm run --silent pmw -- run evm-calculator --input fixtures/evm-01.json --json` for the synthetic example. For real data use a user-authorized local JSON file or stdin (`--input -`). Do not upload data.
3. Check exit code and validation.code. Report errors and warnings, not invented numbers.
4. Explain CPI and SPI, distinguish value variance from calendar delay, and label EAC as a conditional estimate or completion actual cost. Do not claim project approval or verified baseline.
5. Return the structured result and a concise interpretation. Source: `knowledge/earned-value-management.md`. This skill is under review; no official PMI endorsement.
