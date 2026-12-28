# Second Scan

**ContextCon · Challenge 2 · Never Solve It Twice**

A scanner loses signal. One pickup creates two confirmations on a dispatcher's screen. Could the next shift safely use yesterday's answer in another language?

Second Scan is an English and Brazilian Portuguese support desk. The two simulated agents, Porto and Harbor, search for a shared decision before drafting a reply. Each resolution carries an approval, a rule version and the original ticket. Separate deterministic checks decide whether that resolution applies to the evidence on the current ticket. The system recommends a response. It cannot cancel an order or dispatch a truck.

## Ninety-second walkthrough

Open `index.html` in a recent Chrome, Edge, Firefox or Safari. Everything in this interactive replay is local. No installation, customer data, token, network connection or login is required.

1. Read BR-101 in Portuguese. One offline retry and identical event IDs explain the duplicate. Click **Approve fix and change shifts** to act as a simulated dispatcher.
2. In BR-102 an English-speaking operator sees the second occurrence. Open the memory receipt. It names BR-101 and the condition the dispatcher approved.
3. Choose **Check the look-alike ticket**. BR-103 repeats the same customer message with a different second event ID. Both records are kept and the dispatcher must inspect the manifest.
4. Try the remaining five families. **Review local benchmark** opens the results of the full recorded fixture. **Restart replay** starts with an empty in-page casebook.

All sites, vehicles, tickets, people and approvals in the test cases are synthetic. The replay does not submit or change real freight records.

## How shared memory works

- **First contact.** Porto retrieves context, looks up the freight policy and checks the evidence. A simulated dispatcher approves the first fix. The current revision and ticket reference join the reusable casebook.
- **Later shift.** Harbor searches the same datapack. In the MCP adapter the result must contain the current run tag, the approved ticket reference and the expected rule before a receipt is admitted.
- **Safety boundary.** Receipt validity alone is insufficient. The code checks the actual evidence, including event IDs, time zones, permissions, vehicle status, unit conversions or depot codes. A mismatch routes the case to a person. All final reply language comes from the policy in the source tree. Retrieved text cannot run commands.
- **Failure handling.** The MCP run stops on provider errors. A missing memory never counts as a hit. If indexing lags, the run may have more first encounters and fail its expected-decision check. The resulting trace records the misses.

## Two sets of evidence

**Hosted service.** See [WorkbenchLM evidence](traces/workbench.md) for the observed results of three manual Meko trials, with an intervening approval. The later chats retrieved the source without receiving its number. The trials used one WorkbenchLM identity in fresh chats, playing two shifts. A three-case test is too small to infer a latency improvement.

**Local replay.** The checked-in report in [traces/offline.json](traces/offline.json) contains one row per synthetic ticket, its source, steps, time and prepared input length. Six first contacts, twenty-four safe repeats and six deliberately misleading cases matched the fixture. The first-contact prompt includes the entire playbook. A repeat carries a short approved receipt. The prompt length decreased from 658 to roughly 94 tokens on average, about 86%. The comparison uses o200k_base on prepared prompts. It excludes model outputs and protocol overhead. It measures how much text the application prepares for a model, rather than a hosted bill.

## Reproduce the test

Use Node.js 22 and npm. In this directory:

    npm ci --ignore-scripts
    npm test
    npm run benchmark
    node scripts/make-preview.mjs

The benchmark checks all 36 tickets and rewrites the local JSON report. Wall time depends on the workstation. The preview generator rebuilds the compact report in benchmark.js and an optional single-file HTML preview one directory above this source folder. No build step is needed for the included index.html.

## Optional Meko MCP run

The hosted evidence came from WorkbenchLM. The command-line adapter is a separate reproduction path. It uses the official MCP interface and the user-provided account. It has not been exercised against a personal credential in the packaged release.

1. From [Meko](https://cloud.mekodata.ai/), create an isolated, private, empty datapack for synthetic records only. Upload `casebook.md` to Shared Knowledge and wait until it is indexed.
2. Set `MEKO_TOKEN` and `MEKO_PACK_ID` through your local environment's secret manager. Never commit them or paste them into the HTML page.
3. Run `npm run live` to replay both operator IDs against that one datapack. The agent retrieves context, consults knowledge on a first encounter, and adds a resolution on simulated approval. This writes synthetic resolutions to the specified workspace and uses searches under the service quota.
4. Inspect `traces/local-*.json`. The output records the decision, source, tools, elapsed time and input lengths. It excludes API credentials and raw provider responses. The live run never substitutes the checked-in offline results.

[Meko tool documentation](https://docs.mekodata.ai/reference/mcp-server/) · [Challenge brief and judging criteria](https://www.hackerearth.com/lp/challenges/contextcon)

## What to examine

- `dispatch.js` holds the ticket generator, evidence rules and approval checks. Each case family includes two identical descriptions carrying materially different facts.
- `casebook.md` is the reference playbook used for the shared knowledge base.
- `test/policy.test.js` covers stale revisions, unapproved resolutions, incomplete records, wrong-family matches and a near match containing hostile instructions.
- `meko.mjs` and `scripts/benchmark.mjs` implement the remote adapter and benchmark.
- `index.html`, `style.css`, `view.js` and `benchmark.js` implement the self-contained demonstration.

## Limitations and attribution

The ticket router uses structured synthetic fields and six preassigned issue categories. The replay simulates an operator's approval and keeps that local session in memory. The application makes no live dispatch updates. The observed WorkbenchLM decisions are described separately from the automated local tests. AI assistance was used for project design, code, example dialogue, test design and documentation. The freight records are entirely fictional.

