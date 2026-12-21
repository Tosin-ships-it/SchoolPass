import fs from 'fs';
import path from 'path';

interface BenchmarkSummary {
  label: string;
  gitCommit: string;
  timestamp: string;
  config: {
    threshold: number;
    useDiversity: boolean;
    excludeSampleQuestions?: boolean;
    lexicalBoost?: number;
  };
  retrieval: {
    recallAt1: number;
    recallAt3: number;
    recallAt5: number;
    hitsAt1: number;
    hitsAt3: number;
    hitsAt5: number;
    byCategory: Record<
      string,
      {
        total: number;
        recallAt1: number;
        recallAt3: number;
        recallAt5: number;
      }
    >;
  };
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
    id: string;
    generatedAnswer?: string;
    judge?: { passed: boolean; reason?: string } | null;
  }>;
}

const THRESHOLDS = {
  recallAt1: 0.85,
  recallAt3: 0.98,
  recallAt5: 1.0,
  standardRetrievalR1: 0.9,
  failureProbeR3: 0.95,
  abstentionRate: 0.6,
  completedJudgePassRate: 0.8,
} as const;

function parseInputArg(): string {
  const idx = process.argv.indexOf('--input');
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return path.join('tests', 'eval', 'results', 'tuned.json');
}

function main() {
  const inputPath = parseInputArg();
  if (!fs.existsSync(inputPath)) {
    console.error(`[GATE FAIL] Evaluation artifact not found: ${inputPath}`);
    process.exit(1);
  }

  const summary = JSON.parse(fs.readFileSync(inputPath, 'utf8')) as BenchmarkSummary;
  const failures: string[] = [];

  const check = (name: string, actual: number, min: number) => {
    const ok = actual >= min;
    const tag = ok ? 'PASS' : 'FAIL';
    console.log(`[${tag}] ${name}: ${actual.toFixed(4)} (min ${min.toFixed(4)})`);
    if (!ok) {
      failures.push(`${name}: ${actual.toFixed(4)} < ${min.toFixed(4)}`);
    }
  };

  console.log(
    `Running Brief Two Regression Gate on ${inputPath} (label=${summary.label}, commit=${summary.gitCommit}, timestamp=${summary.timestamp})`
  );

  check('Recall@1 (overall)', summary.retrieval.recallAt1, THRESHOLDS.recallAt1);
  check('Recall@3 (overall)', summary.retrieval.recallAt3, THRESHOLDS.recallAt3);
  check('Recall@5 (overall)', summary.retrieval.recallAt5, THRESHOLDS.recallAt5);

  const stdR1 = summary.retrieval.byCategory?.standard_retrieval?.recallAt1 ?? 0;
  check('Recall@1 (standard_retrieval)', stdR1, THRESHOLDS.standardRetrievalR1);

  const probeR3 = summary.retrieval.byCategory?.retrieval_failure_probe?.recallAt3 ?? 0;
  check('Recall@3 (retrieval_failure_probe)', probeR3, THRESHOLDS.failureProbeR3);

  if (summary.generationJudge && summary.cases?.length) {
    check('Abstention pre-LLM fallback rate', summary.abstention.abstentionRate, THRESHOLDS.abstentionRate);
    let passed = 0;
    let genuineFail = 0;
    for (const c of summary.cases) {
      const ans = String(c.generatedAnswer || '');
      const reason = String(c.judge?.reason || '');
      if (c.judge?.passed) {
        passed++;
      } else if (!ans.startsWith('[Generation error:') && !reason.startsWith('Judge error:')) {
        genuineFail++;
      }
    }
    const completed = passed + genuineFail;
    if (completed > 0) {
      check('Completed Judge Pass Rate', passed / completed, THRESHOLDS.completedJudgePassRate);
    } else {
      console.log('[INFO] Skipping judge pass rate check (0 completed non-error evaluations).');
    }
  } else {
    console.log('[INFO] Retrieval-only mode (--skip-judge): skipping LLM abstention and judge checks.');
  }

  if (failures.length > 0) {
    console.error(`[GATE FAIL] ${failures.length} threshold(s) violated:`);
    for (const f of failures) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }

  console.log('[GATE PASS] All retrieval quality thresholds satisfied.');
}

main();
