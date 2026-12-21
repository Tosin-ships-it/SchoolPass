import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  chunkApprovedInfo,
  estimateTokenCount,
  computePassageHash,
  formatPassageContext,
  isLikelyCsv,
} from '../../src/lib/ai/chunker.ts';

test('Chunker - estimateTokenCount accuracy and boundary handling', () => {
  assert.equal(estimateTokenCount(''), 0, 'Empty string should have 0 tokens');
  assert.equal(estimateTokenCount('   '), 0, 'Whitespace-only string should have 0 tokens');
  const singleWordTokens = estimateTokenCount('SchoolPass');
  assert.ok(singleWordTokens >= 1 && singleWordTokens <= 3, 'Single word has reasonable subword count');

  const text = 'Cedar Grove Academy is an independent school committed to excellence.';
  const tokens = estimateTokenCount(text);
  assert.ok(tokens >= 10 && tokens <= 20, `Expected 10-20 tokens, got ${tokens}`);
});

test('Chunker - Short focused documents remain single passages', () => {
  const shortDoc = `# Uniform Policy

**Document type:** Uniform policy

## Regular uniform
Pupils wear navy blue blazers with grey trousers or skirts. White shirts are mandatory on Mondays.`;

  const chunks = chunkApprovedInfo('Uniform Policy', shortDoc, { targetTokens: 450 });
  assert.equal(chunks.length, 1, 'Short focused document must remain a single passage');
  assert.equal(chunks[0].orderIndex, 0);
  assert.ok(chunks[0].content.includes('navy blue blazers'));
  assert.ok(chunks[0].tokenCount > 0);
});

test('Chunker - Heading and paragraph structure preservation', () => {
  const doc = `# School Rules

## Expected conduct
Students must arrive promptly and treat all community members with courtesy.

## Prohibited items
Mobile phones and unauthorized electronic devices are strictly prohibited during school hours.`;

  const chunks = chunkApprovedInfo('School Rules', doc, { targetTokens: 450 });
  assert.equal(chunks.length, 1);
  assert.ok(chunks[0].content.includes('## Expected conduct'));
  assert.ok(chunks[0].content.includes('## Prohibited items'));
});

test('Chunker - FAQ question-and-answer integrity', () => {
  const faqDoc = `# Frequently Asked Questions

## What time does the school gate open?
The school gate opens at 6:30 a.m. each morning.

## What time do lessons begin?
Lessons begin promptly at 8:00 a.m. following assembly.

## How do I register on SchoolPass?
Create a parent account, verify your email address, and link your child using their Student Number.`;

  const chunks = chunkApprovedInfo('Frequently Asked Questions', faqDoc, { targetTokens: 200 });
  assert.ok(chunks.length >= 1, 'FAQ should be split into discrete passages');

  for (const chunk of chunks) {
    // Verify no question is severed from its answer
    const questions = chunk.content.match(/##\s+([^?\n]+\?)/g) || [];
    for (const q of questions) {
      const qIndex = chunk.content.indexOf(q);
      const afterQ = chunk.content.slice(qIndex + q.length).trim();
      assert.ok(afterQ.length > 0, `Question "${q}" must have an accompanying answer in the same chunk`);
    }
  }
});

test('Chunker - CSV tabular data and row integrity', () => {
  const csvContent = `Class,Tuition,DevelopmentLevy,PTALevy,TotalPerTerm
Nursery 1,120000.00,15000.00,5000.00,140000.00
Primary 1,150000.00,20000.00,5000.00,175000.00
JSS 1,180000.00,25000.00,5000.00,210000.00`;

  const chunks = chunkApprovedInfo('Sample Fee Schedule 2026/2027', csvContent, { targetTokens: 450 });
  assert.equal(chunks.length, 1, 'Compact CSV table should remain intact as a single passage');
  assert.ok(chunks[0].content.includes('Class,Tuition'));
  assert.ok(chunks[0].content.includes('Nursery 1'));
  assert.ok(chunks[0].content.includes('JSS 1'));
});

test('Chunker - Oversized CSV splits repeat header row on every chunk', () => {
  // Generate multi-row CSV that exceeds targetTokens
  const rows = ['Class,Tuition,Levy,Total'];
  for (let i = 1; i <= 30; i++) {
    rows.push(`Grade ${i},100000.00,10000.00,110000.00`);
  }
  const bigCsv = rows.join('\n');

  const chunks = chunkApprovedInfo('Large Fee Table', bigCsv, { targetTokens: 80, maxTokens: 120 });
  assert.ok(chunks.length > 1, 'Oversized CSV must split into multiple chunks');

  for (const chunk of chunks) {
    const lines = chunk.content.split('\n').filter(Boolean);
    assert.equal(lines[0], 'Class,Tuition,Levy,Total', 'Every CSV chunk must repeat the header row');
    assert.ok(lines.length > 1, 'Each CSV chunk must contain data rows');
  }
});

test('Chunker - Overlap behavior when splitting long text', () => {
  const longParagraph =
    'Sentence one introduces school admissions policy. ' +
    'Sentence two explains entrance exam requirements for secondary students. ' +
    'Sentence three covers the submission of birth certificates and previous transcripts. ' +
    'Sentence four details parent interview scheduling. ' +
    'Sentence five describes offer letters and acceptance fee timelines. ' +
    'Sentence six outlines orientation week for new students and guardians.';

  const chunks = chunkApprovedInfo('Long Policy', longParagraph, {
    targetTokens: 30,
    maxTokens: 45,
    overlapTokens: 25,
  });

  assert.ok(chunks.length > 1, 'Long text should split into multiple chunks');

  // Verify that subsequent chunks share some context from preceding chunk
  for (let i = 1; i < chunks.length; i++) {
    const prevWords = chunks[i - 1].content.split(/\s+/).slice(-8);
    const hasOverlap = prevWords.some((w) => chunks[i].content.includes(w));
    assert.ok(hasOverlap, `Chunk ${i} should overlap with chunk ${i - 1}`);
  }
});

test('Chunker - Avoids excessively small or trailing fragments', () => {
  const content = `# Policy
## Section 1
This is a standard section detailing admissions and registration procedures in full depth.

## Section 2
Contact front desk.`;

  const chunks = chunkApprovedInfo('Admissions', content, { targetTokens: 450, minTokens: 60 });
  assert.equal(chunks.length, 1, 'Small trailing section should be kept together with the document');
});

test('Chunker - Empty, malformed, and whitespace input', () => {
  assert.deepEqual(chunkApprovedInfo('Empty', ''), []);
  assert.deepEqual(chunkApprovedInfo('Whitespace', '   \n\t  '), []);
  assert.deepEqual(chunkApprovedInfo('Null content', null), []);

  const malformed = '###### ### ## \n\n ::: !!! &&& ???';
  const chunks = chunkApprovedInfo('Malformed', malformed);
  assert.ok(Array.isArray(chunks));
});

test('Chunker - Content hashing and formatting helpers', () => {
  const hash1 = computePassageHash('Fees', 'Tuition is N150,000');
  const hash2 = computePassageHash('Fees', 'Tuition is N150,000');
  const hash3 = computePassageHash('Fees', 'Tuition is N180,000');

  assert.equal(hash1, hash2, 'Identical content must produce identical hash');
  assert.notEqual(hash1, hash3, 'Changed content must produce different hash');

  const contextFormatted = formatPassageContext('Fees Policy', 'Tuition', 'Pay on time');
  assert.equal(contextFormatted, '[Fees Policy > Tuition]\nPay on time');
});

test('Chunker - Reliable CSV detection vs Markdown with commas (Regression)', () => {
  // Case 1: Markdown heading with multiple commas must NOT be detected as CSV
  const headingWithCommas = `# Fees Policy
## Discounts, instalments, and deadlines
Discounts and payment extensions require formal approval from the school office.`;
  assert.equal(isLikelyCsv(headingWithCommas), false, 'Markdown with comma-containing heading is NOT CSV');

  // Case 2: Markdown prose sentence with multiple commas must NOT be detected as CSV
  const proseWithCommas = `# Parent Registration
Create a parent account, verify your email address, and provide your child's official Student Number as required.`;
  assert.equal(isLikelyCsv(proseWithCommas), false, 'Markdown with comma-containing sentence is NOT CSV');

  // Case 3: Markdown with metadata block must NOT be detected as CSV
  const metadataBlock = `# Academic Calendar
**Document type:** School calendar
**Status:** Approved for 2026/2027
First term begins in September, continues through October, and concludes in December.`;
  assert.equal(isLikelyCsv(metadataBlock), false, 'Markdown with metadata block is NOT CSV');

  // Case 4: Actual CSV file content must be detected as CSV
  const realCsv = `academic_session,term,class,tuition_ngn,total_ngn
2026/2027,First Term,Nursery 1,85000,100000
2026/2027,First Term,Primary 1,95000,110000
2026/2027,First Term,Junior Secondary 1,125000,147500`;
  assert.equal(isLikelyCsv(realCsv), true, 'Real tabular CSV content must be detected as CSV');
});

test('Chunker - Fees and Payment Policy produces separate policy and privacy passages (Regression)', () => {
  const filePath = path.resolve('data/06_fees_and_payment_policy.md');
  const content = fs.readFileSync(filePath, 'utf8');

  // Chunk with default options (isCsv auto-detected)
  const chunks = chunkApprovedInfo('School Fees and Payment Policy', content);

  assert.equal(chunks.length, 2, 'Fees and Payment Policy must produce exactly 2 passages');

  // Chunk 0: Core policy sections
  assert.equal(chunks[0].orderIndex, 0);
  assert.ok(
    chunks[0].heading?.includes('General policy') &&
    chunks[0].heading?.includes('Sample payment methods') &&
    chunks[0].heading?.includes('Payment verification') &&
    chunks[0].heading?.includes('Discounts, instalments, and deadlines'),
    'Chunk 0 must have combined heading for policy sections'
  );
  assert.ok(chunks[0].content.includes('## General policy'));
  assert.ok(chunks[0].content.includes('## Discounts, instalments, and deadlines'));
  assert.ok(!chunks[0].content.includes('## Privacy boundary'), 'Chunk 0 must NOT contain Privacy boundary');
  assert.ok(!chunks[0].heading?.includes('Part 1'), 'Must not be treated as generic CSV Part 1');

  // Chunk 1: Privacy boundary section
  assert.equal(chunks[1].orderIndex, 1);
  assert.equal(chunks[1].heading, 'Privacy boundary', 'Chunk 1 heading must be Privacy boundary');
  assert.ok(chunks[1].content.includes('## Privacy boundary'));
  assert.ok(chunks[1].content.includes('How much does my child owe?'));
  assert.ok(!chunks[1].heading?.includes('Part 2'), 'Must not be treated as generic CSV Part 2');
});

test('Chunker - Frequently Asked Questions produces three thematic passages (Regression)', () => {
  const filePath = path.resolve('data/13_faq.md');
  const content = fs.readFileSync(filePath, 'utf8');

  // Chunk with default options (isCsv auto-detected)
  const chunks = chunkApprovedInfo('Frequently Asked Questions', content);

  assert.equal(chunks.length, 3, 'FAQ must produce exactly 3 thematic passages');

  // Chunk 0: Hours, calendar dates, and registration
  assert.equal(chunks[0].orderIndex, 0);
  assert.ok(chunks[0].content.includes('What time does school start?'));
  assert.ok(chunks[0].content.includes('What time does the school gate open?'));
  assert.ok(chunks[0].content.includes('What time does school close?'));
  assert.ok(chunks[0].content.includes('When does the 2026/2027 first term end?'));
  assert.ok(chunks[0].content.includes('How do I register on SchoolPass?'));
  assert.ok(!chunks[0].heading?.includes('Part 1'), 'Must use question breadcrumbs, not CSV Part 1');

  // Chunk 1: Student Number and privacy boundaries
  assert.equal(chunks[1].orderIndex, 1);
  assert.ok(chunks[1].content.includes('What is a Student Number?'));
  assert.ok(chunks[1].content.includes('Does email verification automatically give me access'));
  assert.ok(chunks[1].content.includes('How do I check my child\'s fee balance?'));
  assert.ok(chunks[1].content.includes('Can the AI assistant tell me whether my child arrived'));

  // Chunk 2: Payment issues and office support
  assert.equal(chunks[2].orderIndex, 2);
  assert.ok(chunks[2].content.includes('What if I have a payment problem?'));
  assert.ok(chunks[2].content.includes('What email can I use to test the Help modal?'));
});

test('Chunker - Actual CSV file produces valid tabular chunk (Regression)', () => {
  const filePath = path.resolve('data/14_sample_fee_schedule.csv');
  const content = fs.readFileSync(filePath, 'utf8');

  // Auto-detection should identify this file as CSV
  assert.equal(isLikelyCsv(content), true, 'Sample fee schedule must be recognized as CSV');

  const chunks = chunkApprovedInfo('Sample Fee Schedule 2026/2027', content);
  assert.equal(chunks.length, 1, 'Sample Fee Schedule should fit in 1 CSV passage');
  assert.equal(chunks[0].orderIndex, 0);
  assert.ok(chunks[0].content.includes('academic_session,term,class,tuition_ngn'));
  assert.ok(chunks[0].content.includes('Junior Secondary 1'));
});

test('Chunker - 32 approved knowledge cards produce exactly 49 expected passages (Regression)', () => {
  const dataDir = path.resolve('data');
  const approvedCards = fs
    .readdirSync(dataDir)
    .filter((f) => /^card_\d{2}_.*\.md$/.test(f))
    .sort();

  assert.equal(approvedCards.length, 32, 'Must have exactly 32 approved knowledge base cards');

  let totalPassages = 0;
  const seenHashes = new Set();

  for (const filename of approvedCards) {
    const fullPath = path.join(dataDir, filename);
    const content = fs.readFileSync(fullPath, 'utf8');
    const match = content.match(/^#\s+(.+)$/m);
    const title = match ? match[1].trim() : filename;

    const chunks = chunkApprovedInfo(title, content);
    assert.ok(chunks.length >= 1, `Card ${filename} must produce at least 1 passage`);
    for (let i = 0; i < chunks.length; i++) {
      assert.equal(chunks[i].orderIndex, i, `${filename} passage ${i} orderIndex mismatch`);
      assert.ok(chunks[i].content.trim().length > 0, `${filename} passage ${i} must be non-empty`);
      assert.match(chunks[i].contentHash, /^[a-f0-9]{64}$/, `${filename} passage ${i} must have SHA-256 hash`);
      assert.ok(!seenHashes.has(chunks[i].contentHash), `Duplicate passage hash in ${filename}`);
      seenHashes.add(chunks[i].contentHash);
    }
    totalPassages += chunks.length;
  }

  assert.equal(totalPassages, 49, `Expected exactly 49 passages across 32 approved cards, got ${totalPassages}`);
});

test('Chunker - Legacy 14 data cards produce exactly 17 expected passages (Regression)', () => {
  const dataDir = path.resolve('data');
  const files = fs
    .readdirSync(dataDir)
    .filter((f) => /^\d{2}_.*\.(md|csv)$/.test(f))
    .sort();

  assert.equal(files.length, 14, 'Must have exactly 14 legacy knowledge base cards');

  let totalPassages = 0;
  const breakdown = [];

  for (const filename of files) {
    const fullPath = path.join(dataDir, filename);
    const content = fs.readFileSync(fullPath, 'utf8');

    let title = filename;
    if (filename.endsWith('.csv')) {
      title = 'Sample Fee Schedule 2026/2027';
    } else {
      const match = content.match(/^#\s+(.+)$/m);
      if (match) title = match[1].trim();
    }

    // Default options without passing isCsv explicitly
    const chunks = chunkApprovedInfo(title, content);
    totalPassages += chunks.length;
    breakdown.push({ filename, title, chunks: chunks.length });
  }

  assert.equal(totalPassages, 17, `Expected exactly 17 passages across 14 cards, got ${totalPassages}`);

  const feeCard = breakdown.find((b) => b.filename.includes('fees_and_payment_policy'));
  assert.equal(feeCard?.chunks, 2, 'Fees policy card must have 2 passages');

  const faqCard = breakdown.find((b) => b.filename.includes('faq'));
  assert.equal(faqCard?.chunks, 3, 'FAQ card must have 3 passages');

  const otherCards = breakdown.filter(
    (b) => !b.filename.includes('fees_and_payment_policy') && !b.filename.includes('faq')
  );
  for (const card of otherCards) {
    assert.equal(card.chunks, 1, `Card ${card.filename} must produce exactly 1 passage`);
  }
});
