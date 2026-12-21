import type { Metadata } from 'next';
import React from 'react';
import { PublicFooter, PublicHeader, PublicSiteStyles } from '../PublicSiteChrome';
import { loadEvalPageData, type EvalRunSummary } from './loadEvalData';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Retrieval Quality Evaluation Report | SchoolPass',
  description:
    'Public, read-only Retrieval Quality Bench report for SchoolPass Ask the School: baseline, four controlled experiments, deliberate regression, and automated regression gate.',
};

function pct(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function fmt(value: number): string {
  return value.toFixed(4);
}

function judgeSummaryText(run: EvalRunSummary): string {
  if (run.judge.judgeModel === null) {
    return 'Skipped (--skip-judge)';
  }
  if (run.judge.completedTotal === 0) {
    return `0/0 completed (${run.judge.incomplete} incomplete: ${run.judge.genErrors} gen, ${run.judge.judgeErrors} judge 429)`;
  }
  return `${run.judge.passed}/${run.judge.completedTotal} (${pct(run.judge.completedPassRate!)}) · ${run.judge.genuineFailures} genuine fail · ${run.judge.incomplete} incomplete`;
}

function abstentionSummaryText(run: EvalRunSummary): string {
  const base = `${run.abstention.noAnswerAbstained}/${run.abstention.noAnswerTotal} (${pct(run.abstention.abstentionRate)})`;
  if (run.judge.judgeModel === null) {
    return `${base} (pre-LLM only)`;
  }
  if (run.abstention.noAnswerJudgePassed !== null) {
    return `${base} pre-LLM · ${run.abstention.noAnswerJudgePassed}/${run.abstention.noAnswerTotal} judge pass`;
  }
  return base;
}

export default function EvalReportPage() {
  const { runs, gateChecks, gateThresholds } = loadEvalPageData();
  const experimentRuns = [runs.baseline, runs.exp1, runs.exp2, runs.exp3, runs.exp4];
  const comparisonRuns = [runs.baseline, runs.exp1, runs.tuned, runs.regression];

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--color-roles-background)',
        color: 'var(--color-roles-on-background)',
        fontFamily: 'var(--typography-body-large-fontfamily)',
      }}
    >
      <PublicSiteStyles />
      <PublicHeader />

      <main
        id="main-content"
        style={{
          flex: 1,
          width: '100%',
          maxWidth: '1120px',
          margin: '0 auto',
          padding: '48px 20px 72px',
          display: 'flex',
          flexDirection: 'column',
          gap: '48px',
        }}
      >
        {/* Hero / Header */}
        <section
          aria-labelledby="eval-hero-heading"
          style={{
            backgroundColor: 'var(--color-roles-surface)',
            border: '1px solid var(--color-roles-outline-variant)',
            borderRadius: '16px',
            padding: '32px',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              backgroundColor: 'rgba(8, 126, 139, 0.1)',
              color: 'var(--color-roles-primary)',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '12px',
            }}
          >
            Brief Two · Retrieval Quality Bench (Read-Only Public Report)
          </div>
          <h1
            id="eval-hero-heading"
            style={{
              fontFamily: 'var(--typography-headline-large-fontfamily)',
              fontSize: 'clamp(1.75rem, 3vw, 2.35rem)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              margin: '0 0 12px',
              color: 'var(--color-roles-on-surface)',
            }}
          >
            Ask the School — Retrieval Evaluation Report
          </h1>
          <p
            style={{
              margin: '0 0 24px',
              maxWidth: '780px',
              lineHeight: 1.6,
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            Reproducible retrieval and grounded-generation benchmark for SchoolPass&apos;s public knowledge
            base (32 approved Cedar Grove Academy cards, 49 embedded passages, and a 54-question
            owner-signed-off golden dataset). All figures below are loaded directly from saved evaluation
            artifacts.
          </p>

          {/* Key Highlights */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '16px',
            }}
          >
            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid var(--color-roles-outline-variant)',
                backgroundColor: 'var(--color-roles-background)',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Best Experiment (Exp 1)
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-roles-primary)', marginTop: '4px' }}>
                {pct(runs.exp1.retrieval.recallAt1)} R@1
              </div>
              <div style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)', marginTop: '2px' }}>
                Up from {pct(runs.baseline.retrieval.recallAt1)} baseline (+33.34 pp)
              </div>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid var(--color-roles-outline-variant)',
                backgroundColor: 'var(--color-roles-background)',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Top-3 &amp; Top-5 Recall (Exp 1)
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-roles-on-surface)', marginTop: '4px' }}>
                {pct(runs.exp1.retrieval.recallAt3)} R@3
              </div>
              <div style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)', marginTop: '2px' }}>
                48/48 answerable cases in top 3 &amp; top 5
              </div>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid var(--color-roles-outline-variant)',
                backgroundColor: 'var(--color-roles-background)',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Judge &amp; Abstention (Exp 1)
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-roles-on-surface)', marginTop: '4px' }}>
                {runs.exp1.judge.passed}/{runs.exp1.judge.completedTotal} ({pct(runs.exp1.judge.completedPassRate ?? 0)})
              </div>
              <div style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)', marginTop: '2px' }}>
                6/6 no-answer abstention · 4 API timeouts
              </div>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid var(--color-roles-outline-variant)',
                backgroundColor: 'var(--color-roles-background)',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-roles-on-surface-variant)' }}>
                Regression Gate Status
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-roles-primary)', marginTop: '4px' }}>
                PASS (Tuned)
              </div>
              <div style={{ fontSize: '13px', color: 'var(--color-roles-on-surface-variant)', marginTop: '2px' }}>
                Exit 1 on deliberate regression · Exit 0 restored
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Methodology & Corpus */}
        <section aria-labelledby="methodology-heading">
          <h2 id="methodology-heading" style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 12px' }}>
            1. Methodology &amp; Evaluation Scope
          </h2>
          <div
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-variant)',
              borderRadius: '12px',
              padding: '24px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '20px',
            }}
          >
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 8px' }}>Knowledge Corpus</h3>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'var(--color-roles-on-surface-variant)' }}>
                32 approved single-topic Cedar Grove Academy cards chunked into 49 passages and embedded
                with <code>{runs.baseline.config.embeddingModel}</code> ({runs.baseline.config.outputDimensionality} dimensions)
                in PostgreSQL with <code>pgvector</code> cosine distance (<code>&lt;=&gt;</code>).
                Contains zero student, parent, staff, or payment records.
              </p>
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 8px' }}>Golden Dataset (54 Cases)</h3>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'var(--color-roles-on-surface-variant)' }}>
                48 answerable cases (10 <code>retrieval_failure_probe</code>, 15{' '}
                <code>minimal_lexical_overlap</code>, 23 <code>standard_retrieval</code>) plus 6 genuine{' '}
                <code>no_answer</code> cases (kept strictly separate from privacy refusals). Every
                expected answer and passage hash was owner-verified before benchmarking.
              </p>
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 8px' }}>Evaluation Protocol</h3>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'var(--color-roles-on-surface-variant)' }}>
                Each experiment changed exactly one retrieval variable relative to the Stage 3 baseline
                (<code>threshold = {runs.baseline.config.threshold.toFixed(2)}</code>, per-document diversity cap enabled, top-3
                context passages). Judge runs used <code>{runs.baseline.judge.judgeModel}</code> and separate
                genuine answer-quality failures from API timeouts or quota errors.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Baseline & 4 Controlled Experiments */}
        <section aria-labelledby="experiments-heading">
          <h2 id="experiments-heading" style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 8px' }}>
            2. Baseline &amp; Four Retrieval Experiments
          </h2>
          <p style={{ margin: '0 0 16px', fontSize: '14px', color: 'var(--color-roles-on-surface-variant)' }}>
            <strong>Experiment 1</strong> (excluding <code>Sample Parent Questions</code> <code>#p1</code> passages) is
            the best-performing configuration, lifting Recall@1 from {pct(runs.baseline.retrieval.recallAt1)} to{' '}
            {pct(runs.exp1.retrieval.recallAt1)} and completed judge pass rate from{' '}
            {pct(runs.baseline.judge.completedPassRate ?? 0)} to {pct(runs.exp1.judge.completedPassRate ?? 0)}.
          </p>

          <div
            style={{
              overflowX: 'auto',
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-variant)',
              borderRadius: '12px',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-roles-outline-variant)', backgroundColor: 'var(--color-roles-background)' }}>
                  <th scope="col" style={{ padding: '12px 14px' }}>Run</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Single Variable Changed</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Recall@1</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Recall@3</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Recall@5</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>no_answer Abstention</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>LLM Judge (Completed vs. Incomplete)</th>
                </tr>
              </thead>
              <tbody>
                {experimentRuns.map((run) => {
                  const isBest = run.key === 'exp1';
                  return (
                    <tr
                      key={run.key}
                      style={{
                        borderBottom: '1px solid var(--color-roles-outline-variant)',
                        backgroundColor: isBest ? 'rgba(8, 126, 139, 0.06)' : undefined,
                      }}
                    >
                      <td style={{ padding: '12px 14px', fontWeight: isBest ? 700 : 600 }}>
                        {run.title}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <code>{run.changedVariable}</code>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: isBest ? 700 : 500 }}>
                        {fmt(run.retrieval.recallAt1)} ({run.retrieval.hitsAt1}/{run.counts.answerableCases})
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {fmt(run.retrieval.recallAt3)} ({run.retrieval.hitsAt3}/{run.counts.answerableCases})
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {fmt(run.retrieval.recallAt5)} ({run.retrieval.hitsAt5}/{run.counts.answerableCases})
                      </td>
                      <td style={{ padding: '12px 14px' }}>{abstentionSummaryText(run)}</td>
                      <td style={{ padding: '12px 14px' }}>{judgeSummaryText(run)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p style={{ margin: '12px 0 0', fontSize: '13px', lineHeight: 1.5, color: 'var(--color-roles-on-surface-variant)' }}>
            <strong>Note on Experiment 1 Abstention (4/6 pre-LLM vs. 6/6 judge pass):</strong> Four{' '}
            <code>no_answer</code> queries triggered immediate pre-LLM fallback below <code>0.60</code>. On{' '}
            <code>GOLDEN-012</code> and <code>GOLDEN-013</code>, retrieval surfaced the exact gap-evidence policy cards
            noting those details are unspecified or projected, and the LLM correctly abstained—confirming{' '}
            <strong>0 actual abstention failures</strong>.
          </p>
        </section>

        {/* Section 3: Recall by Category & Distance Distributions */}
        <section aria-labelledby="breakdown-heading">
          <h2 id="breakdown-heading" style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 16px' }}>
            3. Category Breakdown &amp; Cosine Distance Distributions
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '20px',
            }}
          >
            {/* By Category */}
            <div
              style={{
                overflowX: 'auto',
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid var(--color-roles-outline-variant)',
                borderRadius: '12px',
              }}
            >
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--color-roles-outline-variant)', fontWeight: 600 }}>
                Recall by Question Category
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-roles-outline-variant)', backgroundColor: 'var(--color-roles-background)' }}>
                    <th scope="col" style={{ padding: '10px 12px' }}>Run</th>
                    <th scope="col" style={{ padding: '10px 12px' }}>Failure Probe (10)</th>
                    <th scope="col" style={{ padding: '10px 12px' }}>Min Overlap (15)</th>
                    <th scope="col" style={{ padding: '10px 12px' }}>Standard (23)</th>
                  </tr>
                </thead>
                <tbody>
                  {experimentRuns.map((run) => (
                    <tr key={run.key} style={{ borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{run.label}</td>
                      <td style={{ padding: '10px 12px' }}>
                        R@1 {fmt(run.retrieval.byCategory.retrieval_failure_probe.recallAt1)} · R@3{' '}
                        {fmt(run.retrieval.byCategory.retrieval_failure_probe.recallAt3)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        R@1 {fmt(run.retrieval.byCategory.minimal_lexical_overlap.recallAt1)} · R@3{' '}
                        {fmt(run.retrieval.byCategory.minimal_lexical_overlap.recallAt3)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        R@1 {fmt(run.retrieval.byCategory.standard_retrieval.recallAt1)} · R@3{' '}
                        {fmt(run.retrieval.byCategory.standard_retrieval.recallAt3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Distance Distribution */}
            <div
              style={{
                overflowX: 'auto',
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid var(--color-roles-outline-variant)',
                borderRadius: '12px',
              }}
            >
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--color-roles-outline-variant)', fontWeight: 600 }}>
                Top-1 Cosine Distance Distribution (All 54 Queries)
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-roles-outline-variant)', backgroundColor: 'var(--color-roles-background)' }}>
                    <th scope="col" style={{ padding: '10px 12px' }}>Run</th>
                    <th scope="col" style={{ padding: '10px 12px' }}>Min</th>
                    <th scope="col" style={{ padding: '10px 12px' }}>Median</th>
                    <th scope="col" style={{ padding: '10px 12px' }}>Mean</th>
                    <th scope="col" style={{ padding: '10px 12px' }}>p95 / Max</th>
                  </tr>
                </thead>
                <tbody>
                  {experimentRuns.map((run) => {
                    const d = run.distanceDistribution.all;
                    return (
                      <tr key={run.key} style={{ borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 600 }}>{run.label}</td>
                        <td style={{ padding: '10px 12px' }}>{fmt(d.min)}</td>
                        <td style={{ padding: '10px 12px' }}>{fmt(d.median)}</td>
                        <td style={{ padding: '10px 12px' }}>{fmt(d.mean)}</td>
                        <td style={{ padding: '10px 12px' }}>
                          {fmt(d.p95)} / {fmt(d.max)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 4: Baseline vs. Tuned vs. Deliberate Regression */}
        <section aria-labelledby="regression-heading">
          <h2 id="regression-heading" style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 8px' }}>
            4. Baseline vs. Tuned Implementation vs. Deliberate Regression
          </h2>
          <p style={{ margin: '0 0 16px', fontSize: '14px', color: 'var(--color-roles-on-surface-variant)' }}>
            To verify regression detection, <code>AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS</code> was temporarily
            reverted from <code>true</code> to <code>false</code> (re-introducing <code>#p1</code> question-list
            chunks into vector candidates), evaluated, and then restored to <code>true</code>.
          </p>

          <div
            style={{
              overflowX: 'auto',
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-variant)',
              borderRadius: '12px',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-roles-outline-variant)', backgroundColor: 'var(--color-roles-background)' }}>
                  <th scope="col" style={{ padding: '12px 14px' }}>Configuration</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Recall@1</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Recall@3</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Recall@5</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Standard R@1</th>
                  <th scope="col" style={{ padding: '12px 14px' }}>Failure Probe R@3</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRuns.map((run) => (
                  <tr key={run.key} style={{ borderBottom: '1px solid var(--color-roles-outline-variant)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 600 }}>{run.title}</td>
                    <td style={{ padding: '12px 14px' }}>
                      {fmt(run.retrieval.recallAt1)} ({run.retrieval.hitsAt1}/48)
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {fmt(run.retrieval.recallAt3)} ({run.retrieval.hitsAt3}/48)
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {fmt(run.retrieval.recallAt5)} ({run.retrieval.hitsAt5}/48)
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {fmt(run.retrieval.byCategory.standard_retrieval.recallAt1)}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {fmt(run.retrieval.byCategory.retrieval_failure_probe.recallAt3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 5: Automated Regression Gate */}
        <section aria-labelledby="gate-heading">
          <h2 id="gate-heading" style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 16px' }}>
            5. Automated Regression Gate (<code>tests/eval/gate.ts</code>)
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '20px',
            }}
          >
            <div
              style={{
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid var(--color-roles-outline-variant)',
                borderRadius: '12px',
                padding: '20px',
              }}
            >
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 12px' }}>Gate Thresholds</h3>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', lineHeight: 1.7 }}>
                {gateThresholds.map((t) => (
                  <li key={t.metric}>
                    <strong>{t.metric}:</strong> &ge; {t.minimum}
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{
                backgroundColor: 'var(--color-roles-surface)',
                border: '1px solid var(--color-roles-outline-variant)',
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Recorded Gate Runs</h3>
              {gateChecks.map((block) => (
                <div
                  key={block.name}
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-roles-outline-variant)',
                    backgroundColor: 'var(--color-roles-background)',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <strong>{block.name}</strong>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontWeight: 700,
                        fontSize: '12px',
                        backgroundColor: block.status === 'PASS' ? 'rgba(8, 126, 139, 0.14)' : 'rgba(186, 26, 26, 0.14)',
                        color: block.status === 'PASS' ? 'var(--color-roles-primary)' : '#ba1a1a',
                      }}
                    >
                      {block.status} (exit {block.exitCode})
                    </span>
                  </div>
                  <div style={{ color: 'var(--color-roles-on-surface-variant)', fontFamily: 'monospace', fontSize: '12px', whiteSpace: 'pre-wrap' }}>
                    {block.lines.join('\n')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 6: Interpretation & Limitations */}
        <section aria-labelledby="limitations-heading">
          <h2 id="limitations-heading" style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 12px' }}>
            6. Interpretation &amp; Limitations
          </h2>
          <div
            style={{
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-variant)',
              borderRadius: '12px',
              padding: '24px',
              fontSize: '14px',
              lineHeight: 1.65,
              color: 'var(--color-roles-on-surface-variant)',
            }}
          >
            <p style={{ margin: '0 0 12px' }}>
              <strong>Root Cause &amp; Fix:</strong> In the baseline, embedding <code>Sample Parent Questions</code>{' '}
              (<code>#p1</code>) chunks alongside policy bodies (<code>#p0</code>) caused question-to-question
              similarity to outrank policy content on 13 of 20 Recall@1 misses, and the per-document diversity
              filter then dropped <code>#p0</code> from context. Filtering <code>#p1</code> out of vector retrieval
              (Experiment 1) raised Recall@1 by +33.34 percentage points and Recall@3 to 100%.
            </p>
            <p style={{ margin: 0 }}>
              <strong>API Quota Limitation:</strong> Cumulative Gemini Free Tier daily quota exhaustion (
              <code>429 RESOURCE_EXHAUSTED</code> on <code>generateContent</code>) prevented LLM judge scoring in
              Experiment 4 (54/54 incomplete) and required <code>--skip-judge</code> for the Stage 5
              regression/restoration runs. Vector embeddings (<code>gemini-embedding-001</code>) and{' '}
              <code>pgvector</code> retrieval metrics remained 100% deterministic and complete across every run.
            </p>
          </div>
        </section>
      </main>

      <PublicFooter currentView="/eval" />
    </div>
  );
}
