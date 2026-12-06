# ನಾಡಕಾರ್ಯ · Nada Karya

A Kannada-first workbench with a full English interface for Tumakuru revenue officers processing **income certificate** applications. The public demonstration uses ten fictional cases.

**Live demo** [Open Nada Karya](https://uday1772002.github.io/nada-karya/)  
**Demo login** `officer` / `Demo@2026`

Use the language selector at the top to switch between **ಕನ್ನಡ** and **English**. It remembers your choice in that browser. Officer notes and evidence excerpts retain the original wording.

## Problem

A Nadakacheri operator, a field officer, a caseworker and a signing officer may all touch one application. Tumakuru district's published procedure describes an offline handoff even after electronic intake. The operator prints the uploaded evidence, field staff verify the application and return a report, and the caseworker updates the file for the signing authority. A worker needs to see which file is late, what evidence was checked and what the previous officer found, especially when working from a phone. Residents bear the cost of a missed handoff through delays and repeat visits. [Tumakuru district procedure](https://tumkur.nic.in/en/service/apply-for-income-certificate/) · [Nadakacheri workflow research, LBSNAA](https://www.lbsnaa.gov.in/storage/uploads/pdf_data/1740657258_CSC_report_final.pdf#page=27)

## Workflow

| Step | Officer and action | Assistance |
| --- | --- | --- |
| **1. ದಾಖಲೆ ಪರಿಶೀಲನೆ** · Document check | The Nadakacheri operator checks the evidence list and forwards a complete file to field staff. | Shows unchecked items and drafts a request for missing evidence. |
| **2. ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ** · Field verification | The village administrative officer or revenue inspector records the visit, evidence and findings, then submits a report. | Labels clauses about the visit, address and income. Compares explicit ₹ amounts in the note with the annual amount on the application. |
| **3. ಪ್ರಕರಣ ಪರಿಶೀಲನೆ** · Case review | The caseworker reconciles the report and evidence, then forwards a note for decision. | Extracts source lines from the current report, flags amount discrepancies and offers a draft comparison note when needed. |
| **4. ಅಂತಿಮ ನಿರ್ಧಾರ** · Final decision | The deputy tahsildar records a reason and confirms approval or rejection. | Shows the field evidence, number discrepancies and caseworker note in one place. The assistant produces no eligibility score or recommendation. |

Any active step can return a case for correction with a recorded reason. Staff can register a corrected submission from **ಇತಿಹಾಸ** (History), which starts another pass at document check and preserves earlier events. Every recorded action shows its time, stage, acting role and reason. The dashboard sorts pending cases by due date in India time and separates overdue cases from those due in the next two days, including today.

The district describes digital signing and subsequent certificate or endorsement delivery. This prototype ends at recording the decision. Evidence is represented by a checklist and staff notes. The checklist, seeded dates and return loop are demo design choices. Confirm specific evidence requirements and the applicable Sakala clock with the office before piloting.

### Try a complete case

1. Sign in and search for `INC-0503` in **ಅರ್ಜಿಗಳ ಪಟ್ಟಿ**. Use the assistant, enter an intake note and send it to field verification.
2. In **ಕ್ಷೇತ್ರ ವರದಿ**, try `ಮನೆಗೆ ಭೇಟಿ ನೀಡಿದೆ. ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ₹72,000 ಎಂದು ವೇತನ ಪತ್ರದಲ್ಲಿ ದಾಖಲಾಗಿದೆ.` Run the assistant. It should surface the difference against the declared ₹66,000. File the field report.
3. Review the evidence summary, enter a caseworker note and forward it for decision. Enter a reason, choose approve or reject and confirm. Inspect the timeline.
4. For the correction loop, open `INC-0491`, get the missing-document draft, state the reason and return the application. Open it from History to register a corrected submission.

## Technical decisions

- **Small deployment surface.** The React interface uses Vite and self-hosted Noto Sans Kannada. GitHub Pages serves the static production build. The demo needs no backend or API key. The queue, current case and drafted note can be used from an already loaded page over an interrupted connection.
- **Explicit state transitions.** A pure workflow function checks the active stage, notes and intake requirements before adding an event. The UI rechecks the stored version before saving and uses Web Locks where available to serialize writes across tabs. Tests exercise the state machine and assistant.
- **Interpretable AI.** The browser trains a character-trigram multinomial Naive Bayes classifier from 18 short synthetic examples for each supported language. It can abstain on sparse or ambiguous input and shows the officer the source clause. Exact checklist checks, ₹ extraction and editable drafts use deterministic code. The model uses no network or API key. Untested wording, similar concepts, Kannada dialects and unmarked or differently formatted amounts can reduce coverage. An amount difference is a prompt to check what each figure represents.
- **Demo identity and storage.** The login is a public browser-side gate. One account simulates all four desks. Records and notes persist in browser storage and each browser profile has its own copy. The timeline is a demo activity log. A multi-user pilot would need identity tied to officer roles, a server-owned database and immutable audit events, evidence access controls, retention rules and district approval. The public version is for synthetic data.

## Measuring impact

Run a timed, counterbalanced usability test with operators, field staff and caseworkers using parallel sets of fictional cases, then compare with a baseline from one office before a controlled pilot. Include low-connectivity conditions and a Kannada-speaking reviewer.

| Measure | How to collect it |
| --- | --- |
| **Handoff delay** | Median and 90th percentile hours from one stage to the next. Track waiting time separately from active staff handling time. |
| **On-time decisions** | Share of decided cases within the verified service deadline. Segment by initial completeness, workload and whether a case was returned. |
| **Repeat work** | Correction loops per case, unclear return reasons and repeat citizen visits, sampled from office records and case review. |
| **Assistant quality** | Compare clause labels, abstentions, missed flags and false flags with an independent officer review. Measure how much officers edit drafts. |
| **Decision quality** | Have a second officer review a sample for unsupported decisions or missed evidence. Track adverse errors as a guardrail alongside speed. |

A deadline-ordered queue should reduce time spent finding the next file. Recorded handoffs should make the longest stalls measurable. Showing original note clauses should reduce rereading while preserving the link to evidence. These are hypotheses to test with staff.

## Run locally

Requires **Node.js 22.12 or newer**. Install the pinned React and Vite dependencies with npm.

```sh
git clone https://github.com/Uday1772002/nada-karya.git
cd nada-karya
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and use the demo credentials above. Run `npm test` for the workflow and assistant checks. Use a fresh browser profile or clear local site data to restore the sample cases.

## Code and deployment

- `src/main.jsx` mounts React and holds navigation, session, records and language state.
- `src/components/` contains the sign-in, workspace, dashboard, case detail and timeline. React keeps drafts and checklist choices in place when the language changes.
- `src/storage.mjs` reads and writes the existing browser storage keys. `src/workflow.mjs` validates state transitions, and `src/assistant.mjs` contains the bilingual classifier and assistance rules.
- `npm run build` builds `dist/`. Run `npm run preview` to check the production bundle locally. The root of the `gh-pages` branch serves the contents of `dist/` at the live URL. Relative asset paths support the GitHub Pages repository subpath.
