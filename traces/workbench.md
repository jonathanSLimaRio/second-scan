# Cross-chat evidence · 27 December 2026

Three synthetic support cases were tried in the free Meko WorkbenchLM interface in a project-specific datapack. The search panel identified one loaded file, casebook.md, with seven indexed chunks. Results below are a sanitized, abbreviated lab log. They exclude account, service and conversation identifiers.

| Ticket | Fresh context provided | Output observed | Workbench trace |
| --- | --- | --- | ---: |
| BR-101 | Portuguese driver report. A scanner retried after reconnecting. Both event IDs matched. | Found SS-01 and advised checking the display against the event log. No additional truck. | 8.62 s · 41 spans |
| BR-102 | New chat in English. Retry confirmed. Both events were E-9042. | Recalled BR-101, revision 1, from shared memory. Retained both entries and recommended reconciliation. | 9.97 s · 38 spans |
| BR-103 | Another new chat. The English question was identical to BR-102. Only the second ID changed, to E-9067. | Cited BR-101, revision 1. Flagged the different IDs, preserved both events and requested a manifest check. | 8.78 s · 46 spans |

## Reproduction protocol

Use only fictional cases in an isolated datapack. Index the supplied manual. Start a chat for a Portuguese-speaking support agent operating the first shift. Describe one pickup and two confirmations after an offline event. Give the same event ID twice. Ask for the rule and next action.

Next, act as a *simulated* dispatcher. Tell the first agent to record the resolution under BR-101, revision 1. Require equal, nonempty event IDs and a confirmed offline retry. Preserve both records and ask for a manifest check if IDs differ. The first chat reported a successful memory addition and the approved rule became visible in its memory panel. Approval was a separate training step.

Open a fresh chat without resuming the source conversation. Ask in English whether the same incident occurred twice. Give two identical new IDs and an offline retry. Ask for an approved source and its revision without mentioning BR-101. Open a second blank chat and repeat the question with a different second ID. Compare the original references and the next actions.

The two follow-up questions did not include the original case ID. Each run showed knowledge and memory search in the message trace. Workbench spans include database operations. A span is not equivalent to a user-visible help desk step. The hosted trace clock excludes the separate simulated dispatch approval. The repeated request took 1.35 seconds longer than the first in this small trial. More matched live pairs are needed before claiming faster hosted resolution. No individual hosted token savings are attributed to these three reports.

The offline fixture uses different fabricated event values so it can exercise the same rule independently. The script checks the replay and the local evidence gate. All decisions are advisory.

