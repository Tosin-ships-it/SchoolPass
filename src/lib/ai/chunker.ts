import crypto from 'node:crypto';

/**
 * Configuration options for document chunking.
 */
export interface ChunkerOptions {
  /** Target token size for a passage (default: 450) */
  targetTokens?: number;
  /** Maximum allowable token size before forced boundary split (default: 550) */
  maxTokens?: number;
  /** Overlap in tokens when splitting oversized sections/paragraphs (default: 50) */
  overlapTokens?: number;
  /** Minimum token threshold below which trailing fragments are merged (default: 60) */
  minTokens?: number;
  /** Explicitly flag whether content is CSV (auto-detected if omitted) */
  isCsv?: boolean;
}

/**
 * A discrete passage chunk produced from an ApprovedSchoolInfo record.
 */
export interface PassageChunk {
  /** Section heading breadcrumb, if applicable */
  heading: string | null;
  /** Pure text content of the passage */
  content: string;
  /** Estimated token count (heuristic approximation, not an exact BPE tokenizer count) */
  tokenCount: number;
  /** 0-based ordering sequence within parent document */
  orderIndex: number;
  /** SHA-256 hash of heading + content for deterministic change detection */
  contentHash: string;
}

/**
 * Estimates approximate token count for English prose, Markdown, and tabular text.
 * Uses a blended word-boundary and character-length heuristic.
 *
 * IMPORTANT: This is a statistical estimation heuristic (~4 characters per token with
 * punctuation and subword adjustments), NOT an exact Gemini BPE tokenizer. It provides
 * a safe sizing guide for passage chunking (well within Gemini's 2,048-token embedding
 * ceiling) without introducing heavy external tokenizer dependencies.
 */
export function estimateTokenCount(text: string): number {
  if (!text || text.trim().length === 0) return 0;

  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const chars = trimmed.length;

  // Blended heuristic: English words average ~1.25-1.3 tokens in Gemini BPE,
  // plus subword adjustments for punctuation, numbers, and dense formatting.
  const estimated = Math.round(words * 1.25 + chars / 16);
  return Math.max(1, estimated);
}

/**
 * Computes deterministic SHA-256 hash of a passage's heading and content.
 */
export function computePassageHash(heading: string | null, content: string): string {
  const payload = `${heading || ''}\n${content.trim()}`;
  return crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
}

/**
 * Formats a passage for embedding or prompt presentation, ensuring the parent
 * document title and section heading provide complete semantic context.
 */
export function formatPassageContext(
  docTitle: string,
  heading: string | null,
  content: string
): string {
  const cleanTitle = docTitle.trim();
  const cleanContent = content.trim();

  if (heading && heading.trim() && heading.trim() !== cleanTitle) {
    return `[${cleanTitle} > ${heading.trim()}]\n${cleanContent}`;
  }
  return `[${cleanTitle}]\n${cleanContent}`;
}

/**
 * Splits plain text or a long paragraph into overlapping sentence chunks
 * when content exceeds maxTokens.
 */
function splitParagraphIntoSentenceChunks(
  text: string,
  targetTokens: number,
  maxTokens: number,
  overlapTokens: number
): string[] {
  const trimmed = text.trim();
  if (estimateTokenCount(trimmed) <= maxTokens) {
    return [trimmed];
  }

  // Split into sentences preserving trailing delimiters
  const sentences = trimmed.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [trimmed];
  const chunks: string[] = [];
  let currentSentences: string[] = [];
  let currentTokens = 0;

  for (const sentence of sentences) {
    const sTokens = estimateTokenCount(sentence);

    if (currentTokens + sTokens > targetTokens && currentSentences.length > 0) {
      chunks.push(currentSentences.join(' ').trim());

      // Calculate overlap: carry over trailing sentences up to overlapTokens
      const overlapList: string[] = [];
      let overlapCount = 0;
      for (let i = currentSentences.length - 1; i >= 0; i--) {
        const candidate = currentSentences[i];
        const cTokens = estimateTokenCount(candidate);
        if (overlapCount + cTokens <= overlapTokens) {
          overlapList.unshift(candidate);
          overlapCount += cTokens;
        } else {
          break;
        }
      }

      currentSentences = [...overlapList, sentence];
      currentTokens = estimateTokenCount(currentSentences.join(' '));
    } else {
      currentSentences.push(sentence);
      currentTokens += sTokens;
    }
  }

  if (currentSentences.length > 0) {
    chunks.push(currentSentences.join(' ').trim());
  }

  return chunks;
}

/**
 * Chunks CSV data while strictly preserving row integrity and repeating the header row.
 */
function chunkCsv(
  title: string,
  content: string,
  options: Required<ChunkerOptions>
): PassageChunk[] {
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  const headerLine = lines[0];
  const dataRows = lines.slice(1);
  const totalTokens = estimateTokenCount(content);

  // If entire table fits within maxTokens, keep it intact as a single passage
  if (totalTokens <= options.maxTokens || dataRows.length === 0) {
    return [
      {
        heading: title,
        content: content.trim(),
        tokenCount: totalTokens,
        orderIndex: 0,
        contentHash: computePassageHash(title, content),
      },
    ];
  }

  // Multi-chunk CSV: split by rows and repeat header on every chunk
  const chunks: PassageChunk[] = [];
  let currentRows: string[] = [];
  let currentTokens = estimateTokenCount(headerLine);

  for (const row of dataRows) {
    const rowTokens = estimateTokenCount(row);
    if (currentTokens + rowTokens > options.targetTokens && currentRows.length > 0) {
      const chunkText = [headerLine, ...currentRows].join('\n');
      const tokenCount = estimateTokenCount(chunkText);
      chunks.push({
        heading: `${title} (Part ${chunks.length + 1})`,
        content: chunkText,
        tokenCount,
        orderIndex: chunks.length,
        contentHash: computePassageHash(`${title} (Part ${chunks.length + 1})`, chunkText),
      });

      currentRows = [row];
      currentTokens = estimateTokenCount(headerLine) + rowTokens;
    } else {
      currentRows.push(row);
      currentTokens += rowTokens;
    }
  }

  if (currentRows.length > 0) {
    const chunkText = [headerLine, ...currentRows].join('\n');
    const tokenCount = estimateTokenCount(chunkText);
    chunks.push({
      heading: `${title} (Part ${chunks.length + 1})`,
      content: chunkText,
      tokenCount,
      orderIndex: chunks.length,
      contentHash: computePassageHash(`${title} (Part ${chunks.length + 1})`, chunkText),
    });
  }

  return chunks;
}

interface RawSection {
  heading: string | null;
  text: string;
  isFaqItem: boolean;
}

/**
 * Parses markdown into logical sections based on ## headings.
 */
function parseMarkdownSections(content: string): RawSection[] {
  const lines = content.split(/\r?\n/);
  const sections: RawSection[] = [];
  let currentHeading: string | null = null;
  let currentLines: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+)$/);
    if (headingMatch) {
      if (currentHeading !== null || currentLines.length > 0) {
        const text = currentLines.join('\n').trim();
        if (text || currentHeading) {
          sections.push({
            heading: currentHeading,
            text,
            isFaqItem: Boolean(currentHeading && /\?$/.test(currentHeading.trim())),
          });
        }
      }
      currentHeading = headingMatch[1].trim();
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentHeading !== null || currentLines.length > 0) {
    const text = currentLines.join('\n').trim();
    if (text || currentHeading) {
      sections.push({
        heading: currentHeading,
        text,
        isFaqItem: Boolean(currentHeading && /\?$/.test(currentHeading.trim())),
      });
    }
  }

  return sections;
}

/**
 * Chunks Markdown documents with deep awareness of document structure,
 * headings, section boundaries, and FAQ question-and-answer pairs.
 */
function chunkMarkdown(
  title: string,
  content: string,
  options: Required<ChunkerOptions>
): PassageChunk[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  const totalTokens = estimateTokenCount(trimmed);
  const isFaqDoc =
    title.toLowerCase().includes('faq') ||
    title.toLowerCase().includes('frequently asked questions');

  // Rule 1: Short, focused documents remain a single passage
  if (totalTokens <= options.targetTokens && !isFaqDoc) {
    return [
      {
        heading: null,
        content: trimmed,
        tokenCount: totalTokens,
        orderIndex: 0,
        contentHash: computePassageHash(null, trimmed),
      },
    ];
  }

  const sections = parseMarkdownSections(trimmed);

  // If no ## sections found, split by paragraphs
  if (sections.length <= 1 && (!sections[0] || !sections[0].heading)) {
    const paragraphs = trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const passages: PassageChunk[] = [];
    let currentParagraphs: string[] = [];
    let currentTokens = 0;

    for (const p of paragraphs) {
      const pTokens = estimateTokenCount(p);

      if (pTokens > options.maxTokens) {
        if (currentParagraphs.length > 0) {
          const body = currentParagraphs.join('\n\n');
          passages.push({
            heading: null,
            content: body,
            tokenCount: estimateTokenCount(body),
            orderIndex: passages.length,
            contentHash: computePassageHash(null, body),
          });
          currentParagraphs = [];
          currentTokens = 0;
        }

        const sentenceChunks = splitParagraphIntoSentenceChunks(
          p,
          options.targetTokens,
          options.maxTokens,
          options.overlapTokens
        );
        for (const sChunk of sentenceChunks) {
          passages.push({
            heading: null,
            content: sChunk,
            tokenCount: estimateTokenCount(sChunk),
            orderIndex: passages.length,
            contentHash: computePassageHash(null, sChunk),
          });
        }
      } else if (currentTokens + pTokens > options.targetTokens && currentParagraphs.length > 0) {
        const body = currentParagraphs.join('\n\n');
        passages.push({
          heading: null,
          content: body,
          tokenCount: estimateTokenCount(body),
          orderIndex: passages.length,
          contentHash: computePassageHash(null, body),
        });
        currentParagraphs = [p];
        currentTokens = pTokens;
      } else {
        currentParagraphs.push(p);
        currentTokens += pTokens;
      }
    }

    if (currentParagraphs.length > 0) {
      const body = currentParagraphs.join('\n\n');
      passages.push({
        heading: null,
        content: body,
        tokenCount: estimateTokenCount(body),
        orderIndex: passages.length,
        contentHash: computePassageHash(null, body),
      });
    }

    return passages;
  }

  // Multi-section document: group coherent sections up to targetTokens
  const passages: PassageChunk[] = [];
  let currentGroup: RawSection[] = [];
  let currentGroupTokens = 0;

  // In FAQ documents, individual questions should not be crammed together excessively
  // Cap FAQ groups at ~200-250 tokens so distinct questions retain high retrieval precision
  const effectiveTarget = isFaqDoc ? Math.min(options.targetTokens, 250) : options.targetTokens;

  function flushGroup() {
    if (currentGroup.length === 0) return;

    const headings = currentGroup.map((s) => s.heading).filter(Boolean) as string[];
    const combinedHeading = headings.length > 0 ? headings.join(' / ') : null;

    const bodyParts: string[] = [];
    for (const s of currentGroup) {
      if (s.heading) {
        bodyParts.push(`## ${s.heading}\n${s.text}`);
      } else if (s.text) {
        bodyParts.push(s.text);
      }
    }

    const combinedContent = bodyParts.join('\n\n').trim();
    const tokenCount = estimateTokenCount(combinedContent);

    passages.push({
      heading: combinedHeading,
      content: combinedContent,
      tokenCount,
      orderIndex: passages.length,
      contentHash: computePassageHash(combinedHeading, combinedContent),
    });

    currentGroup = [];
    currentGroupTokens = 0;
  }

  for (const section of sections) {
    const sectionFormatted = section.heading
      ? `## ${section.heading}\n${section.text}`
      : section.text;
    const sTokens = estimateTokenCount(sectionFormatted);

    // If a single section exceeds maxTokens, split its text by paragraphs
    if (sTokens > options.maxTokens) {
      flushGroup();

      const paragraphs = section.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      let subParagraphs: string[] = [];
      let subTokens = 0;

      for (const p of paragraphs) {
        const pTokens = estimateTokenCount(p);
        if (subTokens + pTokens > options.targetTokens && subParagraphs.length > 0) {
          const body = `## ${section.heading}\n${subParagraphs.join('\n\n')}`;
          passages.push({
            heading: section.heading,
            content: body,
            tokenCount: estimateTokenCount(body),
            orderIndex: passages.length,
            contentHash: computePassageHash(section.heading, body),
          });
          subParagraphs = [p];
          subTokens = pTokens;
        } else {
          subParagraphs.push(p);
          subTokens += pTokens;
        }
      }

      if (subParagraphs.length > 0) {
        const body = `## ${section.heading}\n${subParagraphs.join('\n\n')}`;
        passages.push({
          heading: section.heading,
          content: body,
          tokenCount: estimateTokenCount(body),
          orderIndex: passages.length,
          contentHash: computePassageHash(section.heading, body),
        });
      }
      continue;
    }

    // Accumulate sections
    if (currentGroupTokens + sTokens > effectiveTarget && currentGroup.length > 0) {
      flushGroup();
    }

    currentGroup.push(section);
    currentGroupTokens += sTokens;
  }

  flushGroup();

  // Safeguard: Merge trailing excessively small fragments (< minTokens) into previous passage
  // if combined size is within maxTokens
  if (passages.length > 1) {
    const last = passages[passages.length - 1];
    const prev = passages[passages.length - 2];

    if (last.tokenCount < options.minTokens && prev.tokenCount + last.tokenCount <= options.maxTokens) {
      prev.content = `${prev.content}\n\n${last.content}`;
      prev.heading = [prev.heading, last.heading].filter(Boolean).join(' / ');
      prev.tokenCount = estimateTokenCount(prev.content);
      prev.contentHash = computePassageHash(prev.heading, prev.content);
      passages.pop();
    }
  }

  // Re-index order
  return passages.map((p, index) => ({
    ...p,
    orderIndex: index,
  }));
}

/**
 * Detects whether raw text content represents a CSV table rather than a Markdown document.
 * Avoids misclassifying Markdown prose or headings containing commas as CSV.
 */
export function isLikelyCsv(content: string): boolean {
  if (!content || typeof content !== 'string') return false;
  const trimmed = content.trim();
  if (!trimmed) return false;

  // Markdown structural indicators: headings (#), bold field metadata (**Key:**), lists (- or *), blockquotes (>)
  if (
    /^#{1,6}\s+/m.test(trimmed) ||
    /^\*\*[^*]+:\*\*/m.test(trimmed) ||
    /^[-*]\s+[^\n]+/m.test(trimmed) ||
    /^>\s+[^\n]+/m.test(trimmed)
  ) {
    return false;
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return false;

  const header = lines[0];
  const headerCols = header.split(',').length;
  if (headerCols < 2) return false;

  // Header should not look like natural language prose with trailing punctuation
  if (/[.!?]$/.test(header)) return false;

  // Verify that subsequent non-empty rows also have comma separation
  const sampleRows = lines.slice(1, Math.min(lines.length, 6));
  if (sampleRows.length === 0) return false;

  for (const row of sampleRows) {
    if (row.split(',').length < 2) {
      return false;
    }
  }

  return true;
}

/**
 * Main chunking entry point.
 * Converts an ApprovedSchoolInfo document into structured, passage-level chunks.
 */
export function chunkApprovedInfo(
  title: string,
  content: string,
  options?: ChunkerOptions
): PassageChunk[] {
  if (!content || typeof content !== 'string' || !content.trim()) {
    return [];
  }

  const mergedOptions: Required<ChunkerOptions> = {
    targetTokens: options?.targetTokens ?? 450,
    maxTokens: options?.maxTokens ?? 550,
    overlapTokens: options?.overlapTokens ?? 50,
    minTokens: options?.minTokens ?? 60,
    isCsv: options?.isCsv !== undefined ? options.isCsv : isLikelyCsv(content),
  };

  if (mergedOptions.isCsv) {
    return chunkCsv(title, content, mergedOptions);
  }

  return chunkMarkdown(title, content, mergedOptions);
}
