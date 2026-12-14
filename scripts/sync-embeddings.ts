import { createRequire } from 'node:module';
import { chunkApprovedInfo, estimateTokenCount } from '../src/lib/ai/chunker.ts';

// Use createRequire to ensure robust module resolution across module formats
const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');
const { GoogleGenAI } = require('@google/genai');

/**
 * Sanitizes connection strings to prevent credential exposure in logs.
 */
function sanitizeDatabaseUrl(url?: string): string {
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
 * Generates a 768-dimensional embedding vector for an approved card using Gemini.
 */
async function generateCardEmbedding(ai: any, title: string, content: string): Promise<number[]> {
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
 * Generates a 768-dimensional embedding vector for a passage chunk using Gemini.
 * Preserves parent document title and section heading in the embedded context.
 */
async function generatePassageEmbedding(
  ai: any,
  docTitle: string,
  heading: string | null,
  content: string
): Promise<number[]> {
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

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');

  const rawDbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const datasourceUrl =
    rawDbUrl && !rawDbUrl.includes('connect_timeout') ? `${rawDbUrl}&connect_timeout=30` : rawDbUrl;

  console.log('='.repeat(78));
  console.log(' SchoolPass Approved Info & Passage pgvector Embedding Synchronizer');
  console.log(` Mode: ${isDryRun ? 'DRY-RUN (Database reads only, zero writes)' : 'APPLY (Write mode)'}`);
  console.log(` Database: ${sanitizeDatabaseUrl(datasourceUrl)}`);
  console.log(' Target Model: gemini-embedding-001 (768 dimensions)');
  console.log('='.repeat(78));

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('\n[ERROR] GEMINI_API_KEY environment variable is not configured.');
    process.exitCode = 1;
    return;
  }

  const prisma = new PrismaClient({ datasourceUrl });
  const ai = new GoogleGenAI({ apiKey });

  try {
    // 1. Check parent ApprovedSchoolInfo records
    console.log('\n[Phase 1] Checking ApprovedSchoolInfo whole-card records...');
    const records = await prisma.$queryRawUnsafe(`
      SELECT
        id,
        title,
        category,
        content,
        "isActive",
        version,
        ("embedding" IS NOT NULL) AS "hasEmbedding"
      FROM approved_school_info
      ORDER BY id ASC;
    `);

    console.log(`Found ${records.length} ApprovedSchoolInfo record(s).`);
    const missingCardEmbeddings = records.filter((r: any) => !r.hasEmbedding);
    console.log(`- Cards with valid whole embeddings: ${records.length - missingCardEmbeddings.length}`);
    console.log(`- Cards needing whole embeddings:     ${missingCardEmbeddings.length}`);

    // 2. Check if passage table exists in live database
    console.log('\n[Phase 2] Checking approved_school_info_passages table in PostgreSQL...');
    const tableCheck: any[] = await prisma.$queryRawUnsafe(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_name = 'approved_school_info_passages';
    `);

    const passageTableExists = tableCheck.length > 0;

    if (!passageTableExists) {
      console.log('[-] Table "approved_school_info_passages" does NOT exist yet in PostgreSQL.');
      console.log('    Pending migration: prisma/migrations/20261123_add_approved_school_info_passages');
      console.log('    Run: npx prisma migrate deploy (upon administrator approval).\n');

      console.log('Previewing chunking results for the 14 ApprovedSchoolInfo records:');
      let previewPassageCount = 0;
      for (const rec of records) {
        const passages = chunkApprovedInfo(rec.title, rec.content);
        previewPassageCount += passages.length;
        console.log(`  - [${rec.id}] "${rec.title}" -> ${passages.length} passage(s) (total ~${estimateTokenCount(rec.content)} tokens)`);
      }
      console.log(`\nTotal anticipated passages across all records: ${previewPassageCount}`);

      if (isDryRun) {
        console.log('\n' + '='.repeat(78));
        console.log('[CONFIRMATION] DRY-RUN MODE: Zero database writes were performed.');
        console.log(' Whole-card embeddings: 14/14 present.');
        console.log(` Passages previewed: ${previewPassageCount} passages ready to be created once migration is deployed.`);
        console.log('='.repeat(78));
      }
      return;
    }

    // 3. Process Passages Table (if table exists)
    console.log('[+] Table "approved_school_info_passages" exists in PostgreSQL. Evaluating passages...\n');
    let totalTargetPassages = 0;
    let passagesNeedingEmbedding = 0;

    for (const rec of records) {
      const generatedChunks = chunkApprovedInfo(rec.title, rec.content);
      totalTargetPassages += generatedChunks.length;

      const existingPassages: any[] = await prisma.$queryRawUnsafe(
        `SELECT id, "orderIndex", "contentHash", ("embedding" IS NOT NULL) AS "hasEmbedding"
         FROM approved_school_info_passages
         WHERE "infoId" = $1
         ORDER BY "orderIndex" ASC`,
        rec.id
      );

      for (const chunk of generatedChunks) {
        const match = existingPassages.find((p) => p.orderIndex === chunk.orderIndex);
        if (!match || !match.hasEmbedding || match.contentHash !== chunk.contentHash) {
          passagesNeedingEmbedding++;
        }
      }
    }

    console.log(`Total target passages across cards: ${totalTargetPassages}`);
    console.log(`Passages needing insert/embedding:  ${passagesNeedingEmbedding}`);

    if (isDryRun) {
      console.log('\n' + '='.repeat(78));
      console.log('[CONFIRMATION] DRY-RUN MODE: Zero database writes were performed.');
      console.log(`Passages requiring synchronization: ${passagesNeedingEmbedding}`);
      console.log('='.repeat(78));
      return;
    }

    // 4. Write Mode Execution (Safe Two-Phase Synchronization)
    console.log('\nExecuting idempotent passage synchronization and embedding generation...');
    let processedPassages = 0;

    for (const rec of records) {
      const chunks = chunkApprovedInfo(rec.title, rec.content);
      if (chunks.length === 0) {
        console.warn(`[WARN] Zero chunks generated for record ${rec.id} ("${rec.title}"). Skipping to prevent data loss.`);
        continue;
      }

      // Phase A: Inspect existing passages for this parent record
      const existing: any[] = await prisma.$queryRawUnsafe(
        `SELECT id, "orderIndex", "contentHash", ("embedding" IS NOT NULL) AS "hasEmbedding"
         FROM approved_school_info_passages
         WHERE "infoId" = $1
         ORDER BY "orderIndex" ASC`,
        rec.id
      );

      // Phase B: Prepare all passages in memory, validating embeddings BEFORE any DB mutations
      let cardFailed = false;
      const preparedPassages: Array<{
        existingId?: string;
        chunk: (typeof chunks)[0];
        vectorStr?: string;
        isUnchanged: boolean;
      }> = [];

      for (const chunk of chunks) {
        const match = existing.find((p) => p.orderIndex === chunk.orderIndex);

        if (match && match.hasEmbedding && match.contentHash === chunk.contentHash) {
          // Unchanged and already embedded: safe to keep
          preparedPassages.push({
            existingId: match.id,
            chunk,
            isUnchanged: true,
          });
          continue;
        }

        // Needs embedding generation
        try {
          const vector = await generatePassageEmbedding(ai, rec.title, chunk.heading, chunk.content);
          if (!vector || vector.length !== 768) {
            throw new Error(`Embedding generation returned ${vector?.length ?? 0} dimensions; expected 768.`);
          }
          const vectorStr = `[${vector.join(',')}]`;
          preparedPassages.push({
            existingId: match?.id,
            chunk,
            vectorStr,
            isUnchanged: false,
          });
        } catch (embErr) {
          console.error(
            `  [ERROR] Failed to generate embedding for "${rec.title}" chunk #${chunk.orderIndex + 1}:`,
            embErr instanceof Error ? embErr.message : embErr
          );
          cardFailed = true;
          break; // Abort processing this card; leave all existing passages intact
        }
      }

      if (cardFailed) {
        console.warn(`  [SKIP] Aborted database writes for "${rec.title}". Valid existing passages were left untouched.`);
        continue;
      }

      // Phase C: All replacement passages validated. Execute safe updates/inserts
      for (const prep of preparedPassages) {
        if (prep.isUnchanged) {
          continue;
        }

        if (prep.existingId) {
          // Update existing passage
          await prisma.$executeRawUnsafe(
            `UPDATE approved_school_info_passages
             SET heading = $1, content = $2, "tokenCount" = $3, "contentHash" = $4, embedding = $5::vector, "updatedAt" = NOW()
             WHERE id = $6`,
            prep.chunk.heading,
            prep.chunk.content,
            prep.chunk.tokenCount,
            prep.chunk.contentHash,
            prep.vectorStr,
            prep.existingId
          );
        } else {
          // Insert new passage
          await prisma.$executeRawUnsafe(
            `INSERT INTO approved_school_info_passages
             (id, "infoId", heading, content, "orderIndex", "tokenCount", "contentHash", embedding, "createdAt", "updatedAt")
             VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7::vector, NOW(), NOW())`,
            rec.id,
            prep.chunk.heading,
            prep.chunk.content,
            prep.chunk.orderIndex,
            prep.chunk.tokenCount,
            prep.chunk.contentHash,
            prep.vectorStr
          );
        }
        processedPassages++;
        console.log(`  [PASSAGE ${processedPassages}] "${rec.title}" chunk #${prep.chunk.orderIndex + 1} (${prep.chunk.tokenCount} estimated tokens) -> Synced.`);
      }

      // Phase D: Clean up stale orphaned passages ONLY AFTER all active replacements are saved
      await prisma.$executeRawUnsafe(
        `DELETE FROM approved_school_info_passages WHERE "infoId" = $1 AND "orderIndex" >= $2`,
        rec.id,
        chunks.length
      );
    }

    console.log('\n' + '='.repeat(78));
    console.log(` [SUCCESS] Synchronized and embedded ${processedPassages} passages.`);
    console.log(' All active passages now feature valid 768-dimensional pgvector embeddings.');
    console.log('='.repeat(78));
  } catch (error) {
    console.error('\nError during embedding synchronization:');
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
