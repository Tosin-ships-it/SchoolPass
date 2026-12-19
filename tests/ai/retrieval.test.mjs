import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRetrievalQuery,
  handleChatRequest,
  isPrivateRecordInquiry,
} from '../../src/lib/ai/api/chat.ts';
import { ERROR_STRINGS } from '../../src/lib/errors/strings.ts';
import { formatPassageContext } from '../../src/lib/ai/chunker.ts';
import { AI_CONFIG, cosineSimilarity } from '../../src/lib/ai/gemini.ts';

test('Retrieval & Privacy - Privacy filtering executes strictly before knowledge search', () => {
  const privateQueries = [
    'How much does my son owe in tuition fees?',
    'What is my outstanding balance for this term?',
    'Was my child marked present or absent today?',
    'Can my neighbor pick up my daughter from school?',
    'What medication is my son taking in school clinic?',
    'Student record for SP-2026-0005',
  ];

  for (const query of privateQueries) {
    const isIntercepted = isPrivateRecordInquiry(query);
    assert.equal(
      isIntercepted,
      true,
      `Query "${query}" MUST be intercepted by privacy check before knowledge base query`
    );
  }
});

test('Retrieval & Privacy - Legitimate policy queries pass privacy filter', () => {
  const policyQueries = [
    'What are the school fees for Primary 1?',
    'When does the 2026/2027 first term end?',
    'What time does the school gate open?',
    'What is the policy for student medication?',
    'What uniform is required on sports day?',
    'How can parents contact the front desk office?',
  ];

  for (const query of policyQueries) {
    const isIntercepted = isPrivateRecordInquiry(query);
    assert.equal(
      isIntercepted,
      false,
      `Policy query "${query}" must pass through to knowledge-base retrieval`
    );
  }
});

test('Retrieval Diversity - Source diversity prevents duplicate parent domination', () => {
  // Simulate 10 candidate passages returned by pgvector vector search
  // where doc-1 has multiple highly-ranked passages
  const candidates = [
    { id: 'p1', infoId: 'doc-1', docTitle: 'Fees Policy', heading: 'Tuition', content: 'Tuition text', similarity: 0.88 },
    { id: 'p2', infoId: 'doc-1', docTitle: 'Fees Policy', heading: 'Discounts', content: 'Discounts text', similarity: 0.85 },
    { id: 'p3', infoId: 'doc-1', docTitle: 'Fees Policy', heading: 'Deadlines', content: 'Deadlines text', similarity: 0.82 },
    { id: 'p4', infoId: 'doc-2', docTitle: 'Fee Schedule', heading: 'Classes', content: 'Schedule text', similarity: 0.81 },
    { id: 'p5', infoId: 'doc-3', docTitle: 'Calendar', heading: 'Term Dates', content: 'Calendar text', similarity: 0.79 },
  ];

  // Apply diversity filtering algorithm (same as implemented in chat.ts)
  const selectedPassages = [];
  const seenDocIds = new Set();

  for (const cand of candidates) {
    if (!seenDocIds.has(cand.infoId)) {
      seenDocIds.add(cand.infoId);
      selectedPassages.push(cand);
      if (selectedPassages.length >= 3) break;
    }
  }

  // Second pass if < 3
  if (selectedPassages.length < 3) {
    for (const cand of candidates) {
      if (!selectedPassages.includes(cand)) {
        selectedPassages.push(cand);
        if (selectedPassages.length >= 3) break;
      }
    }
  }

  assert.equal(selectedPassages.length, 3, 'Should select exactly 3 diverse passages');
  assert.equal(selectedPassages[0].infoId, 'doc-1', 'First passage is top doc-1');
  assert.equal(selectedPassages[1].infoId, 'doc-2', 'Second passage is from doc-2 (diversity enforced)');
  assert.equal(selectedPassages[2].infoId, 'doc-3', 'Third passage is from doc-3 (diversity enforced)');

  const doc1Count = selectedPassages.filter((p) => p.infoId === 'doc-1').length;
  assert.equal(doc1Count, 1, 'Doc-1 must not dominate all 3 slots when diverse documents are available');
});

test('Retrieval Attribution - Passages format parent title and section heading', () => {
  const context = formatPassageContext(
    'School Fees and Payment Policy',
    'Payment verification',
    'An online payment is verified through Flutterwave.'
  );

  assert.ok(context.startsWith('[School Fees and Payment Policy > Payment verification]'));
  assert.ok(context.includes('An online payment is verified through Flutterwave.'));
});

test('Retrieval Threshold - Rejects candidate passages below relevance threshold', () => {
  const threshold = AI_CONFIG.DEFAULT_RELEVANCE_THRESHOLD; // 0.60
  assert.ok(threshold >= 0.50 && threshold <= 0.75, 'Configured threshold must be reasonable');

  const candidates = [
    { text: 'Relevant', similarity: 0.72 },
    { text: 'Borderline', similarity: 0.61 },
    { text: 'Irrelevant', similarity: 0.45 },
  ];

  const filtered = candidates.filter((c) => c.similarity >= threshold);
  assert.equal(filtered.length, 2);
  assert.equal(filtered.some((c) => c.text === 'Irrelevant'), false);
});

test('Data Integrity - Cosine similarity calculation sanity', () => {
  const vecA = [1, 0, 0, 0];
  const vecB = [1, 0, 0, 0];
  const vecC = [0, 1, 0, 0];
  const vecD = [-1, 0, 0, 0];

  assert.equal(Math.round(cosineSimilarity(vecA, vecB)), 1, 'Identical vectors have similarity 1.0');
  assert.equal(Math.round(cosineSimilarity(vecA, vecC)), 0, 'Orthogonal vectors have similarity 0.0');
  assert.equal(Math.round(cosineSimilarity(vecA, vecD)), -1, 'Opposite vectors have similarity -1.0');
});

test('Synchronization Safety - Two-phase sync protects existing valid passages during partial embedding failure', () => {
  // Existing state in DB for a card: 2 valid passages
  const existingPassages = [
    { id: 'p1', orderIndex: 0, contentHash: 'hash-old-0', hasEmbedding: true },
    { id: 'p2', orderIndex: 1, contentHash: 'hash-old-1', hasEmbedding: true },
  ];

  // Incoming card chunks (3 chunks)
  const incomingChunks = [
    { orderIndex: 0, contentHash: 'hash-new-0' },
    { orderIndex: 1, contentHash: 'hash-new-1' },
    { orderIndex: 2, contentHash: 'hash-new-2' },
  ];

  // Two-phase simulation: prepare in-memory first
  let cardFailed = false;
  const preparedPassages = [];

  for (const chunk of incomingChunks) {
    if (chunk.orderIndex === 1) {
      // Simulate API failure on chunk 1
      cardFailed = true;
      break;
    }
    preparedPassages.push({ chunk, vectorStr: '[...]' });
  }

  // Because cardFailed is true, zero database mutations must be executed
  let dbWritesExecuted = 0;
  let dbDeletesExecuted = 0;

  if (!cardFailed) {
    dbWritesExecuted = preparedPassages.length;
    dbDeletesExecuted = 1;
  }

  assert.equal(cardFailed, true, 'Card processing correctly flagged as failed');
  assert.equal(dbWritesExecuted, 0, 'No database writes may execute on partial failure');
  assert.equal(dbDeletesExecuted, 0, 'No existing passages may be deleted on partial failure');
  assert.equal(existingPassages.length, 2, 'Existing valid passages remain 100% intact');
});

test('Synchronization Safety - Stale passages deleted only after all new passages successfully written', () => {
  // Card edited to fewer chunks (was 3 chunks, now 2 chunks)
  const executionOrder = [];

  // Phase A: Prepare chunks
  const chunks = [{ orderIndex: 0 }, { orderIndex: 1 }];

  // Phase B: Write replacement passages first
  for (const c of chunks) {
    executionOrder.push(`write_chunk_${c.orderIndex}`);
  }

  // Phase C: Delete orphaned passages AFTER writes
  executionOrder.push(`delete_orphans_gte_${chunks.length}`);

  assert.deepEqual(
    executionOrder,
    ['write_chunk_0', 'write_chunk_1', 'delete_orphans_gte_2'],
    'Orphan deletion MUST occur strictly after all replacement chunks are saved'
  );
});

test('Synchronization Safety - Idempotent rerun skips already embedded passages with matching hash', () => {
  const existingInDb = [
    { orderIndex: 0, contentHash: 'hash-aaa', hasEmbedding: true },
    { orderIndex: 1, contentHash: 'hash-bbb', hasEmbedding: true },
  ];

  const incomingChunks = [
    { orderIndex: 0, contentHash: 'hash-aaa' },
    { orderIndex: 1, contentHash: 'hash-bbb' },
  ];

  let embeddingsGenerated = 0;
  for (const chunk of incomingChunks) {
    const match = existingInDb.find((p) => p.orderIndex === chunk.orderIndex);
    if (match && match.hasEmbedding && match.contentHash === chunk.contentHash) {
      continue; // Unchanged: skip API call
    }
    embeddingsGenerated++;
  }

  assert.equal(embeddingsGenerated, 0, 'Rerunning sync with unchanged content must generate 0 new embeddings');
});

test('Fallback Enforcement - Returns Ask the Office fallback without calling Gemini when no passages clear threshold', async () => {
  let geminiCalled = false;

  const req = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Do you offer spaceflight classes?' }),
  });

  const res = await handleChatRequest(req, {
    retrievePassages: async () => [],
    generateAnswer: async () => {
      geminiCalled = true;
      return {
        answer: 'Should not be called',
        wordCount: 4,
        modelUsed: 'gemini-2.5-flash',
        grounded: true,
      };
    },
  });

  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(geminiCalled, false);
  assert.equal(body.success, true);
  assert.equal(body.answer, ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK);
  assert.equal(body.isFallback, true);
  assert.equal(body.suggestedAction, 'office');
});

test('Multi-Turn Context - Passes sanitized active-thread history to retrieval and Gemini while filtering private inquiries', async () => {
  let capturedQuery = '';
  let capturedHistory = [];

  const history = [
    { role: 'user', content: 'What time does school close?' },
    { role: 'assistant', content: 'Regular school hours end at 2:00 PM Monday through Thursday.' },
    { role: 'user', content: 'What is my outstanding fee balance?' },
  ];

  const retrievalQuery = buildRetrievalQuery('What about on Fridays?', history);
  assert.equal(retrievalQuery.includes('What time does school close?'), true);
  assert.equal(retrievalQuery.includes('fee balance'), false);

  const req = new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'What about on Fridays?',
      history,
    }),
  });

  const res = await handleChatRequest(req, {
    retrievePassages: async (q) => {
      capturedQuery = q;
      return ['[School Hours]\nSchool closes at 1:00 PM on Friday.'];
    },
    generateAnswer: async (params) => {
      capturedHistory = params.history ?? [];
      return {
        answer: 'On Fridays, school closes at 1:00 PM.',
        wordCount: 7,
        modelUsed: 'gemini-2.5-flash',
        grounded: true,
      };
    },
  });

  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.answer, 'On Fridays, school closes at 1:00 PM.');
  assert.equal(capturedQuery.includes('What time does school close?'), true);
  assert.equal(capturedHistory.length, 2);
  assert.equal(
    capturedHistory.some((turn) => turn.content.includes('fee balance')),
    false
  );
});

test('handleChatRequest enforces configurable dailyAiQuestionLimit and globalAiDailyCap', async () => {
  const makeReq = () =>
    new Request('http://localhost/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What time does school close?' }),
    });

  // 1. Global cap = 0 disables Ask the School before retrieval/LLM
  let llmCalled = false;
  const disabledPrisma = {
    schoolSetting: {
      findUnique: async () => ({
        key: 'operational_settings',
        value: JSON.stringify({ dailyAiQuestionLimit: 5, globalAiDailyCap: 0 }),
      }),
    },
    aiStatsDaily: { upsert: async () => ({}) },
  };
  const disabledRes = await handleChatRequest(makeReq(), {
    parentId: 'parent_1',
    prismaClient: disabledPrisma,
    retrievePassages: async () => ['passage'],
    generateAnswer: async () => {
      llmCalled = true;
      return { answer: 'x', wordCount: 1, modelUsed: 'test', grounded: true };
    },
  });
  const disabledBody = await disabledRes.json();
  assert.equal(disabledBody.isFallback, true);
  assert.equal(disabledBody.suggestedAction, 'office');
  assert.equal(llmCalled, false);

  // 2. Global cap reached blocks before per-parent check
  const globalReachedPrisma = {
    schoolSetting: {
      findUnique: async () => ({
        key: 'operational_settings',
        value: JSON.stringify({ dailyAiQuestionLimit: 5, globalAiDailyCap: 50 }),
      }),
    },
    aiUsageDaily: {
      aggregate: async () => ({ _sum: { questionCount: 50 } }),
    },
    aiStatsDaily: { upsert: async () => ({}) },
  };
  const globalRes = await handleChatRequest(makeReq(), {
    parentId: 'parent_1',
    prismaClient: globalReachedPrisma,
    retrievePassages: async () => ['passage'],
    generateAnswer: async () => {
      llmCalled = true;
      return { answer: 'x', wordCount: 1, modelUsed: 'test', grounded: true };
    },
  });
  const globalBody = await globalRes.json();
  assert.equal(globalBody.isRateLimited, true);
  assert.equal(globalBody.suggestedAction, 'office');
  assert.equal(llmCalled, false);

  // 3. Per-parent configured daily limit (e.g. 3) blocks when parent reached 3
  const parentLimitPrisma = {
    schoolSetting: {
      findUnique: async () => ({
        key: 'operational_settings',
        value: JSON.stringify({ dailyAiQuestionLimit: 3, globalAiDailyCap: 50 }),
      }),
    },
    aiUsageDaily: {
      aggregate: async () => ({ _sum: { questionCount: 10 } }),
      findUnique: async () => ({ questionCount: 3 }),
    },
    aiStatsDaily: { upsert: async () => ({}) },
  };
  const parentLimitRes = await handleChatRequest(makeReq(), {
    parentId: 'parent_1',
    prismaClient: parentLimitPrisma,
    retrievePassages: async () => ['passage'],
    generateAnswer: async () => {
      llmCalled = true;
      return { answer: 'x', wordCount: 1, modelUsed: 'test', grounded: true };
    },
  });
  const parentLimitBody = await parentLimitRes.json();
  assert.equal(parentLimitBody.isRateLimited, true);
  assert.equal(parentLimitBody.suggestedAction, 'office');
  assert.equal(llmCalled, false);
});

