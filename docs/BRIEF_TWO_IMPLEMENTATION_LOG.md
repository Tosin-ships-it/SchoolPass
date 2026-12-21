# SchoolPass Capstone (Brief Two) — Master Checklist & Implementation Log

- **Project:** SchoolPass (`C:\Users\gbola\Desktop\SchoolPass`)
- **Selected Brief:** Brief Two — Retrieval Quality Bench
- **Current Git Head at Stage 1 Setup:** `878dcb7` (`master`)
- **Documentation Started:** 2026-12-21

---

## 1. Master Capstone Checklist

### A. General Capstone Requirements
| # | Requirement | Status | Evidence / Notes |
|---|---|---|---|
| G1 | Select one of four project briefs | `[x]` Done | Brief Two: Retrieval Quality Bench |
| G2 | PostgreSQL with `pgvector` | `[x]` Done | `prisma/schema.prisma`, `20261117_add_pgvector_approved_school_info` |
| G3 | Required DB structures (`users`, `sessions`, `money`, `money-attempts`, `cards`, `chunks`) | `[x]` Done | `Parent`/`StaffUser`, `Session`, `FeeEntry`, `Payment`, `ApprovedSchoolInfo`, `ApprovedSchoolInfoPassage` |
| G4 | Minimum 30 knowledge cards with 7 required fields | `[x]` Drafted | 32 single-topic Cedar Grove Academy cards (`data/card_01_*.md`–`card_32_*.md`, 49 passages, owner: Tosin Liasu). *(DB import pending)* |
| G5 | Real / coherent reference business-context data | `[x]` Done | Cedar Grove Academy (Abeokuta, Ogun State) reference school + sourced Nigerian statutory/state context |
| G6 | Avoid paid services | `[ ]` Verify | Stack uses free-tier services; confirm external plan tiers before final submission |
| G7 | Working deployed application | `[ ]` Verify | Verify live Vercel URL & `/eval` report page after implementation |
| G8 | Production hardening and security | `[x]` Verified in repo | Argon2id, httpOnly sessions, server-side RBAC, Zod, rate limiting, `isPrivateRecordInquiry` |
| G9 | `>= 20` meaningful commits across `>= 8` days | `[ ]` In progress | Currently 18 commits across 13 distinct days (`>= 2` more commits needed) |
| G10 | `>= 1` merged branch | `[x]` Done *(note)* | 3 fast-forward merges (`feat/student-number-linking`, `feat/soft-gating`, `gemini-chat`); recommend `--no-ff` merge commit for capstone branch |
| G11 | No secrets in Git history | `[x]` Verified | Full `git log --all -p` regex scan: 0 real secrets |
| G12 | Submission deliverables (deployed app, GitHub, public article, LinkedIn post, demo video) | `[ ]` Pending | Article, LinkedIn post, and demo video pending after implementation |

### B. Brief Two-Specific Requirements (Retrieval Quality Bench)
| # | Requirement | Status | Evidence / Notes |
|---|---|---|---|
| B1 | Golden evaluation dataset `>= 50` questions | `[x]` Done | **54** cases in `tests/eval/golden_dataset.jsonl` & `.csv` |
| B2 | Manually identified expected answers & relevant chunks | `[x]` Done | 54/54 owner-signed-off in `tests/eval/GOLDEN_ANSWER_REVIEW.md`; mapped to 49 unique passage hashes |
| B3 | `>= 8` questions exposing existing retrieval failures | `[x]` Done | **10** `retrieval_failure_probe` cases (`GOLDEN-001`–`010`); baseline exposed `5` R@1 misses, `2` R@3 misses, and `4` judge failures |
| B4 | `>= 5` genuine no-answer cases (excluding privacy refusals) | `[x]` Done | **6** `no_answer` cases (`GOLDEN-011`–`016`, 0 privacy refusals) |
| B5 | `>= 15` minimal lexical-overlap questions | `[x]` Done | **15** `minimal_lexical_overlap` cases (`0.00`–`0.20` overlap) |
| B6 | Recorded baseline before retrieval tuning | `[x]` Done | `tests/eval/results/baseline.json` (`2026-12-21T13:24:03.183Z`) |
| B7 | Recall@1, Recall@3, and Recall@5 measurements | `[x]` Done | R@1 `0.5833`, R@3 `0.9583`, R@5 `1.0000` |
| B8 | Retrieval distance distributions | `[x]` Done | Recorded in `baseline.json` & `BRIEF_TWO_EVALUATION_REPORT.md` |
| B9 | Generation evaluation using an evaluation judge | `[x]` Done | `gemini-3.5-flash-lite` judge (`34/54` passed, `0.6296`) |
| B10 | Four documented retrieval experiments | `[x]` Done | `exp1.json`–`exp4.json` & `BRIEF_TWO_EVALUATION_REPORT.md` Section 3 |
| B11 | `>= 1` deliberately introduced regression | `[x]` Done | `EXCLUDE_SAMPLE_QUESTIONS = false` in `src/lib/ai/gemini.ts` -> `tests/eval/results/regression.json` |
| B12 | Evidence that the evaluation system detects the regression | `[x]` Done | `R@1` dropped `0.9167 -> 0.5833`, `R@3` dropped `1.0000 -> 0.9583` |
| B13 | Automated regression gate | `[x]` Done | `tests/eval/gate.ts` (`regression_exit=1`, `tuned_exit=0`, `exp1_exit=0` in `gate-check.log`) |
| B14 | Evaluation report page displaying results, comparisons & performance | `[x]` Done | Public read-only `/eval` (`src/app/eval/page.tsx`, `src/app/eval/loadEvalData.ts`) |

---

## 2. Chronological Implementation Log

### Pre-Baseline Preparation (2026-12-21, base commit `878dcb7`)
- **Knowledge Base Expansion:** Drafted 32 single-topic knowledge cards in `data/card_01_school_profile.md` through `data/card_32_data_privacy_and_ask_school_boundary.md` (owner: Tosin Liasu; 257 sample parent questions; **49** deterministic chunks with unique 12-char `contentHash` prefixes via `chunkApprovedInfo` + `computePassageHash`).
- **Golden Dataset Creation & Refinement:** Created `tests/eval/golden_dataset.jsonl` and `tests/eval/golden_dataset.csv` with **54** cases (**48** answerable + **6** `no_answer`; `retrieval_failure_probe: 10`, `no_answer: 6`, `minimal_lexical_overlap: 15`, `standard_retrieval: 23`).
- **Owner Review & Sign-Off:** Created `tests/eval/GOLDEN_ANSWER_REVIEW.md` and completed **54/54** owner sign-offs (`0` unchecked).
- **Dataset Integrity Validation:** Confirmed 54 unique IDs, 54/54 JSONL/CSV parity, and 49/49 unique valid passage hashes.

### Stage 1 — Documentation Setup (2026-12-21, commit `878dcb7` working tree)
- **Objective:** Establish organised, reproducible Brief Two documentation and raw-artifact storage before building the evaluation runner.
- **Files Created:**
  - `docs/BRIEF_TWO_IMPLEMENTATION_LOG.md`
  - `docs/BRIEF_TWO_EVALUATION_REPORT.md`
  - `tests/eval/results/.gitkeep`

### Stage 2A — Development Knowledge Base Synchronisation (2026-12-21, `development` Neon)
- **Objective:** Safely deactivate the 14 legacy sample cards and import/embed the 32 approved Cedar Grove Academy cards (49 passages) into `development` Neon without modifying tester records or `production` Neon.
- **Actions & Safeguards:**
  - Verified target host: `ep-morning-sea-b463ljf1-pooler.c-6.us-east-2.aws.neon.tech` (`development` Neon).
  - Saved recoverable backup of the 14 legacy `ApprovedSchoolInfo` cards and 17 `ApprovedSchoolInfoPassage` rows to `tests/eval/results/legacy_kb_backup.json`.
  - Set `isActive = false` on all 14 legacy `ApprovedSchoolInfo` rows (preserved, not deleted).
  - Imported and embedded all 32 `data/card_*.md` cards and 49 passages (`gemini-embedding-001`, 768 dimensions).
- **Verification Results:**
  - Active `ApprovedSchoolInfo` count: `32` | Inactive legacy count: `14`.
  - Active embedded `ApprovedSchoolInfoPassage` count: `49`.
  - Tester table counts verified identical before and after: `Parent: 278`, `StaffUser: 95`, `Student: 4`, `ParentStudent: 3`, `FeeEntry: 4`, `Payment: 3`, `AttendanceRecord: 2`, `ArrivalConfirmation: 1`, `SchoolSetting: 4`.
  - Representative pgvector probes confirmed updated cards (`Daily School Hours and Dismissal Times` / `dc23751ffee3`, `Daily School Uniform and Grooming` / `05e4966bf4fd`, `Open Day and Class Teacher Meetings` / `ddda12b776d8`) are retrieved and legacy policies are excluded.
- **Rollback Procedure:** Set `isActive = false` (or delete) the 32 newly created `ApprovedSchoolInfo` IDs and set `isActive = true` on the 14 legacy IDs listed in `tests/eval/results/legacy_kb_backup.json`.

### Stage 2B — Evaluation Runner Implementation (2026-12-21)
- **Objective:** Implement `tests/eval/run-bench.ts` using existing dependencies (`@prisma/client`, `@google/genai`, `src/lib/ai/gemini.ts`, `src/lib/errors/strings.ts`).
- **Capabilities:** Computes Recall@1, Recall@3, Recall@5 (48 answerable cases), `no_answer` abstention accuracy (6 cases), raw cosine-distance distributions (`min`, `p25`, `median`, `p75`, `p95`, `max`, `mean`), and Gemini-as-judge generation scoring, outputting reproducible JSON to `tests/eval/results/`.

### Stage 3 — Pre-Tuning Baseline Benchmark (2026-12-21, commit `878dcb7`)
- **Objective:** Measure pre-tuning retrieval and generation performance against the 32-card / 49-passage `development` Neon corpus and 54-case golden dataset.
- **Command:** `node --env-file=.env --import ./src/lib/auth/test-loader.mjs --conditions=react-server tests/eval/run-bench.ts --label baseline --out tests/eval/results/baseline.json`
- **Raw Artifact:** `tests/eval/results/baseline.json` (`timestamp: 2026-12-21T13:24:03.183Z`, `threshold: 0.6`, `useDiversity: true`, `judgeModel: gemini-3.5-flash-lite`)
- **Key Baseline Metrics:**
  - **Recall@1:** `0.5833` (`28/48`) | **Recall@3:** `0.9583` (`46/48`) | **Recall@5:** `1.0000` (`48/48`)
  - **`no_answer` Abstention:** `5/6` passed (`0` genuine failures, `1` incomplete judge timeout on `GOLDEN-012`)
  - **Gemini-as-Judge:** `34` passed, `11` genuine answer-quality failures, `9` incomplete due to transient API timeouts (`7` judge, `2` generation); `34/45` (`0.7556`) pass rate among completed evaluations (`34/54` = `0.6296` overall).
- **Master Checklist Update:** Marked `B6`, `B7`, `B8`, `B9`, and baseline measurement in `B3` complete.
- **Outstanding Next Stage:** Stage 4 — Four documented retrieval experiments targeting the discovered root causes (`#p1` Sample Parent Questions chunks outranking `#p0` policy chunks + `0.60` threshold edge misses).

### Stage 4 — Four Controlled Retrieval Experiments (2026-12-21, commit `878dcb7`)
- **Objective:** Measure four single-variable retrieval changes independently against the Stage 3 baseline (`baseline.json`), without modifying `production` Neon or combining changes prematurely.
- **Runner Enhancement:** Added `--exclude-sample-questions` and `--lexical-boost` flags to `tests/eval/run-bench.ts` (`npm run typecheck` passed).
- **Experiments Executed:**
  1. **Exp 1 (`exp1.json`, `--exclude-sample-questions true`):** `R@1 = 0.9167` (44/48, +0.3334), `R@3 = 1.0000` (48/48), `R@5 = 1.0000`; `45/50` completed judge pass (`0.9000`, `4` API timeouts).
  2. **Exp 2 (`exp2.json`, `--diversity false`):** `R@1 = 0.5833`, `R@3 = 0.9583`, `R@5 = 1.0000`; `33/39` completed judge pass (`0.8462`, `15` API timeouts/429s).
  3. **Exp 3 (`exp3.json`, `--threshold 0.55`):** `R@1 = 0.5833`, `R@3 = 0.9583`, `R@5 = 1.0000`; `31/39` completed judge pass (`0.7949`, `15` API timeouts/429s); recovered `GOLDEN-018` & `GOLDEN-022` while keeping `6/6` `no_answer` judge passes.
  4. **Exp 4 (`exp4.json`, `--lexical-boost 0.15`):** `R@1 = 0.7083` (34/48, +0.1250), `R@3 = 1.0000` (48/48), `R@5 = 1.0000`; `54/54` generation/judge incomplete due to Gemini Free Tier `429 RESOURCE_EXHAUSTED` quota exhaustion (retrieval metrics 100% complete).
- **Master Checklist Update:** Marked `B10` complete.
- **Outstanding Next Stage:** User review of Stage 4 findings before applying final retrieval tuning, Stage 5 (deliberate regression), Stage 6 (automated regression gate), and evaluation report page verification.

### Stage 5 — Deliberate Regression & Automated Regression Gate (2026-12-21, commit `878dcb7`)
- **Objective:** Apply the Experiment 1 retrieval configuration (`EXCLUDE_SAMPLE_QUESTIONS = true`) to `src/lib/ai/gemini.ts` and `src/lib/ai/api/chat.ts`, demonstrate detection of a deliberate retrieval regression, restore the fix, and verify an automated regression gate.
- **Changes Applied:**
  - `src/lib/ai/gemini.ts`: Added `AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS: true`.
  - `src/lib/ai/api/chat.ts`: Filtered `approved_school_info_passages` with `AND (NOT ${AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS} OR COALESCE(p.heading, '') <> 'Sample Parent Questions')`.
  - `tests/eval/run-bench.ts`: Defaulted `--exclude-sample-questions` to `String(AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS)`.
  - `tests/eval/gate.ts`: Created automated regression gate checking `Recall@1 >= 0.85`, `Recall@3 >= 0.98`, `Recall@5 >= 1.00`, `standard_retrieval R@1 >= 0.90`, `retrieval_failure_probe R@3 >= 0.95`, and (when judge runs) `abstention >= 0.60` & `completedJudgePassRate >= 0.80`.
- **Deliberate Regression & Gate Verification:**
  - Flipped `EXCLUDE_SAMPLE_QUESTIONS` to `false` -> ran `--label regression --skip-judge` (`tests/eval/results/regression.json`): `R@1 = 0.5833`, `R@3 = 0.9583`. `gate.ts` exited `1` (`[GATE FAIL] 4 threshold(s) violated`).
  - Restored `EXCLUDE_SAMPLE_QUESTIONS = true` -> ran `--label tuned --skip-judge` (`tests/eval/results/tuned.json`): `R@1 = 0.9167`, `R@3 = 1.0000`, `R@5 = 1.0000`. `gate.ts` exited `0` (`[GATE PASS]`) on both `tuned.json` and `exp1.json` (logged in `tests/eval/results/gate-check.log`).
- **Master Checklist Update:** Marked `B11`, `B12`, and `B13` complete.
- **Outstanding Next Stage:** Stage 6 — Evaluation Report page (`/eval`) after user review.

### Post-Stage 5 Verification (2026-12-21, commit `878dcb7`)
- **Chunker Test (`tests/ai/chunker.test.mjs`):** Updated the legacy 14-file assertion to preserve the 14 legacy `01_`–`14_` cards (`17` passages) while validating all `32` approved `data/card_*.md` cards (`49` passages, sequential `orderIndex`, non-empty content, unique 64-char SHA-256 hashes).
- **Login Test (`src/lib/auth/unified-login.test.mjs`):** Confirmed the earlier sandbox failure was solely due to sandbox network isolation (`ENOTFOUND` on `ep-morning-sea-b463ljf1-pooler.c-6.us-east-2.aws.neon.tech:5432`). When executed unsandboxed against `development` Neon, all **`35/35`** tests (`10` suites) passed.
- **Deployment Status:** Current branch is `master` at `878dcb7`; Stage 5 retrieval changes (`src/lib/ai/gemini.ts`, `src/lib/ai/api/chat.ts`, `tests/eval/*`, `data/card_*.md`, `docs/*`) are local uncommitted working-tree changes and have not been committed or pushed. Vercel deployment status, deployed commit SHA, and live Vercel DB target cannot be verified from this workspace (`.vercel/project.json` absent, `vercel` CLI not installed).
- **Verification Suite:** `npm run typecheck` (`0` errors), `npm run lint` (`0` errors, pre-existing warnings only), and `tests/ai/*.test.mjs` (**`28/28`** passed) all succeeded.

### Stage 6 — Public Read-Only `/eval` Evaluation Report Page (2026-12-21, branch `feat/brief-two-retrieval-benchmark`)
- **Objective:** Build a public, read-only `/eval` route presenting all Brief Two Retrieval Quality Bench results directly from saved evaluation artifacts without exposing private records, credentials, or mutation controls.
- **Files Created / Updated:**
  - `src/app/eval/loadEvalData.ts`: Server-side loader parsing `baseline.json`, `exp1.json`–`exp4.json`, `regression.json`, `tuned.json`, and `gate-check.log` into strictly aggregate metrics.
  - `src/app/eval/page.tsx`: Statically pre-rendered (`force-static`), accessible, responsive public report page using `PublicHeader`, `PublicFooter`, `PublicSiteStyles`, and `tokens.css` variables.
  - `.agent/rules/FolderMap.md`: Registered `src/app/eval/`.
- **Verification:** Verified via `npm run typecheck`, `npm run lint`, `npm run build` (static pre-rendering of `/eval`), and `tests/ai/*.test.mjs`.
