import 'server-only';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { logEvent } from '@/lib/logging';
import { ERROR_STRINGS, ASK_THE_SCHOOL_COPY } from '@/lib/errors/strings';
import {
  AI_CONFIG,
  generateGroundedAnswer,
  embedText,
  countWords,
  type ConversationTurn,
} from '../gemini';

export const ConversationTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(1500),
});

/**
 * Zod validation schema for incoming chat requests.
 */
export const ChatMessageInputSchema = z
  .object({
    message: z.string().optional(),
    question: z.string().optional(),
    history: z.array(ConversationTurnSchema).max(12).optional(),
  })
  .refine(
    (data) => Boolean(data.message?.trim() || data.question?.trim()),
    { message: 'Message cannot be empty.' }
  )
  .transform((data) => ({
    message: (data.message ?? data.question ?? '').trim(),
    history: data.history ?? [],
  }))
  .pipe(
    z.object({
      message: z
        .string()
        .min(1, { message: 'Message cannot be empty.' })
        .max(1000, { message: 'Message cannot exceed 1000 characters.' }),
      history: z.array(ConversationTurnSchema).max(12),
    })
  );

export type ChatMessageInput = z.infer<typeof ChatMessageInputSchema>;

export interface ChatRequestContext {
  parentId?: string;
  prismaClient?: typeof prisma;
  retrievePassages?: (query: string) => Promise<string[]>;
  generateAnswer?: typeof generateGroundedAnswer;
}

export interface ChatResponsePayload {
  success: boolean;
  answer: string;
  isPrivateRecordsRefusal?: boolean;
  isRateLimited?: boolean;
  isFallback?: boolean;
  suggestedAction?: 'records' | 'office';
  error?: string;
  modelUsed?: string;
  wordCount?: number;
}

/**
 * Checks if a question is asking for private student records rather than general school policy.
 * RULES_PRIVACY.md & RULES_AI.md Rule 1 & 2:
 * Private student data must never be queried or passed to the AI context.
 */
export function isPrivateRecordInquiry(query: string): boolean {
  const lower = query.toLowerCase().trim();

  // 1. Specific student identification numbers (e.g. SP-2026-0001)
  const studentNumberPattern = /\bSP-\d{4}-\d{4}\b/i;
  if (studentNumberPattern.test(lower)) return true;

  // 2. Personal fee / balance / payment queries
  const personalFeePatterns = [
    /\b(how much|what)\s+(does|do)\s+(my|our)\s+(child|son|daughter|kid|ward)\s+owe\b/i,
    /\b(how much|what)\s+(do i|do we)\s+owe\b/i,
    /\b(my|our)\s+(fee|fees|tuition|balance|debt|receipt|invoice)\b/i,
    /\b(my|our)\s+outstanding\b/i,
    /\bcheck\s+(my|our)\s+balance\b/i,
    /\bam i owing\b/i,
    /\bpay\s+(my|our)\s+fees?\b/i,
  ];
  if (personalFeePatterns.some((pattern) => pattern.test(lower))) return true;

  // 3. Personal attendance / arrival queries
  const personalAttendancePatterns = [
    /\b(was|is|did)\s+(my|our)\s+(child|son|daughter|kid|ward)\s+(marked\s+)?(present|absent|in school|arrive|make it)\b/i,
    /\b(my|our)\s+(child|son|daughter|kid|ward)('s)?\s+(attendance|absence|arrival|presence|record)\b/i,
    /\b(check|show|view)\s+(my|our)\s+(attendance|arrival)\b/i,
    /\bhow many days\s+(was|has)\s+(my|our)\s+(child|son|daughter)\b/i,
  ];
  if (personalAttendancePatterns.some((pattern) => pattern.test(lower))) return true;

  // 4. Personal academic / grades / scores queries
  const personalAcademicPatterns = [
    /\b(my|our)\s+(child|son|daughter|kid|ward)('s)?\s+(grade|grades|score|scores|result|results|report card)\b/i,
    /\b(what did|how did)\s+(my|our)\s+(child|son|daughter)\s+score\b/i,
  ];
  if (personalAcademicPatterns.some((pattern) => pattern.test(lower))) return true;

  // 5. Personal health / medication / medical queries
  const personalHealthPatterns = [
    /\bwhat medication is (my|our)\s+(child|son|daughter|kid|ward)\b/i,
    /\b(my|our)\s+(child|son|daughter|kid|ward)('s)?\s+(medication|medicine|prescription|inhaler|dosage|illness|diagnosis|allerg(y|ies)|medical record)\b/i,
    /\b(my|our)\s+(child|son|daughter|kid|ward)('s)?\s+.*(asthma\s+)?(inhaler|prescription|treatment|medicine)\b/i,
    /\b(did|has)\s+(my|our)\s+(child|son|daughter|kid|ward)\s+(take|taken|receive|received|get|got)\b/i,
    /\b(did|have)\s+you\s+(give|given)\s+(my|our)\s+(child|son|daughter|kid|ward)\b/i,
    /\bis (my|our)\s+(child|son|daughter|kid|ward)\s+(sick|injured|at the clinic|in the sick bay)\b/i,
  ];
  if (personalHealthPatterns.some((pattern) => pattern.test(lower))) return true;

  // 6. Personal pickup / collection authorization queries
  const personalPickupPatterns = [
    /\bwho is (authorised|authorized) to (pick up|collect)\s+(my|our)\s+(child|son|daughter|kid|ward)\b/i,
    /\bwho can (pick up|collect)\s+(my|our)\s+(child|son|daughter|kid|ward)\b/i,
    /\b(can|may)\s+[a-z\s]+ (pick up|collect)\s+(my|our)\s+(child|son|daughter|kid|ward)\b/i,
    /\b(my|our)\s+(child|son|daughter|kid|ward)('s)?\s+(authorised|authorized)\s+(collector|collectors|pickup|pickups)\b/i,
  ];
  if (personalPickupPatterns.some((pattern) => pattern.test(lower))) return true;

  return false;
}

const DEFAULT_DAILY_AI_LIMIT = 20;
const DEFAULT_GLOBAL_AI_CAP = 200;

async function loadAiLimitsFromSettings(
  db: typeof prisma
): Promise<{ dailyAiQuestionLimit: number; globalAiDailyCap: number }> {
  try {
    const row = await db.schoolSetting?.findUnique?.({
      where: { key: 'operational_settings' },
    });
    if (!row?.value) {
      return {
        dailyAiQuestionLimit: DEFAULT_DAILY_AI_LIMIT,
        globalAiDailyCap: DEFAULT_GLOBAL_AI_CAP,
      };
    }
    const parsed = JSON.parse(row.value) as {
      dailyAiQuestionLimit?: unknown;
      globalAiDailyCap?: unknown;
    };
    const dailyAiQuestionLimit =
      typeof parsed.dailyAiQuestionLimit === 'number' &&
      Number.isInteger(parsed.dailyAiQuestionLimit) &&
      parsed.dailyAiQuestionLimit >= 1
        ? parsed.dailyAiQuestionLimit
        : DEFAULT_DAILY_AI_LIMIT;
    const globalAiDailyCap =
      typeof parsed.globalAiDailyCap === 'number' &&
      Number.isInteger(parsed.globalAiDailyCap) &&
      parsed.globalAiDailyCap >= 0
        ? parsed.globalAiDailyCap
        : DEFAULT_GLOBAL_AI_CAP;
    return { dailyAiQuestionLimit, globalAiDailyCap };
  } catch {
    return {
      dailyAiQuestionLimit: DEFAULT_DAILY_AI_LIMIT,
      globalAiDailyCap: DEFAULT_GLOBAL_AI_CAP,
    };
  }
}

async function checkGlobalDailyCap(
  globalCap: number,
  db: typeof prisma
): Promise<{ allowed: boolean; disabled: boolean; currentTotal: number }> {
  if (globalCap <= 0) {
    return { allowed: false, disabled: true, currentTotal: 0 };
  }

  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  try {
    const agg = await db.aiUsageDaily?.aggregate?.({
      where: { date: todayUtc },
      _sum: { questionCount: true },
    });
    const currentTotal = agg?._sum?.questionCount ?? 0;
    if (currentTotal >= globalCap) {
      return { allowed: false, disabled: false, currentTotal };
    }
    return { allowed: true, disabled: false, currentTotal };
  } catch {
    return { allowed: true, disabled: false, currentTotal: 0 };
  }
}

/**
 * Enforces configurable daily rate limit for parent question asking.
 * RULES_AI.md Rule 9 & Rule 13: configurable per-parent daily limit (default 20).
 */
async function checkAndIncrementDailyUsage(
  parentId: string,
  dailyLimit: number,
  db: typeof prisma
): Promise<{ allowed: boolean; currentCount: number }> {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  try {
    const existing = await db.aiUsageDaily.findUnique({
      where: {
        parentId_date: {
          parentId,
          date: todayUtc,
        },
      },
    });

    const currentCount = existing?.questionCount ?? 0;
    if (currentCount >= dailyLimit) {
      return { allowed: false, currentCount };
    }

    await db.aiUsageDaily.upsert({
      where: {
        parentId_date: {
          parentId,
          date: todayUtc,
        },
      },
      create: {
        parentId,
        date: todayUtc,
        questionCount: 1,
      },
      update: {
        questionCount: { increment: 1 },
      },
    });

    return { allowed: true, currentCount: currentCount + 1 };
  } catch (error) {
    // If the database is unreachable or in non-DB tests, log and permit non-blocking execution
    logEvent({
      level: 'warn',
      event: 'ai_usage_tracking_skipped',
      actorType: 'parent',
      actorId: parentId,
      outcome: 'failure',
      details: {
        error: error instanceof Error ? error.message : 'Unknown DB error',
      },
    });
    return { allowed: true, currentCount: 0 };
  }
}

/**
 * Collects passages from active ApprovedSchoolInfo and approved presets.
 * RULES_AI.md Rule 1: The AI reads only from ApprovedSchoolInfo and approved school presets.
 */
async function getApprovedPassages(): Promise<string[]> {
  const staticPassages = ASK_THE_SCHOOL_COPY.QUESTIONS.map(
    (q) => `${q.question}\n${q.answer}`
  );

  try {
    const dbItems = await prisma.approvedSchoolInfo.findMany({
      where: { isActive: true },
      select: { title: true, content: true },
    });
    const dbPassages = dbItems.map((item) => `${item.title}\n${item.content}`);
    return [...staticPassages, ...dbPassages];
  } catch {
    return staticPassages;
  }
}

/**
 * Evaluates candidate passages using PostgreSQL pgvector cosine similarity search.
 * Primary: Passage-level search on approved_school_info_passages with source diversity.
 * Secondary fallback: Whole-document search on approved_school_info.
 * Tertiary fallback: Keyword search across active DB records and static presets.
 * RULES_AI.md Rule 3 & Rule 4: Cosine similarity threshold >= configurable AI_RELEVANCE_THRESHOLD.
 */
export async function retrieveRelevantPassages(query: string): Promise<string[]> {
  const queryLower = query.toLowerCase().trim();

  // 1. Direct static preset matches
  const staticMatches: string[] = [];
  for (const q of ASK_THE_SCHOOL_COPY.QUESTIONS) {
    const qLower = q.question.toLowerCase();
    if (qLower === queryLower || queryLower.includes(qLower)) {
      staticMatches.push(`${q.question}\n${q.answer}`);
    }
  }

  // 2. Vector search via Gemini embeddings
  if (process.env.GEMINI_API_KEY) {
    try {
      const queryVector = await embedText(query, { outputDimensionality: 768 });
      if (queryVector && queryVector.length > 0) {
        const vectorString = `[${queryVector.join(',')}]`;
        const threshold = AI_CONFIG.DEFAULT_RELEVANCE_THRESHOLD;

        // Method A: Passage-level retrieval (Primary)
        try {
          const passageCandidates = await prisma.$queryRaw<
            Array<{
              id: string;
              infoId: string;
              docTitle: string;
              heading: string | null;
              content: string;
              similarity: number;
            }>
          >`
            SELECT
              p.id,
              p."infoId",
              i.title AS "docTitle",
              p.heading,
              p.content,
              (1 - (p.embedding <=> ${vectorString}::vector))::float AS similarity
            FROM approved_school_info_passages p
            JOIN approved_school_info i ON p."infoId" = i.id
            WHERE i."isActive" = true
              AND p.embedding IS NOT NULL
              AND (NOT ${AI_CONFIG.EXCLUDE_SAMPLE_QUESTIONS} OR COALESCE(p.heading, '') <> 'Sample Parent Questions')
              AND (1 - (p.embedding <=> ${vectorString}::vector)) >= ${threshold}
            ORDER BY p.embedding <=> ${vectorString}::vector ASC
            LIMIT 10;
          `;

          if (passageCandidates && passageCandidates.length > 0) {
            // Diversity filtering: Prevent a single parent document from dominating all slots
            // Allow at most 1 passage per document unless there are fewer than 3 unique documents
            const selectedPassages: string[] = [];
            const seenDocIds = new Set<string>();

            // First pass: Pick highest-ranked passage from each unique document
            for (const cand of passageCandidates) {
              if (!seenDocIds.has(cand.infoId)) {
                seenDocIds.add(cand.infoId);
                const sourceTag =
                  cand.heading && cand.heading !== cand.docTitle
                    ? `${cand.docTitle} > ${cand.heading}`
                    : cand.docTitle;
                selectedPassages.push(`[${sourceTag}]\n${cand.content}`);
                if (selectedPassages.length >= 3) break;
              }
            }

            // Second pass: If still under 3, fill with remaining top passages
            if (selectedPassages.length < 3) {
              for (const cand of passageCandidates) {
                const sourceTag =
                  cand.heading && cand.heading !== cand.docTitle
                    ? `${cand.docTitle} > ${cand.heading}`
                    : cand.docTitle;
                const formatted = `[${sourceTag}]\n${cand.content}`;
                if (!selectedPassages.includes(formatted)) {
                  selectedPassages.push(formatted);
                  if (selectedPassages.length >= 3) break;
                }
              }
            }

            return Array.from(new Set([...staticMatches, ...selectedPassages]));
          }
        } catch (passageError) {
          // If passage table is not yet migrated/populated in live DB, log and seamlessly fall back
          logEvent({
            level: 'info',
            event: 'ai_passage_vector_fallback_to_cards',
            actorType: 'system',
            outcome: 'success',
            details: {
              reason:
                passageError instanceof Error
                  ? passageError.message
                  : 'Passages table unavailable or unpopulated',
            },
          });
        }

        // Method B: Whole-card vector retrieval (Secondary fallback during migration transition)
        const vectorRows = await prisma.$queryRaw<
          Array<{ id: string; title: string; content: string; similarity: number }>
        >`
          SELECT
            id,
            title,
            content,
            (1 - (embedding <=> ${vectorString}::vector))::float AS similarity
          FROM approved_school_info
          WHERE "isActive" = true
            AND embedding IS NOT NULL
            AND (1 - (embedding <=> ${vectorString}::vector)) >= ${threshold}
          ORDER BY embedding <=> ${vectorString}::vector ASC
          LIMIT 3;
        `;

        if (vectorRows && vectorRows.length > 0) {
          const vectorPassages = vectorRows.map((r) => `[${r.title}]\n${r.content}`);
          return Array.from(new Set([...staticMatches, ...vectorPassages]));
        }
      }
    } catch (vectorError) {
      logEvent({
        level: 'warn',
        event: 'ai_vector_search_failed',
        actorType: 'system',
        outcome: 'failure',
        details: {
          error:
            vectorError instanceof Error ? vectorError.message : 'Unknown vector search error',
        },
      });
    }
  }

  // 3. Fallback: Keyword search across active DB records and static presets
  try {
    const allPassages = await getApprovedPassages();
    const stopWords = new Set([
      'school',
      'about',
      'what',
      'when',
      'where',
      'which',
      'there',
      'does',
      'have',
      'this',
      'that',
      'with',
      'from',
    ]);
    const searchTerms = queryLower
      .split(/\s+/)
      .map((w) => w.replace(/[^a-z0-9]/g, ''))
      .filter((w) => w.length > 3 && !stopWords.has(w));

    const directMatches = allPassages.filter((p) => {
      const pLower = p.toLowerCase();
      return (
        pLower.includes(queryLower) ||
        (searchTerms.length > 0 && searchTerms.some((term) => pLower.includes(term)))
      );
    });
    return Array.from(new Set([...staticMatches, ...directMatches.slice(0, 3)]));
  } catch {
    return staticMatches;
  }
}

/**
 * Builds a retrieval query that incorporates recent user turns for follow-up context
 * without introducing any private data or metadata.
 */
export function buildRetrievalQuery(
  message: string,
  history: readonly ConversationTurn[] = []
): string {
  const recentUserTurns = history
    .filter((turn) => turn.role === 'user' && !isPrivateRecordInquiry(turn.content))
    .slice(-1)
    .map((turn) => turn.content.trim())
    .filter(Boolean);

  if (recentUserTurns.length === 0) {
    return message;
  }

  return [...recentUserTurns, message].join(' ');
}

async function recordAiStat(
  field: 'answered' | 'notFound' | 'unavailable' | 'limitReached'
): Promise<void> {
  try {
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    await prisma.aiStatsDaily.upsert({
      where: { date: todayUtc },
      create: { date: todayUtc, [field]: 1 },
      update: { [field]: { increment: 1 } },
    });
  } catch {
    // Non-blocking stats tracking
  }
}

/**
 * Handles incoming chat message from the dashboard.
 * Performs rigorous pre-call checks before deciding whether to invoke Gemini:
 * 1. Payload validation (non-empty, string, max 1000 chars, optional bounded history)
 * 2. Privacy Check: Rejects inquiries into private student records with standard records refusal.
 * 3. Daily Rate Limit Check: Enforces 20 questions/day limit for parents.
 * 4. Grounding & Relevance Check: Retrieves approved school passages and verifies threshold.
 *    If no relevant passages are found, returns the Ask the Office fallback without calling Gemini.
 * 5. Gemini Grounded Answer: Invoked only when relevant approved passages exist.
 */
export async function handleChatRequest(
  req: Request,
  context?: ChatRequestContext
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json(
      { success: false, error: 'Method not allowed' },
      { status: 405 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { success: false, error: 'Invalid JSON payload' },
      { status: 400 }
    );
  }

  // Zod schema validation
  const validationResult = ChatMessageInputSchema.safeParse(body);
  if (!validationResult.success) {
    const errorMessage =
      validationResult.error.issues[0]?.message || 'Invalid message payload.';
    return Response.json(
      {
        success: false,
        error: errorMessage,
        code: 'VALIDATION_ERROR',
      },
      { status: 400 }
    );
  }

  const { message, history } = validationResult.data;
  const sanitizedHistory = history.filter(
    (turn) => !isPrivateRecordInquiry(turn.content)
  );

  // CHECK 1: Private Records Boundary Enforcement
  // RULES_PRIVACY.md: Never query or leak private student records to the AI.
  if (isPrivateRecordInquiry(message)) {
    logEvent({
      level: 'info',
      event: 'ai_private_record_inquiry_intercepted',
      actorType: 'parent',
      actorId: context?.parentId,
      outcome: 'success',
      details: {
        reason: 'Protected private student record inquiry intercepted prior to Gemini call',
      },
    });

    const payload: ChatResponsePayload = {
      success: true,
      answer: ASK_THE_SCHOOL_COPY.STANDARD_RECORDS_REFUSAL,
      isPrivateRecordsRefusal: true,
      suggestedAction: 'records',
      wordCount: countWords(ASK_THE_SCHOOL_COPY.STANDARD_RECORDS_REFUSAL),
    };
    return Response.json(payload);
  }

  // CHECK 2: Global Daily AI Cap (Addendum §6.1) & Per-Parent Daily Rate Limit
  const db = context?.prismaClient ?? prisma;
  const aiLimits = await loadAiLimitsFromSettings(db);
  const globalCheck = await checkGlobalDailyCap(aiLimits.globalAiDailyCap, db);

  if (!globalCheck.allowed) {
    logEvent({
      level: 'warn',
      event: globalCheck.disabled ? 'ai_disabled_by_global_cap' : 'ai_global_daily_cap_exceeded',
      actorType: 'parent',
      actorId: context?.parentId,
      outcome: 'failure',
    });

    await recordAiStat(globalCheck.disabled ? 'unavailable' : 'limitReached');

    const payload: ChatResponsePayload = {
      success: true,
      answer: ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK,
      isRateLimited: !globalCheck.disabled,
      isFallback: true,
      suggestedAction: 'office',
      wordCount: countWords(ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK),
    };
    return Response.json(payload);
  }

  if (context?.parentId) {
    const { allowed } = await checkAndIncrementDailyUsage(
      context.parentId,
      aiLimits.dailyAiQuestionLimit,
      db
    );
    if (!allowed) {
      logEvent({
        level: 'warn',
        event: 'ai_daily_rate_limit_exceeded',
        actorType: 'parent',
        actorId: context.parentId,
        outcome: 'failure',
      });

      await recordAiStat('limitReached');

      const payload: ChatResponsePayload = {
        success: true,
        answer: ERROR_STRINGS.DAILY_LIMIT_REACHED,
        isRateLimited: true,
        isFallback: true,
        suggestedAction: 'office',
        wordCount: countWords(ERROR_STRINGS.DAILY_LIMIT_REACHED),
      };
      return Response.json(payload);
    }
  }

  // CHECK 3: Retrieval of Approved School Information via pgvector
  const retrievalQuery = buildRetrievalQuery(message, sanitizedHistory);
  const retriever = context?.retrievePassages ?? retrieveRelevantPassages;
  const relevantPassages = await retriever(retrievalQuery);

  if (relevantPassages.length === 0) {
    await recordAiStat('notFound');

    logEvent({
      level: 'info',
      event: 'ai_no_relevant_passages',
      actorType: 'parent',
      actorId: context?.parentId,
      outcome: 'success',
    });

    const payload: ChatResponsePayload = {
      success: true,
      answer: ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK,
      isFallback: true,
      suggestedAction: 'office',
      wordCount: countWords(ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK),
    };
    return Response.json(payload);
  }

  // CHECK 4: Invoke Gemini for Grounded Answer
  try {
    const answerGenerator = context?.generateAnswer ?? generateGroundedAnswer;
    const result = await answerGenerator({
      question: message,
      passages: relevantPassages,
      history: sanitizedHistory,
    });

    logEvent({
      level: 'info',
      event: 'ai_question_answered',
      actorType: 'parent',
      actorId: context?.parentId,
      outcome: 'success',
      details: {
        modelUsed: result.modelUsed,
        wordCount: result.wordCount,
      },
    });

    const isOfficeFallback = result.answer.includes(
      "I couldn't find an approved answer to this"
    );

    await recordAiStat(isOfficeFallback ? 'notFound' : 'answered');

    const payload: ChatResponsePayload = {
      success: true,
      answer: result.answer,
      isFallback: isOfficeFallback,
      suggestedAction: isOfficeFallback ? 'office' : undefined,
      modelUsed: result.modelUsed,
      wordCount: result.wordCount,
    };
    return Response.json(payload);
  } catch (error) {
    await recordAiStat('unavailable');
    // RULES_AI.md Rule 11: If AI provider is unavailable, return Ask the Office fallback
    logEvent({
      level: 'error',
      event: 'ai_provider_unavailable',
      actorType: 'parent',
      actorId: context?.parentId,
      outcome: 'failure',
      details: {
        error: error instanceof Error ? error.message : 'Unknown provider error',
      },
    });

    const payload: ChatResponsePayload = {
      success: true,
      answer: ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK,
      isFallback: true,
      suggestedAction: 'office',
      wordCount: countWords(ERROR_STRINGS.ASK_THE_OFFICE_FALLBACK),
    };
    return Response.json(payload);
  }
}
