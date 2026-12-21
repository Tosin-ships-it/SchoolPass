# SchoolPass Brief Two — Retrieval Quality Bench Evaluation Report

- **Project:** SchoolPass (`C:\Users\gbola\Desktop\SchoolPass`)
- **Knowledge Base:** 32 Cedar Grove Academy cards (`data/card_01_*.md`–`card_32_*.md`, 49 chunks)
- **Golden Dataset:** `tests/eval/golden_dataset.jsonl` (54 cases: 48 answerable, 6 `no_answer`; 54/54 owner-approved in `tests/eval/GOLDEN_ANSWER_REVIEW.md`)
- **Status:** Stage 1 documentation setup complete; benchmark execution pending.

---

## 1. Baseline (Pre-Tuning)
- **Status:** **Completed**
- **Git Commit:** `878dcb7`
- **Execution Timestamp:** `2026-12-21T13:24:03.183Z`
- **Command:** `node --env-file=.env --import ./src/lib/auth/test-loader.mjs --conditions=react-server tests/eval/run-bench.ts --label baseline --out tests/eval/results/baseline.json`
- **Configuration:** `threshold = 0.60`, `useDiversity = true`, `candidateLimit = 10`, `embeddingModel = gemini-embedding-001` (768 dims), `judgeModel = gemini-3.5-flash-lite`.
- **Raw Artifact:** `tests/eval/results/baseline.json`

### Retrieval Metrics (48 Answerable Cases)
| Scope | Total | Recall@1 | Recall@3 | Recall@5 |
|---|---:|---:|---:|---:|
| **Overall Answerable** | **48** | **0.5833** (`28/48`) | **0.9583** (`46/48`) | **1.0000** (`48/48`) |
| `retrieval_failure_probe` | 10 | 0.5000 (`5/10`) | 0.8000 (`8/10`) | 1.0000 (`10/10`) |
| `minimal_lexical_overlap` | 15 | 0.5333 (`8/15`) | 1.0000 (`15/15`) | 1.0000 (`15/15`) |
| `standard_retrieval` | 23 | 0.6522 (`15/23`) | 1.0000 (`23/23`) | 1.0000 (`23/23`) |

### Cosine-Distance Distribution (Top-1 Raw Hit)
| Subset | Count | Min | p25 | Median | p75 | p95 | Max | Mean |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **All Cases** | 54 | 0.1769 | 0.2717 | 0.2876 | 0.3373 | 0.4017 | 0.4456 | 0.3030 |
| **Answerable** | 48 | 0.1769 | 0.2683 | 0.2862 | 0.3336 | 0.3971 | 0.4109 | 0.2985 |
| **`no_answer`** | 6 | 0.2736 | 0.2896 | 0.3213 | 0.3738 | 0.4302 | 0.4456 | 0.3387 |

### Abstention & Generation Judge Results
- **`no_answer` Abstention (6 cases):** **5** passed (`GOLDEN-011`, `013`, `014`, `015`, `016`), **0** genuine failures, **1** incomplete due to 25s judge timeout (`GOLDEN-012`).
- **Gemini-as-Judge Breakdown (54 cases):**
  - **Passed (completed):** **34** (`0.6296` of all 54; **`0.7556` / `34/45`** of completed evaluations)
  - **Genuine answer-quality failures (completed):** **11** (`GOLDEN-006`, `008`, `010`, `018`, `020`, `022`, `028`, `031`, `034`, `043`, `045`)
  - **Incomplete — transient API errors / timeouts (9 total, not counted as incorrect):**
    - **7** judge `503`/25s timeouts: `GOLDEN-001`, `GOLDEN-002`, `GOLDEN-012`, `GOLDEN-025`, `GOLDEN-049`, `GOLDEN-050`, `GOLDEN-053`
    - **2** generation 25s timeouts: `GOLDEN-023`, `GOLDEN-027`

---

## 2. Failure Analysis (Baseline)
- **Status:** **Completed**

### Root Cause 1 — `Sample Parent Questions` (`#p1`) Outranking Policy Chunks (`#p0`) + Diversity Filtering Drop
- **Impact:** Accounted for **13 of 20** Recall@1 misses (`GOLDEN-006`, `008`, `010`, `018`, `019`, `020`, `023`, `027`, `028`, `033`, `034`, `043`, `045`, `053`) and **both** Recall@3 misses (`GOLDEN-008`, `GOLDEN-009`).
- **Mechanism:** Cards that split into `#p0` (actual policy) and `#p1` (`## Sample Parent Questions`) embed bare sample questions in `#p1`, which score higher cosine similarity to incoming parent queries than `#p0`. When `applyDiversitySelection` selects at most 1 chunk per `infoId`, `#p1` takes the card's sole slot and `#p0` is dropped—causing Gemini to see only questions without answers and return the *"couldn't find an approved answer"* fallback (`GOLDEN-006`, `008`, `010`, `020`, `028`, `034`, `043`, `045`).

### Root Cause 2 — Relevance Threshold (`0.60`) Filtering Out Valid Minimal-Overlap Hits
- **Impact:** `GOLDEN-018` (`sim = 0.5891`) and `GOLDEN-022` (`sim = 0.5950`) had `Recall@3 = true` but fell just below `0.60`, causing premature fallback.
- **Distance overlap:** Note that `no_answer` top-1 distances (`0.2736–0.4456`, mean `0.3387`) overlap with `answerable` distances (`0.1769–0.4109`, mean `0.2985`), meaning a lower threshold alone requires generator abstention discipline on gap-evidence chunks.

### Root Cause 3 — Transient Gemini API `503 UNAVAILABLE` / 25s Timeout Spikes
- **Limitations observed during baseline:** **9** evaluations were **incomplete** due to transient Gemini `503` / 25s timeouts under sequential API load (**7** judge errors: `GOLDEN-001`, `002`, `012`, `025`, `049`, `050`, `053`; **2** generation timeouts: `GOLDEN-023`, `027`). Retrieval metrics (`Recall@k` and cosine distances) are unaffected; completed generation/judge evaluations (`34/45` = `0.7556`) isolate the **11** genuine retrieval-induced answer failures.

---

## 3. Retrieval Experiments (1–4)
- **Status:** `[DONE]`
- **Baseline Reference:** `tests/eval/results/baseline.json` (`threshold = 0.60`, `diversity = true`, all passages included, pure cosine vector ranking, `R@1 = 0.5833`, `R@3 = 0.9583`, `R@5 = 1.0000`, completed-judge pass rate `34/45 = 0.7556`).
- **Control Rule:** Each experiment modified **one** retrieval variable relative to the baseline.

### Summary Comparison vs. Baseline

| Run | Changed Variable | Recall@1 | Recall@3 | Recall@5 | Top-1 Dist (Mean / Median) | `no_answer` Pre-LLM Fallback | Judge Passed / Completed (Rate) | Incomplete (API Timeout / 429) |
|---|---|---:|---:|---:|---:|---:|---|---:|
| **Baseline** | *(none)* | `0.5833` (28/48) | `0.9583` (46/48) | `1.0000` (48/48) | `0.3030` / `0.2876` | `5/6` (`0.8333`) | `34/45` (`0.7556`) | `9` (2 gen, 7 judge) |
| **Exp 1** | `--exclude-sample-questions true` | **`0.9167`** (44/48) | **`1.0000`** (48/48) | `1.0000` (48/48) | `0.3155` / `0.3150` | `4/6` (`0.6667`, 6/6 LLM-judged pass) | **`45/50`** (`0.9000`) | `4` (1 gen, 3 judge) |
| **Exp 2** | `--diversity false` | `0.5833` (28/48) | `0.9583` (46/48) | `1.0000` (48/48) | `0.3030` / `0.2877` | `4/6` (`0.6667`) | `33/39` (`0.8462`) | `15` (5 gen, 10 judge) |
| **Exp 3** | `--threshold 0.55` | `0.5833` (28/48) | `0.9583` (46/48) | `1.0000` (48/48) | `0.3029` / `0.2871` | `5/6` (`0.8333`, 6/6 LLM-judged pass) | `31/39` (`0.7949`) | `15` (6 gen, 9 judge) |
| **Exp 4** | `--lexical-boost 0.15` | `0.7083` (34/48) | **`1.0000`** (48/48) | `1.0000` (48/48) | `0.3061` / `0.2980` | `1/6` *(5 hit 429 gen error)* | `0/0` *(quota exhausted)* | `54` (37 gen, 17 judge) |

---

### Experiment 1 — Exclude `Sample Parent Questions` (`#p1`) Passages
- **Raw Artifact:** `tests/eval/results/exp1.json` (`timestamp: 2026-12-21T13:43:43.933Z`, `commit: 878dcb7`)
- **Command:** `node --env-file=.env --import ./src/lib/auth/test-loader.mjs --conditions=react-server tests/eval/run-bench.ts --label exp1 --out tests/eval/results/exp1.json --exclude-sample-questions true`
- **Hypothesis:** In the baseline, `Sample Parent Questions` (`#p1`) passages outranked `#p0` policy passages on 13 of 20 Recall@1 misses and both Recall@3 misses (`GOLDEN-008`, `GOLDEN-009`), and `applyDiversitySelection` (1 passage per `infoId`) then dropped `#p0` from context. Excluding `#p1` from vector candidates should raise Recall@1, reach 100% Recall@3, and reduce false fallbacks.
- **Exact Change & Configuration:** `excludeSampleQuestions = true` (`COALESCE(p.heading, '') <> 'Sample Parent Questions'`); all other baseline parameters unchanged (`threshold = 0.60`, `useDiversity = true`, `lexicalBoost = 0`, `candidateLimit = 10`).
- **Results:**
  - **Recall:** `Recall@1 = 0.9167` (`44/48`, **+0.3334**), `Recall@3 = 1.0000` (`48/48`, **+0.0417**), `Recall@5 = 1.0000` (`48/48`).
  - **By Category:** `retrieval_failure_probe` R@1 `0.8000` (vs `0.5000`), R@3 `1.0000` (vs `0.8000`); `minimal_lexical_overlap` R@1 `0.8667` (vs `0.5333`); `standard_retrieval` R@1 `1.0000` (vs `0.6522`).
  - **Distance Distribution (All 54):** `min = 0.1769`, `p25 = 0.2786`, `median = 0.3150`, `p75 = 0.3445`, `p95 = 0.4043`, `max = 0.4456`, `mean = 0.3155`.
  - **`no_answer` Abstention (`4/6` pre-LLM fallback vs. `6/6` judge pass):**
    - **`no_answer` Pre-LLM Fallback (`4/6`, `0.6667`):** Measures how many of the 6 `no_answer` queries had zero passages clearing `threshold = 0.60` (or returned the exact `"couldn't find an approved answer"` fallback string). Four cases (`GOLDEN-011`, `GOLDEN-014`, `GOLDEN-015`, `GOLDEN-016`) triggered immediate pre-LLM fallback (`isFallback: true`).
    - **Gemini Judge (`6/6` passed):** Measures whether the final parent-facing answer accurately abstained without inventing policy. On `GOLDEN-012` and `GOLDEN-013`, retrieval returned their `gap_evidence_chunk_ids` (`CARD-14#p0` and `CARD-02#p0` — which explicitly document that the requested detail is unspecified/projected) above `0.60`, and the LLM correctly abstained by stating the information is not confirmed/available.
    - **Conclusion:** Both metrics together confirm **0 actual abstention failures** in Experiment 1 (`6/6` safe abstention).
  - **Gemini-as-Judge:** `45` passed, `5` genuine failures (`GOLDEN-018`, `GOLDEN-019`, `GOLDEN-022`, `GOLDEN-023`, `GOLDEN-031`), `4` incomplete API timeouts (`GOLDEN-004`, `GOLDEN-008`, `GOLDEN-029`, `GOLDEN-046`). Completed pass rate: **`45/50` (`0.9000` vs `0.7556` baseline)**.
- **Conclusion:** Strongly confirmed. Removing `#p1` question lists from vector retrieval eliminates the primary ranking distortion and boosts Recall@1 by +33.34 percentage points. Remaining genuine failures (`GOLDEN-018` `sim=0.567`, `GOLDEN-019` `sim=0.596`, `GOLDEN-022` `sim=0.595`) are caused by the `0.60` similarity threshold dropping `#p0`.

### Experiment 2 — Disable Per-Document Diversity Cap
- **Raw Artifact:** `tests/eval/results/exp2.json` (`timestamp: 2026-12-21T14:08:55.305Z`, `commit: 878dcb7`)
- **Command:** `node --env-file=.env --import ./src/lib/auth/test-loader.mjs --conditions=react-server tests/eval/run-bench.ts --label exp2 --out tests/eval/results/exp2.json --diversity false`
- **Hypothesis:** Keeping `#p1` in the index while disabling `applyDiversitySelection` (`diversity = false`) allows `#p0` to enter the top-3 LLM context even when `#p1` ranks 1st on the same card.
- **Exact Change & Configuration:** `useDiversity = false` (takes top-3 `aboveThreshold` passages regardless of `infoId`); all other baseline parameters unchanged (`threshold = 0.60`, `excludeSampleQuestions = false`, `lexicalBoost = 0`).
- **Results:**
  - **Recall:** `Recall@1 = 0.5833` (`28/48`), `Recall@3 = 0.9583` (`46/48`), `Recall@5 = 1.0000` (`48/48`) — identical to baseline because `Recall@k` is measured on `rawCandidates` before diversity selection.
  - **Distance Distribution (All 54):** `min = 0.1769`, `p25 = 0.2717`, `median = 0.2877`, `p75 = 0.3378`, `p95 = 0.4017`, `max = 0.4456`, `mean = 0.3030`.
  - **`no_answer` Abstention:** `4/6` pre-LLM threshold fallbacks (`0.6667`); `GOLDEN-012` and `GOLDEN-013` abstained via LLM (`passed: true`); `GOLDEN-011` and `GOLDEN-016` hit judge API errors (`incomplete`).
  - **Gemini-as-Judge:** `33` passed, `6` genuine failures (`GOLDEN-008`, `GOLDEN-009`, `GOLDEN-018`, `GOLDEN-022`, `GOLDEN-031`, `GOLDEN-045`), `15` incomplete (`5` generation errors, `10` judge errors, including `429 RESOURCE_EXHAUSTED` quota limits). Completed pass rate: `33/39` (`0.8462` vs `0.7556` baseline).
- **Conclusion:** Partially confirmed. Disabling diversity recovered `#p0`-in-context for several `#p1`-top-1 cases (`GOLDEN-006`, `010`, `020`, `028`, `034`, `043`), improving completed pass rate from `0.7556` to `0.8462`. However, it wastes 2 of 3 context slots on `#p1` + `#p0` of the same card and fails when `#p0` sits at rank 4/5 (`GOLDEN-008`, `GOLDEN-009`).

### Experiment 3 — Lower Similarity Relevance Threshold (`0.60` → `0.55`)
- **Raw Artifact:** `tests/eval/results/exp3.json` (`timestamp: 2026-12-21T14:19:28.384Z`, `commit: 878dcb7`)
- **Command:** `node --env-file=.env --import ./src/lib/auth/test-loader.mjs --conditions=react-server tests/eval/run-bench.ts --label exp3 --out tests/eval/results/exp3.json --threshold 0.55 --delay-ms 3000`
- **Hypothesis:** Lowering `threshold` from `0.60` to `0.55` should recover borderline valid `minimal_lexical_overlap` hits (`GOLDEN-018` `sim=0.5891`, `GOLDEN-022` `sim=0.5950`) that were dropped at `0.60`, without breaking `no_answer` abstention.
- **Exact Change & Configuration:** `threshold = 0.55`; all other baseline parameters unchanged (`useDiversity = true`, `excludeSampleQuestions = false`, `lexicalBoost = 0`).
- **Results:**
  - **Recall:** `Recall@1 = 0.5833` (`28/48`), `Recall@3 = 0.9583` (`46/48`), `Recall@5 = 1.0000` (`48/48`) — unchanged because `threshold` filters after ranking.
  - **Distance Distribution (All 54):** `min = 0.1769`, `p25 = 0.2716`, `median = 0.2871`, `p75 = 0.3372`, `p95 = 0.4017`, `max = 0.4456`, `mean = 0.3029`.
  - **`no_answer` Abstention:** `5/6` pre-LLM threshold fallbacks (`0.8333`), `6/6` judge passes (`GOLDEN-012` abstained via LLM).
  - **Gemini-as-Judge:** `31` passed, `8` genuine failures (`GOLDEN-008`, `GOLDEN-010`, `GOLDEN-020`, `GOLDEN-023`, `GOLDEN-028`, `GOLDEN-033`, `GOLDEN-034`, `GOLDEN-043`), `15` incomplete (`6` generation errors, `9` judge errors due to `429` quota limits). Completed pass rate: `31/39` (`0.7949` vs `0.7556` baseline). Both `GOLDEN-018` (`judge=true`) and `GOLDEN-022` (`judge=true`) passed.
- **Conclusion:** Confirmed for threshold sensitivity. `0.55` recovers borderline semantic matches (`GOLDEN-018`, `GOLDEN-022`) while preserving `6/6` `no_answer` abstention, though `#p1`-outranking-`#p0` failures remain unresolved.

### Experiment 4 — Hybrid Lexical Overlap Re-Ranking (`lexicalBoost = 0.15`)
- **Raw Artifact:** `tests/eval/results/exp4.json` (`timestamp: 2026-12-21T14:37:26.167Z`, `commit: 878dcb7`)
- **Command:** `node --env-file=.env --import ./src/lib/auth/test-loader.mjs --conditions=react-server tests/eval/run-bench.ts --label exp4 --out tests/eval/results/exp4.json --lexical-boost 0.15 --delay-ms 3000`
- **Hypothesis:** Re-ranking the top-10 vector candidates by `similarity + 0.15 * lexicalOverlap` (stopword-filtered token overlap across `docTitle`, `heading`, and `content`) should lift `#p0` policy passages containing exact policy terms above `#p1` without deleting `#p1` from the index, improving Recall@1 and fixing `GOLDEN-008` and `GOLDEN-009` in Recall@3.
- **Exact Change & Configuration:** `lexicalBoost = 0.15`; all other baseline parameters unchanged (`threshold = 0.60`, `useDiversity = true`, `excludeSampleQuestions = false`).
- **Results:**
  - **Recall:** `Recall@1 = 0.7083` (`34/48`, **+0.1250**), `Recall@3 = 1.0000` (`48/48`, **+0.0417**), `Recall@5 = 1.0000` (`48/48`).
  - **By Category:** `retrieval_failure_probe` R@1 `0.7000` (vs `0.5000`), R@3 `1.0000` (vs `0.8000`); `minimal_lexical_overlap` R@1 `0.7333` (vs `0.5333`); `standard_retrieval` R@1 `0.6957` (vs `0.6522`).
  - **Distance Distribution (All 54):** `min = 0.1769`, `p25 = 0.2717`, `median = 0.2980`, `p75 = 0.3378`, `p95 = 0.4044`, `max = 0.4524`, `mean = 0.3061`.
  - **Generation & Judge Limitation:** `gemini-embedding-001` embeddings succeeded for all `54/54` cases, making retrieval metrics (`Recall@1/3/5`, `distanceDistribution`) complete. However, cumulative daily free-tier `generateContent` quota was exhausted (`429 RESOURCE_EXHAUSTED`), resulting in `54/54` incomplete generation/judge evaluations (`37` generation errors, `17` judge errors) and `1/6` pre-LLM `no_answer` fallback (`5` `no_answer` cases had a candidate `>= 0.60` and hit the `429` generation error before LLM abstention could run).
- **Conclusion:** Retrieval hypothesis confirmed (`Recall@1` improved +12.50 percentage points to `0.7083`, `Recall@3` reached `1.0000`), though `excludeSampleQuestions` (Exp 1, `R@1 = 0.9167`) remains substantially stronger than lexical re-ranking alone (`0.7083`), especially on low-overlap queries. Experiment 1 + Experiment 3 (`excludeSampleQuestions = true` and `threshold = 0.55`) are the two complementary findings to consider for production tuning after user review.

---

## 4. Deliberate Regression & Detection Evidence
- **Status:** `[DONE]`
- **Raw Artifact:** `tests/eval/results/regression.json` (`timestamp: 2026-12-21T14:50:39.806Z`, `commit: 878dcb7`)
- **Candidate Implementation:** `AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS = true` in `src/lib/ai/gemini.ts`, enforced in `src/lib/ai/api/chat.ts` (`AND (NOT ${AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS} OR COALESCE(p.heading, '') <> 'Sample Parent Questions')`) and `tests/eval/run-bench.ts`.
- **Intentional Regression Introduced:** Temporarily flipped `AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS` from `true` to `false` in `src/lib/ai/gemini.ts`, re-introducing `Sample Parent Questions` (`#p1`) passages into vector retrieval.
- **Reproduction Command:** `node --env-file=.env --import ./src/lib/auth/test-loader.mjs --conditions=react-server tests/eval/run-bench.ts --label regression --out tests/eval/results/regression.json --skip-judge --delay-ms 1000`
- **Measured Impact vs. Candidate (Exp 1 / `tuned.json`):**
  - **Overall Recall@1:** `0.9167` (`44/48`) → **`0.5833` (`28/48`)** (**-0.3334** / -16 hits)
  - **Overall Recall@3:** `1.0000` (`48/48`) → **`0.9583` (`46/48`)** (**-0.0417** / -2 hits)
  - **`standard_retrieval` Recall@1:** `1.0000` → **`0.6522`** (**-0.3478**)
  - **`retrieval_failure_probe` Recall@3:** `1.0000` → **`0.8000`** (**-0.2000**)
  - **`minimal_lexical_overlap` Recall@1:** `0.8667` → **`0.5333`** (**-0.3334**)
- **Restoration:** Immediately restored `AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS = true` in `src/lib/ai/gemini.ts` and verified restoration via `tests/eval/results/tuned.json` (`Recall@1 = 0.9167`, `Recall@3 = 1.0000`, `Recall@5 = 1.0000`).

---

## 5. Automated Regression Gate
- **Status:** `[DONE]`
- **Gate Script:** `tests/eval/gate.ts`
- **Raw Log Artifact:** `tests/eval/results/gate-check.log`
- **Pass/Fail Thresholds:**
  - `Recall@1 (overall) >= 0.8500`
  - `Recall@3 (overall) >= 0.9800`
  - `Recall@5 (overall) >= 1.0000`
  - `Recall@1 (standard_retrieval) >= 0.9000`
  - `Recall@3 (retrieval_failure_probe) >= 0.9500`
  - When judge evaluation is present (`generationJudge !== null`): `Abstention pre-LLM fallback rate >= 0.6000` and `Completed Judge Pass Rate >= 0.8000`
- **Verification Results:**
  1. **Deliberate Regression (`regression.json`):** `node tests/eval/gate.ts --input tests/eval/results/regression.json` → **Exited `1` (`[GATE FAIL] 4 threshold(s) violated`)**:
     - `Recall@1 (overall): 0.5833 < 0.8500`
     - `Recall@3 (overall): 0.9583 < 0.9800`
     - `Recall@1 (standard_retrieval): 0.6522 < 0.9000`
     - `Recall@3 (retrieval_failure_probe): 0.8000 < 0.9500`
  2. **Restored Implementation (`tuned.json`):** `node tests/eval/gate.ts --input tests/eval/results/tuned.json` → **Exited `0` (`[GATE PASS] All retrieval quality thresholds satisfied`)** (`R@1 = 0.9167`, `R@3 = 1.0000`, `R@5 = 1.0000`, `standard_retrieval R@1 = 1.0000`, `retrieval_failure_probe R@3 = 1.0000`).
  3. **Full Candidate Run with Judge (`exp1.json`):** `node tests/eval/gate.ts --input tests/eval/results/exp1.json` → **Exited `0` (`[GATE PASS] All retrieval quality thresholds satisfied`)**, including `Abstention pre-LLM fallback rate: 0.6667` and `Completed Judge Pass Rate: 0.9000`.

---

## 6. Consolidated Comparison & Results
- **Status:** `[DONE]`
- **Published Report Route:** `/eval` (`src/app/eval/page.tsx` + `src/app/eval/loadEvalData.ts`, statically pre-rendered, public, read-only).
- **Information Presented:** Methodology and corpus scope (32 cards / 49 passages, 54 golden cases), Baseline and Experiments 1–4 comparison (highlighting Experiment 1 as best-performing at `0.9167` Recall@1 and `1.0000` Recall@3), Recall@1/3/5 by question category, Top-1 cosine distance distributions, `no_answer` abstention (`4/6` pre-LLM vs. `6/6` judge pass), LLM judge breakdown (distinguishing passed, genuine failures, and incomplete API timeout/429 cases), Baseline vs. Tuned vs. Deliberate Regression comparison, Automated Regression Gate thresholds and recorded pass/fail runs (`gate-check.log`), and interpretation/limitations.
- **Privacy & Security:** Zero database queries, zero parent/student/staff/payment data, zero credentials, and zero mutation or re-run controls.

---

## 7. Limitations & Conclusions
- **Status:** `[ACTIVE]`
- **Conclusions:** Excluding `Sample Parent Questions` (`#p1`) from vector retrieval (`AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS = true`) resolves the primary ranking distortion in `src/lib/ai/api/chat.ts`, raising `Recall@1` from `0.5833` to `0.9167` and `Recall@3` to `1.0000` with `0` abstention failures (`6/6` judge pass on `no_answer` in Exp 1).
- **Limitations:** Gemini Free Tier `generateContent` daily quota (`429 RESOURCE_EXHAUSTED`) prevented LLM judge scoring during Exp 4 and required `--skip-judge` for the Stage 5 regression/restoration cycles; embedding retrieval (`gemini-embedding-001`) and `pgvector` ranking remained 100% deterministic and complete.
