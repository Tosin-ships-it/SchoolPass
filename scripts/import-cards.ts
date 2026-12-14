import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { chunkApprovedInfo } from '../src/lib/ai/chunker.ts';

// Use createRequire to ensure robust module resolution across module formats
const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');
const { GoogleGenAI } = require('@google/genai');

/**
 * Generates a 768-dimensional embedding vector for an approved card using Gemini.
 */
async function generateCardEmbedding(title: string, content: string): Promise<number[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  const text = `${title.trim()}\n${content.trim()}`;

  const res = await ai.models.embedContent({
    model: 'gemini-embedding-001',
    contents: text,
    config: {
      outputDimensionality: 768,
    },
  });

  const values = res.embeddings?.[0]?.values;
  if (!values || !Array.isArray(values) || values.length !== 768) {
    throw new Error(`Expected 768 embedding dimensions, received ${values?.length ?? 0}`);
  }
  return values;
}

/**
 * Generates a 768-dimensional embedding vector for an approved passage using Gemini.
 */
async function generatePassageEmbedding(
  docTitle: string,
  heading: string | null,
  content: string
): Promise<number[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  const cleanTitle = docTitle.trim();
  const cleanContent = content.trim();
  const textToEmbed =
    heading && heading.trim() && heading.trim() !== cleanTitle
      ? `[${cleanTitle} > ${heading.trim()}]\n${cleanContent}`
      : `[${cleanTitle}]\n${cleanContent}`;

  const res = await ai.models.embedContent({
    model: 'gemini-embedding-001',
    contents: textToEmbed,
    config: {
      outputDimensionality: 768,
    },
  });

  const values = res.embeddings?.[0]?.values;
  if (!values || !Array.isArray(values) || values.length !== 768) {
    throw new Error(`Expected 768 embedding dimensions, received ${values?.length ?? 0}`);
  }
  return values;
}

export interface ParsedCard {
  filename: string;
  filepath: string;
  title: string;
  category: string;
  content: string;
  charCount: number;
  wordCount: number;
  isCsv: boolean;
}

export type ActionClassification = 'CREATE' | 'UNCHANGED' | 'CONFLICT' | 'DUPLICATE';

export interface CardEvaluation {
  card: ParsedCard;
  classification: ActionClassification;
  reason: string;
  matchedRecordId?: string;
  matchedVersion?: number;
  matchedIsActive?: boolean;
}

/**
 * Normalizes text for deterministic comparisons (lowercased, collapsed whitespace, normalized dashes).
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212]/g, '-') // normalize unicode dashes
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes document content for content-equality checks (normalizing line breaks and trailing spaces).
 */
export function normalizeContent(content: string): string {
  return content
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

/**
 * Sanitizes connection strings to prevent credential exposure in logs.
 */
export function sanitizeDatabaseUrl(url?: string): string {
  if (!url) return 'Not configured';
  try {
    const parsed = new URL(url);
    parsed.password = '***';
    if (parsed.username) parsed.username = '***';
    return parsed.toString();
  } catch {
    return 'Configured (masked)';
  }
}

/**
 * Parses a single Markdown data card file.
 */
export function parseMarkdownCard(filename: string, filepath: string): ParsedCard {
  const raw = fs.readFileSync(filepath, 'utf8');
  const normalized = normalizeContent(raw);

  // Extract primary heading (# Title)
  const titleMatch = raw.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : filename.replace(/\.md$/i, '').replace(/^[0-9]+_/, '').replace(/_/g, ' ');

  // Extract document type / category (**Document type:** ...)
  const categoryMatch = raw.match(/\*\*Document type:\*\*\s*(.+)$/im);
  const category = categoryMatch ? categoryMatch[1].trim() : 'General school information';

  const wordCount = normalized.split(/\s+/).filter(Boolean).length;

  return {
    filename,
    filepath,
    title,
    category,
    content: raw,
    charCount: raw.length,
    wordCount,
    isCsv: false,
  };
}

/**
 * Parses a single CSV data card file.
 */
export function parseCsvCard(filename: string, filepath: string): ParsedCard {
  const raw = fs.readFileSync(filepath, 'utf8');
  const normalized = normalizeContent(raw);
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;

  return {
    filename,
    filepath,
    title: 'Sample Fee Schedule 2026/2027',
    category: 'Sample fee schedule',
    content: raw,
    charCount: raw.length,
    wordCount,
    isCsv: true,
  };
}

/**
 * Reads and parses all data cards from the target data directory.
 */
export function loadAllDataCards(dataDir: string): ParsedCard[] {
  if (!fs.existsSync(dataDir)) {
    throw new Error(`Data directory not found at: ${dataDir}`);
  }

  const files = fs.readdirSync(dataDir).filter((f) => f.endsWith('.md') || f.endsWith('.csv')).sort();

  return files.map((filename) => {
    const fullPath = path.join(dataDir, filename);
    if (filename.endsWith('.csv')) {
      return parseCsvCard(filename, fullPath);
    }
    return parseMarkdownCard(filename, fullPath);
  });
}

/**
 * Evaluates incoming data cards against existing database records.
 * Classifies proposed actions as CREATE, UNCHANGED, CONFLICT, or DUPLICATE.
 */
export function evaluateCards(
  cards: ParsedCard[],
  existingRecords: Array<{ id: string; title: string; category: string; content: string; isActive: boolean; version: number }>
): CardEvaluation[] {
  const evaluations: CardEvaluation[] = [];

  for (const card of cards) {
    const normTitle = normalizeText(card.title);
    const normCategory = normalizeText(card.category);
    const normIncomingContent = normalizeContent(card.content);

    // Check 1: Duplicate source detection
    const sourceDuplicates = cards.filter(
      (other) => other.filename !== card.filename && normalizeText(other.title) === normTitle
    );
    if (sourceDuplicates.length > 0) {
      evaluations.push({
        card,
        classification: 'DUPLICATE',
        reason: `Ambiguous source card: title matches other source file(s) (${sourceDuplicates.map((d) => d.filename).join(', ')})`,
      });
      continue;
    }

    // Check 2: Deterministic match against existing database records
    const matchingTitleRecords = existingRecords.filter(
      (rec) => normalizeText(rec.title) === normTitle
    );

    if (matchingTitleRecords.length > 1) {
      evaluations.push({
        card,
        classification: 'DUPLICATE',
        reason: `Ambiguous database match: ${matchingTitleRecords.length} records in ApprovedSchoolInfo share title "${card.title}" (IDs: ${matchingTitleRecords.map((r) => r.id).join(', ')})`,
      });
      continue;
    }

    if (matchingTitleRecords.length === 1) {
      const match = matchingTitleRecords[0];
      const normDbContent = normalizeContent(match.content);

      if (normDbContent === normIncomingContent) {
        evaluations.push({
          card,
          classification: 'UNCHANGED',
          reason: `Matching DB record found (${match.id}, v${match.version}) with identical content. No update required.`,
          matchedRecordId: match.id,
          matchedVersion: match.version,
          matchedIsActive: match.isActive,
        });
      } else {
        evaluations.push({
          card,
          classification: 'CONFLICT',
          reason: `Matching DB record found (${match.id}, v${match.version}) but content differs (incoming: ${card.charCount} chars, DB: ${match.content.length} chars). Manual review required; automatic overwrite prevented.`,
          matchedRecordId: match.id,
          matchedVersion: match.version,
          matchedIsActive: match.isActive,
        });
      }
      continue;
    }

    // Check 3: Fallback check by category + similar title to detect potential drift
    const matchingCategoryOnly = existingRecords.filter(
      (rec) => normalizeText(rec.category) === normCategory
    );
    const potentialCategoryDrift = matchingCategoryOnly.find(
      (rec) => normalizeContent(rec.content) === normIncomingContent
    );
    if (potentialCategoryDrift) {
      evaluations.push({
        card,
        classification: 'CONFLICT',
        reason: `Content matches an existing DB record with a different title ("${potentialCategoryDrift.title}", ID: ${potentialCategoryDrift.id}). Match is ambiguous.`,
        matchedRecordId: potentialCategoryDrift.id,
        matchedVersion: potentialCategoryDrift.version,
        matchedIsActive: potentialCategoryDrift.isActive,
      });
      continue;
    }

    // No matching record found
    evaluations.push({
      card,
      classification: 'CREATE',
      reason: 'No matching record exists in ApprovedSchoolInfo. Ready for safe insertion.',
    });
  }

  return evaluations;
}

/**
 * Main execution function
 */
async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');

  console.log('='.repeat(78));
  console.log(' SchoolPass Data Card Import & Synchronization');
  console.log(` Mode: ${isDryRun ? 'DRY-RUN (Database reads only, zero writes)' : 'APPLY (Write mode)'}`);
  console.log(` Database: ${sanitizeDatabaseUrl(process.env.DATABASE_URL)}`);
  console.log('='.repeat(78));

  const projectRoot = process.cwd();
  const dataDir = path.join(projectRoot, 'data');

  console.log(`\nScanning source files in: ${dataDir}`);
  const cards = loadAllDataCards(dataDir);
  console.log(`Found ${cards.length} source card files in data/.\n`);

  // Initialize Prisma client
  const prisma = new PrismaClient();

  try {
    console.log('Connecting to database and reading existing ApprovedSchoolInfo records...');
    const existingRecords = await prisma.approvedSchoolInfo.findMany({
      select: {
        id: true,
        title: true,
        category: true,
        content: true,
        isActive: true,
        version: true,
      },
    });
    console.log(`Existing ApprovedSchoolInfo records in database: ${existingRecords.length}\n`);

    // Perform deterministic evaluation
    const evaluations = evaluateCards(cards, existingRecords);

    // Print detailed per-card table
    console.log('-'.repeat(78));
    console.log(' Proposed Action Classifications:');
    console.log('-'.repeat(78));

    for (const item of evaluations) {
      const badge = `[${item.classification}]`.padEnd(12);
      console.log(`${badge} ${item.card.filename}`);
      console.log(`             Title:    "${item.card.title}"`);
      console.log(`             Category: "${item.card.category}"`);
      console.log(`             Words:    ${item.card.wordCount} words (${item.card.charCount} chars)`);
      console.log(`             Reason:   ${item.reason}`);
      if (item.matchedRecordId) {
        console.log(`             Matched:  ID ${item.matchedRecordId} | Version ${item.matchedVersion} | Active: ${item.matchedIsActive}`);
      }
      console.log('');
    }

    // Compute totals
    const counts = {
      CREATE: evaluations.filter((e) => e.classification === 'CREATE').length,
      UNCHANGED: evaluations.filter((e) => e.classification === 'UNCHANGED').length,
      CONFLICT: evaluations.filter((e) => e.classification === 'CONFLICT').length,
      DUPLICATE: evaluations.filter((e) => e.classification === 'DUPLICATE').length,
    };

    console.log('='.repeat(78));
    console.log(' Evaluation Summary:');
    console.log(`   - CREATE:    ${counts.CREATE.toString().padStart(2)} card(s) ready to insert`);
    console.log(`   - UNCHANGED: ${counts.UNCHANGED.toString().padStart(2)} card(s) already identical`);
    console.log(`   - CONFLICT:  ${counts.CONFLICT.toString().padStart(2)} card(s) require review (different content)`);
    console.log(`   - DUPLICATE: ${counts.DUPLICATE.toString().padStart(2)} card(s) ambiguous or duplicate`);
    console.log(`   Total Source Cards: ${evaluations.length}`);
    console.log('='.repeat(78));

    if (isDryRun) {
      console.log('\n[CONFIRMATION] DRY-RUN MODE: Zero database writes were performed.');
      console.log('Existing database records, versions, and isActive statuses remain untouched.');
      return;
    }

    // Write Mode Safeguards
    if (counts.CONFLICT > 0 || counts.DUPLICATE > 0) {
      console.error('\n[ABORTED] Conflicts or duplicates detected. Zero database writes were performed.');
      process.exitCode = 1;
      return;
    }

    if (existingRecords.length > 0) {
      console.error(`\n[ABORTED] Existing records detected in ApprovedSchoolInfo (${existingRecords.length} found).`);
      console.error('Initial import aborted to protect existing database records. Use dry-run to inspect.');
      process.exitCode = 1;
      return;
    }

    if (counts.CREATE !== 14) {
      console.error(`\n[ABORTED] Expected exactly 14 records to CREATE, but found ${counts.CREATE}.`);
      process.exitCode = 1;
      return;
    }

    console.log('\nExecuting safe insertion of 14 new records into ApprovedSchoolInfo...');
    let createdCount = 0;

    for (const item of evaluations) {
      if (item.classification === 'CREATE') {
        const created = await prisma.approvedSchoolInfo.create({
          data: {
            title: item.card.title,
            category: item.card.category,
            content: item.card.content,
            isActive: true,
            version: 1,
          },
        });

        let hasEmbedding = false;
        try {
          const vector = await generateCardEmbedding(item.card.title, item.card.content);
          if (vector && vector.length === 768) {
            const vectorStr = `[${vector.join(',')}]`;
            await prisma.$executeRawUnsafe(
              `UPDATE approved_school_info SET embedding = $1::vector WHERE id = $2`,
              vectorStr,
              created.id
            );
            hasEmbedding = true;
          }
        } catch (embErr) {
          console.warn(`             [WARN] Failed to compute embedding for ${item.card.filename}:`, embErr instanceof Error ? embErr.message : embErr);
        }

        createdCount++;
        console.log(`[CREATED ${createdCount}/14] ${item.card.filename} -> ID: ${created.id} (Version: ${created.version}, Active: ${created.isActive}, Embedding: ${hasEmbedding ? '768-dim' : 'pending'})`);

        // Check if passage table exists in database
        try {
          const tableCheck: any[] = await prisma.$queryRawUnsafe(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_name = 'approved_school_info_passages';
          `);

          if (tableCheck.length > 0) {
            const chunks = chunkApprovedInfo(item.card.title, item.card.content);
            let passageEmbedCount = 0;

            for (const chunk of chunks) {
              let passageVectorStr: string | null = null;
              try {
                const pVec = await generatePassageEmbedding(item.card.title, chunk.heading, chunk.content);
                if (pVec && pVec.length === 768) {
                  passageVectorStr = `[${pVec.join(',')}]`;
                  passageEmbedCount++;
                }
              } catch (pErr) {
                console.warn(`             [WARN] Failed to compute passage embedding for ${item.card.filename} chunk #${chunk.orderIndex + 1}:`, pErr instanceof Error ? pErr.message : pErr);
              }

              await prisma.$executeRawUnsafe(
                `INSERT INTO approved_school_info_passages
                 (id, "infoId", heading, content, "orderIndex", "tokenCount", "contentHash", embedding, "createdAt", "updatedAt")
                 VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7::vector, NOW(), NOW())`,
                created.id,
                chunk.heading,
                chunk.content,
                chunk.orderIndex,
                chunk.tokenCount,
                chunk.contentHash,
                passageVectorStr
              );
            }
            console.log(`             -> Generated and saved ${chunks.length} passage(s) (${passageEmbedCount}/${chunks.length} embedded).`);
          }
        } catch (passageErr) {
          console.warn(`             [INFO] Passage table not yet present or ready for ${item.card.filename}. Run sync-embeddings after migration.`);
        }
      }
    }

    console.log('\n' + '='.repeat(78));
    console.log(` Successfully created ${createdCount} ApprovedSchoolInfo records in PostgreSQL.`);
    console.log(' All records created with isActive: true, version: 1.');
    console.log(' Zero records were overwritten, modified, or deleted.');
    console.log('='.repeat(78));
  } catch (error) {
    console.error('\nError during evaluation:');
    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
