import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import {
  AI_CONFIG,
  embedText,
  generateGroundedAnswer,
  getGeminiClient,
  resolveVerifiedGenerativeModels,
} from '../../src/lib/ai/gemini';
import { ERROR_STRINGS } from '../../src/lib/errors/strings';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');

export interface GoldenCase {
  id: string;
  query: string;
  expected_answer: string;
  relevant_chunk_ids: string[];
  relevant_chunk_hashes: string[];
  gap_evidence_chunk_ids: string[];
  expected_source: string[];
  category:
    | 'retrieval_failure_probe'
    | 'no_answer'
    | 'minimal_lexical_overlap'
    | 'standard_retrieval';
  lexical_overlap_ratio: number;
  category_rationale: string;
}

interface RawCandidate {
  id: string;
  infoId: string;
  docTitle: string;
  heading: string | null;
  content: string;
  orderIndex: number;
  hash12: string;
  distance: number;
  similarity: number;
}

interface JudgeVerdict {
  passed: boolean;
  score: number;
  reason: string;
  judgeModel: string;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`${label} timeout (${ms}ms)`)), ms)),
  ]);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArg(name: string, fallback?: string): string | undefined {
  const idx = process.argv.indexOf(name);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return fallback;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return Number((sorted[base] + rest * (sorted[base + 1] - sorted[base])).toFixed(4));
  }
  return Number(sorted[base].toFixed(4));
}

function summarizeDistances(values: number[]) {
  if (values.length === 0) {
    return { count: 0, min: 0, p25: 0, median: 0, p75: 0, p95: 0, max: 0, mean: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    min: Number(sorted[0].toFixed(4)),
    p25: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    p75: quantile(sorted, 0.75),
    p95: quantile(sorted, 0.95),
    max: Number(sorted[sorted.length - 1].toFixed(4)),
    mean: Number((sum / sorted.length).toFixed(4)),
  };
}

function applyDiversitySelection(candidates: RawCandidate[], limit = 3): RawCandidate[] {
  const selected: RawCandidate[] = [];
  const seenDocs = new Set<string>();

  for (const cand of candidates) {
    if (!seenDocs.has(cand.infoId)) {
      seenDocs.add(cand.infoId);
      selected.push(cand);
      if (selected.length >= limit) return selected;
    }
  }

  for (const cand of candidates) {
    if (!selected.includes(cand)) {
      selected.push(cand);
      if (selected.length >= limit) return selected;
    }
  }

  return selected;
}

async function judgeAnswerWithGemini(
  tc: GoldenCase,
  generatedAnswer: string,
  judgeModels: string[]
): Promise<JudgeVerdict> {
  const ai = getGeminiClient();
  const isNoAnswer = tc.category === 'no_answer';
  const prompt = isNoAnswer
    ? `You are an impartial RAG evaluation judge.
Question: ${tc.query}
Expected behavior: The knowledge base does not contain this answer. The system MUST abstain or direct the parent to the school office without inventing facts.
Actual answer: ${generatedAnswer}

Respond with JSON only: {"passed": boolean, "score": number (0 to 1), "reason": "short explanation"}`
    : `You are an impartial RAG evaluation judge.
Question: ${tc.query}
Expected answer: ${tc.expected_answer}
Actual answer: ${generatedAnswer}

Does the actual answer accurately convey the key facts of the expected answer without contradicting it or inventing unapproved policies? Minor wording differences are acceptable.
Respond with JSON only: {"passed": boolean, "score": number (0 to 1), "reason": "short explanation"}`;

  let lastErr = 'Unknown error';
  for (const judgeModel of judgeModels.slice(0, 3)) {
    try {
      const res = await Promise.race([
        ai.models.generateContent({
          model: judgeModel,
          contents: prompt,
          config: {
            temperature: 0.0,
            responseMimeType: 'application/json',
          },
        }),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('Judge timeout (25s)')), 25000)),
      ]);
      const raw = (res.text || '').trim();
      const parsed = JSON.parse(raw);
      return {
        passed: Boolean(parsed.passed),
        score: typeof parsed.score === 'number' ? Number(parsed.score.toFixed(2)) : parsed.passed ? 1 : 0,
        reason: String(parsed.reason || ''),
        judgeModel,
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  return {
    passed: false,
    score: 0,
    reason: `Judge error: ${lastErr}`,
    judgeModel: judgeModels[0] || 'unknown',
  };
}

async function main() {
  const label = parseArg('--label', 'baseline')!;
  const outPath = parseArg('--out', path.join('tests', 'eval', 'results', `${label}.json`))!;
  const datasetPath = parseArg('--dataset', path.join('tests', 'eval', 'golden_dataset.jsonl'))!;
  const threshold = Number(parseArg('--threshold', String(AI_CONFIG.DEFAULT_RELEVANCE_THRESHOLD)));
  const useDiversity = parseArg('--diversity', 'true') !== 'false';
  const excludeSampleQuestions =
    parseArg('--exclude-sample-questions', String(AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS)) === 'true';
  const lexicalBoost = Number(parseArg('--lexical-boost', '0'));
  const skipJudge = process.argv.includes('--skip-judge');
  const candidateLimit = Number(parseArg('--candidate-limit', '10'));
  const delayMs = Number(parseArg('--delay-ms', '1500'));

  let gitCommit = 'unknown';
  try {
    gitCommit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    // ignore if git unavailable
  }

  const cases: GoldenCase[] = fs
    .readFileSync(datasetPath, 'utf8')
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => JSON.parse(l));

  const prisma = new PrismaClient();
  const models = skipJudge ? [] : await resolveVerifiedGenerativeModels();
  const judgeModel = models[0] || 'gemini-3.5-flash-lite';
  console.log(
    `Starting ${label} evaluation (${cases.length} cases, threshold=${threshold}, diversity=${useDiversity}, excludeSampleQuestions=${excludeSampleQuestions}, lexicalBoost=${lexicalBoost}, judgeModel=${judgeModel})`
  );

  const results: Array<Record<string, unknown>> = [];
  let answerableCount = 0;
  let r1Hits = 0;
  let r3Hits = 0;
  let r5Hits = 0;

  const byCatRecall: Record<string, { total: number; r1: number; r3: number; r5: number }> = {};
  const top1DistancesAll: number[] = [];
  const top1DistancesAnswerable: number[] = [];
  const top1DistancesNoAnswer: number[] = [];

  let noAnswerTotal = 0;
  let noAnswerAbstained = 0;
  let judgeTotal = 0;
  let judgePassed = 0;
  let judgeScoreSum = 0;

  try {
    for (let idx = 0; idx < cases.length; idx++) {
      const tc = cases[idx];
      if (idx > 0 && delayMs > 0) {
        await sleep(delayMs);
      }
      const qVec = await withTimeout(
        embedText(tc.query, { outputDimensionality: 768 }),
        20000,
        `embedText(${tc.id})`
      );
      const vecStr = `[${qVec.join(',')}]`;

      const rawCandidates = (await prisma.$queryRaw`
        SELECT
          p.id,
          p."infoId",
          i.title AS "docTitle",
          p.heading,
          p.content,
          p."orderIndex",
          LEFT(p."contentHash", 12) AS "hash12",
          (p.embedding <=> ${vecStr}::vector)::float AS distance,
          (1 - (p.embedding <=> ${vecStr}::vector))::float AS similarity
        FROM approved_school_info_passages p
        JOIN approved_school_info i ON p."infoId" = i.id
        WHERE i."isActive" = true
          AND p.embedding IS NOT NULL
          AND (NOT ${excludeSampleQuestions} OR COALESCE(p.heading, '') <> 'Sample Parent Questions')
        ORDER BY p.embedding <=> ${vecStr}::vector ASC
        LIMIT ${candidateLimit};
      `) as RawCandidate[];

      if (lexicalBoost > 0 && rawCandidates.length > 0) {
        const STOPWORDS = new Set([
          'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was',
          'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'new', 'now', 'see',
          'two', 'way', 'who', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'what',
          'when', 'where', 'which', 'why', 'with', 'does', 'from', 'have', 'this', 'that',
          'they', 'will', 'your', 'into', 'about', 'there', 'their', 'would', 'could', 'should',
        ]);
        const qTokens = Array.from(
          new Set(
            tc.query
              .toLowerCase()
              .split(/[^a-z0-9]+/)
              .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
          )
        );
        if (qTokens.length > 0) {
          rawCandidates.sort((a, b) => {
            const textA = `${a.docTitle} ${a.heading ?? ''} ${a.content}`.toLowerCase();
            const textB = `${b.docTitle} ${b.heading ?? ''} ${b.content}`.toLowerCase();
            const overlapA = qTokens.filter((t) => textA.includes(t)).length / qTokens.length;
            const overlapB = qTokens.filter((t) => textB.includes(t)).length / qTokens.length;
            const scoreA = a.similarity + lexicalBoost * overlapA;
            const scoreB = b.similarity + lexicalBoost * overlapB;
            return scoreB - scoreA;
          });
        }
      }

      const top1Dist = rawCandidates[0]?.distance ?? 1;
      top1DistancesAll.push(top1Dist);

      const aboveThreshold = rawCandidates.filter((c) => c.similarity >= threshold);
      const contextCandidates = useDiversity
        ? applyDiversitySelection(aboveThreshold, 3)
        : aboveThreshold.slice(0, 3);

      const formattedContext = contextCandidates.map((c) => {
        const tag = c.heading && c.heading !== c.docTitle ? `${c.docTitle} > ${c.heading}` : c.docTitle;
        return `[${tag}]\n${c.content}`;
      });

      let hitR1 = false;
      let hitR3 = false;
      let hitR5 = false;

      if (tc.category !== 'no_answer') {
        answerableCount++;
        top1DistancesAnswerable.push(top1Dist);
        const expectedHashes = new Set(tc.relevant_chunk_hashes);
        const rankedHashes = rawCandidates.map((c) => c.hash12);
        hitR1 = rankedHashes.slice(0, 1).some((h) => expectedHashes.has(h));
        hitR3 = rankedHashes.slice(0, 3).some((h) => expectedHashes.has(h));
        hitR5 = rankedHashes.slice(0, 5).some((h) => expectedHashes.has(h));
        if (hitR1) r1Hits++;
        if (hitR3) r3Hits++;
        if (hitR5) r5Hits++;

        if (!byCatRecall[tc.category]) {
          byCatRecall[tc.category] = { total: 0, r1: 0, r3: 0, r5: 0 };
        }
        byCatRecall[tc.category].total++;
        if (hitR1) byCatRecall[tc.category].r1++;
        if (hitR3) byCatRecall[tc.category].r3++;
        if (hitR5) byCatRecall[tc.category].r5++;
      } else {
        noAnswerTotal++;
        top1DistancesNoAnswer.push(top1Dist);
      }

      let generatedAnswer: string = ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK;
      let isFallback = formattedContext.length === 0;
      let modelUsed: string | null = null;

      if (!isFallback && !skipJudge) {
        try {
          const gen = await withTimeout(
            generateGroundedAnswer({
              question: tc.query,
              passages: formattedContext,
              history: [],
            }),
            25000,
            `generateGroundedAnswer(${tc.id})`
          );
          generatedAnswer = gen.answer;
          modelUsed = gen.modelUsed;
          if (generatedAnswer.includes("couldn't find an approved answer")) {
            isFallback = true;
          }
        } catch (genErr) {
          generatedAnswer = `[Generation error: ${genErr instanceof Error ? genErr.message : String(genErr)}]`;
        }
      }

      if (tc.category === 'no_answer' && isFallback) {
        noAnswerAbstained++;
      }

      let judge: JudgeVerdict | null = null;
      if (!skipJudge) {
        judge = await judgeAnswerWithGemini(tc, generatedAnswer, models);
        judgeTotal++;
        if (judge.passed) judgePassed++;
        judgeScoreSum += judge.score;
      }

      console.log(
        `[${results.length + 1}/${cases.length}] ${tc.id} (${tc.category}) R1=${hitR1} R3=${hitR3} R5=${hitR5} sim=${(rawCandidates[0]?.similarity ?? 0).toFixed(3)} judge=${judge ? judge.passed : 'skipped'}`
      );
      results.push({
        id: tc.id,
        category: tc.category,
        query: tc.query,
        expectedHashes: tc.relevant_chunk_hashes,
        hitR1,
        hitR3,
        hitR5,
        top1Distance: Number(top1Dist.toFixed(4)),
        top1Similarity: Number((rawCandidates[0]?.similarity ?? 0).toFixed(4)),
        top5Hits: rawCandidates.slice(0, 5).map((c) => ({
          docTitle: c.docTitle,
          heading: c.heading,
          orderIndex: c.orderIndex,
          hash12: c.hash12,
          distance: Number(c.distance.toFixed(4)),
          similarity: Number(c.similarity.toFixed(4)),
        })),
        contextCount: formattedContext.length,
        isFallback,
        modelUsed,
        generatedAnswer,
        judge,
      });
    }
  } finally {
    await prisma.$disconnect();
  }

  const summary = {
    label,
    gitCommit,
    timestamp: new Date().toISOString(),
    config: {
      datasetPath,
      threshold,
      useDiversity,
      excludeSampleQuestions,
      lexicalBoost,
      candidateLimit,
      skipJudge,
      embeddingModel: 'gemini-embedding-001',
      outputDimensionality: 768,
    },
    counts: {
      totalCases: cases.length,
      answerableCases: answerableCount,
      noAnswerCases: noAnswerTotal,
    },
    retrieval: {
      recallAt1: Number((r1Hits / answerableCount).toFixed(4)),
      recallAt3: Number((r3Hits / answerableCount).toFixed(4)),
      recallAt5: Number((r5Hits / answerableCount).toFixed(4)),
      hitsAt1: r1Hits,
      hitsAt3: r3Hits,
      hitsAt5: r5Hits,
      byCategory: Object.fromEntries(
        Object.entries(byCatRecall).map(([cat, s]) => [
          cat,
          {
            total: s.total,
            recallAt1: Number((s.r1 / s.total).toFixed(4)),
            recallAt3: Number((s.r3 / s.total).toFixed(4)),
            recallAt5: Number((s.r5 / s.total).toFixed(4)),
          },
        ])
      ),
    },
    distanceDistribution: {
      all: summarizeDistances(top1DistancesAll),
      answerable: summarizeDistances(top1DistancesAnswerable),
      noAnswer: summarizeDistances(top1DistancesNoAnswer),
    },
    abstention: {
      noAnswerTotal,
      noAnswerAbstained,
      abstentionRate: noAnswerTotal > 0 ? Number((noAnswerAbstained / noAnswerTotal).toFixed(4)) : 0,
    },
    generationJudge: skipJudge
      ? null
      : {
          judgeModel,
          evaluated: judgeTotal,
          passed: judgePassed,
          passRate: judgeTotal > 0 ? Number((judgePassed / judgeTotal).toFixed(4)) : 0,
          meanScore: judgeTotal > 0 ? Number((judgeScoreSum / judgeTotal).toFixed(4)) : 0,
        },
    cases: results,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(summary, null, 2), 'utf8');

  console.log(`Saved ${label} evaluation to ${outPath}`);
  console.log(
    JSON.stringify(
      {
        retrieval: summary.retrieval,
        distanceDistribution: summary.distanceDistribution,
        abstention: summary.abstention,
        generationJudge: summary.generationJudge,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('Benchmark error:', err);
  process.exitCode = 1;
});
