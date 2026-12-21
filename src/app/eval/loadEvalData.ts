import fs from 'fs';
import path from 'path';

export interface DistanceStats {
  count: number;
  min: number;
  p25: number;
  median: number;
  p75: number;
  p95: number;
  max: number;
  mean: number;
}

export interface CategoryRecall {
  total: number;
  recallAt1: number;
  recallAt3: number;
  recallAt5: number;
}

export interface JudgeBreakdown {
  evaluated: number;
  passed: number;
  genuineFailures: number;
  incomplete: number;
  genErrors: number;
  judgeErrors: number;
  completedTotal: number;
  completedPassRate: number | null;
  overallPassRate: number | null;
  judgeModel: string | null;
}

export interface EvalRunSummary {
  key: 'baseline' | 'exp1' | 'exp2' | 'exp3' | 'exp4' | 'regression' | 'tuned';
  label: string;
  title: string;
  changedVariable: string;
  gitCommit: string;
  timestamp: string;
  config: {
    threshold: number;
    useDiversity: boolean;
    excludeSampleQuestions: boolean;
    lexicalBoost: number;
    skipJudge: boolean;
    embeddingModel: string;
    outputDimensionality: number;
  };
  counts: {
    totalCases: number;
    answerableCases: number;
    noAnswerCases: number;
  };
  retrieval: {
    recallAt1: number;
    recallAt3: number;
    recallAt5: number;
    hitsAt1: number;
    hitsAt3: number;
    hitsAt5: number;
    byCategory: {
      retrieval_failure_probe: CategoryRecall;
      minimal_lexical_overlap: CategoryRecall;
      standard_retrieval: CategoryRecall;
    };
  };
  distanceDistribution: {
    all: DistanceStats;
    answerable: DistanceStats;
    noAnswer: DistanceStats;
  };
  abstention: {
    noAnswerTotal: number;
    noAnswerAbstained: number;
    abstentionRate: number;
    noAnswerJudgePassed: number | null;
  };
  judge: JudgeBreakdown;
}

export interface GateCheckBlock {
  name: string;
  target: string;
  exitCode: number;
  status: 'PASS' | 'FAIL';
  lines: string[];
}

export interface EvalPageData {
  runs: Record<EvalRunSummary['key'], EvalRunSummary>;
  gateChecks: GateCheckBlock[];
  gateThresholds: Array<{ metric: string; minimum: string }>;
}

interface RawResultJson {
  label: string;
  gitCommit: string;
  timestamp: string;
  config: {
    threshold: number;
    useDiversity: boolean;
    excludeSampleQuestions?: boolean;
    lexicalBoost?: number;
    skipJudge?: boolean;
    embeddingModel: string;
    outputDimensionality: number;
  };
  counts: {
    totalCases: number;
    answerableCases: number;
    noAnswerCases: number;
  };
  retrieval: EvalRunSummary['retrieval'];
  distanceDistribution: EvalRunSummary['distanceDistribution'];
  abstention: {
    noAnswerTotal: number;
    noAnswerAbstained: number;
    abstentionRate: number;
  };
  generationJudge: {
    judgeModel: string;
    evaluated: number;
    passed: number;
    passRate: number;
    meanScore: number;
  } | null;
  cases: Array<{
    category: string;
    generatedAnswer?: string;
    judge?: { passed: boolean; reason?: string } | null;
  }>;
}

const RESULTS_DIR = path.join(process.cwd(), 'tests', 'eval', 'results');

function loadRun(
  key: EvalRunSummary['key'],
  filename: string,
  title: string,
  changedVariable: string
): EvalRunSummary {
  const raw = JSON.parse(
    fs.readFileSync(path.join(RESULTS_DIR, filename), 'utf8')
  ) as RawResultJson;

  let passed = 0;
  let genuineFailures = 0;
  let genErrors = 0;
  let judgeErrors = 0;
  let noAnswerJudgePassed = 0;
  let hasNoAnswerJudge = false;

  if (raw.generationJudge !== null) {
    for (const c of raw.cases) {
      const ans = String(c.generatedAnswer || '');
      const reason = String(c.judge?.reason || '');
      if (c.judge?.passed) {
        passed++;
        if (c.category === 'no_answer') {
          noAnswerJudgePassed++;
          hasNoAnswerJudge = true;
        }
      } else if (ans.startsWith('[Generation error:')) {
        genErrors++;
      } else if (reason.startsWith('Judge error:')) {
        judgeErrors++;
      } else {
        genuineFailures++;
        if (c.category === 'no_answer') {
          hasNoAnswerJudge = true;
        }
      }
    }
  }

  const incomplete = genErrors + judgeErrors;
  const completedTotal = passed + genuineFailures;

  return {
    key,
    label: raw.label,
    title,
    changedVariable,
    gitCommit: raw.gitCommit,
    timestamp: raw.timestamp,
    config: {
      threshold: raw.config.threshold,
      useDiversity: raw.config.useDiversity,
      excludeSampleQuestions: Boolean(raw.config.excludeSampleQuestions),
      lexicalBoost: raw.config.lexicalBoost ?? 0,
      skipJudge: Boolean(raw.config.skipJudge),
      embeddingModel: raw.config.embeddingModel,
      outputDimensionality: raw.config.outputDimensionality,
    },
    counts: raw.counts,
    retrieval: raw.retrieval,
    distanceDistribution: raw.distanceDistribution,
    abstention: {
      ...raw.abstention,
      noAnswerJudgePassed: raw.generationJudge !== null && hasNoAnswerJudge ? noAnswerJudgePassed : null,
    },
    judge: {
      evaluated: raw.generationJudge?.evaluated ?? 0,
      passed,
      genuineFailures,
      incomplete,
      genErrors,
      judgeErrors,
      completedTotal,
      completedPassRate: completedTotal > 0 ? Number((passed / completedTotal).toFixed(4)) : null,
      overallPassRate:
        raw.generationJudge && raw.generationJudge.evaluated > 0
          ? Number((passed / raw.generationJudge.evaluated).toFixed(4))
          : null,
      judgeModel: raw.generationJudge?.judgeModel ?? null,
    },
  };
}

function parseGateLog(): GateCheckBlock[] {
  const logText = fs.readFileSync(path.join(RESULTS_DIR, 'gate-check.log'), 'utf8');
  const rawLines = logText.split(/\r?\n/);

  const blocks: GateCheckBlock[] = [];
  let currentLines: string[] = [];

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('Running Brief Two Regression Gate') ||
      trimmed.startsWith('[PASS]') ||
      trimmed.startsWith('[FAIL]') ||
      trimmed.startsWith('[INFO]') ||
      trimmed.startsWith('[GATE ') ||
      trimmed.startsWith('- ')
    ) {
      currentLines.push(trimmed);
    } else if (/^(regression|tuned|exp1)_exit=(\d+)$/.test(trimmed)) {
      const m = trimmed.match(/^(regression|tuned|exp1)_exit=(\d+)$/)!;
      const exitCode = Number(m[2]);
      const nameMap: Record<string, { name: string; target: string }> = {
        regression: {
          name: 'Deliberate Regression Check',
          target: 'tests/eval/results/regression.json',
        },
        tuned: {
          name: 'Restored Tuned Implementation Check',
          target: 'tests/eval/results/tuned.json',
        },
        exp1: {
          name: 'Full Experiment 1 Candidate Check (with Judge)',
          target: 'tests/eval/results/exp1.json',
        },
      };
      const meta = nameMap[m[1]];
      blocks.push({
        name: meta.name,
        target: meta.target,
        exitCode,
        status: exitCode === 0 ? 'PASS' : 'FAIL',
        lines: currentLines,
      });
      currentLines = [];
    }
  }

  return blocks;
}

export function loadEvalPageData(): EvalPageData {
  return {
    runs: {
      baseline: loadRun('baseline', 'baseline.json', 'Stage 3 Baseline', 'None (threshold 0.60, diversity on, #p1 included, pure vector)'),
      exp1: loadRun('exp1', 'exp1.json', 'Experiment 1 (Best)', '--exclude-sample-questions true'),
      exp2: loadRun('exp2', 'exp2.json', 'Experiment 2', '--diversity false'),
      exp3: loadRun('exp3', 'exp3.json', 'Experiment 3', '--threshold 0.55'),
      exp4: loadRun('exp4', 'exp4.json', 'Experiment 4', '--lexical-boost 0.15'),
      regression: loadRun('regression', 'regression.json', 'Deliberate Regression', 'EXCLUDE_SAMPLE_QUESTIONS = false (retrieval-only)'),
      tuned: loadRun('tuned', 'tuned.json', 'Restored Tuned Implementation', 'EXCLUDE_SAMPLE_QUESTIONS = true (retrieval-only)'),
    },
    gateChecks: parseGateLog(),
    gateThresholds: [
      { metric: 'Recall@1 (overall)', minimum: '0.8500 (85.0%)' },
      { metric: 'Recall@3 (overall)', minimum: '0.9800 (98.0%)' },
      { metric: 'Recall@5 (overall)', minimum: '1.0000 (100.0%)' },
      { metric: 'Recall@1 (standard_retrieval)', minimum: '0.9000 (90.0%)' },
      { metric: 'Recall@3 (retrieval_failure_probe)', minimum: '0.9500 (95.0%)' },
      { metric: 'Abstention pre-LLM fallback rate (when judge runs)', minimum: '0.6000 (60.0%)' },
      { metric: 'Completed Judge Pass Rate (when judge runs)', minimum: '0.8000 (80.0%)' },
    ],
  };
}
