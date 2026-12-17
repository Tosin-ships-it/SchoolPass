'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { logEvent } from '@/lib/logging';
import { chunkApprovedInfo, computePassageHash } from '@/lib/ai/chunker';
import { embedPassage } from '@/lib/ai/gemini';

const SaveApprovedInfoSchema = z.object({
  id: z.string().trim().optional(),
  category: z.string().trim().min(1, 'Category is required.').max(80),
  title: z.string().trim().min(1, 'Title is required.').max(200),
  content: z.string().trim().min(1, 'Content is required.').max(20000),
  isActive: z.boolean(),
});

export interface ApprovedInfoActionResult {
  success: boolean;
  error?: string;
  embeddingSynced?: boolean;
}

async function syncPassagesForInfo(
  infoId: string,
  title: string,
  content: string
): Promise<boolean> {
  const chunks = chunkApprovedInfo(title, content);
  const prepared: Array<{
    heading: string | null;
    content: string;
    orderIndex: number;
    tokenCount: number;
    contentHash: string;
    vectorStr: string | null;
  }> = [];

  let allEmbedded = Boolean(process.env.GEMINI_API_KEY);

  for (const chunk of chunks) {
    let vectorStr: string | null = null;
    if (process.env.GEMINI_API_KEY) {
      try {
        const vec = await embedPassage(title, chunk.heading, chunk.content);
        if (vec.length > 0) {
          vectorStr = `[${vec.join(',')}]`;
        } else {
          allEmbedded = false;
        }
      } catch {
        allEmbedded = false;
      }
    }
    prepared.push({
      heading: chunk.heading,
      content: chunk.content,
      orderIndex: chunk.orderIndex,
      tokenCount: chunk.tokenCount,
      contentHash: computePassageHash(chunk.heading, chunk.content),
      vectorStr,
    });
  }

  for (const item of prepared) {
    const existingPassage = await prisma.approvedSchoolInfoPassage.findFirst({
      where: {
        infoId,
        orderIndex: item.orderIndex,
      },
      select: { id: true },
    });

    const saved = existingPassage
      ? await prisma.approvedSchoolInfoPassage.update({
          where: { id: existingPassage.id },
          data: {
            heading: item.heading,
            content: item.content,
            tokenCount: item.tokenCount,
            contentHash: item.contentHash,
          },
          select: { id: true },
        })
      : await prisma.approvedSchoolInfoPassage.create({
          data: {
            infoId,
            heading: item.heading,
            content: item.content,
            orderIndex: item.orderIndex,
            tokenCount: item.tokenCount,
            contentHash: item.contentHash,
          },
          select: { id: true },
        });

    if (item.vectorStr) {
      await prisma.$executeRaw`
        UPDATE approved_school_info_passages
        SET embedding = ${item.vectorStr}::vector
        WHERE id = ${saved.id}
      `;
    }
  }

  await prisma.approvedSchoolInfoPassage.deleteMany({
    where: {
      infoId,
      orderIndex: { gte: prepared.length },
    },
  });

  return allEmbedded;
}

export async function saveApprovedInfoAction(input: {
  id?: string;
  category: string;
  title: string;
  content: string;
  isActive: boolean;
}): Promise<ApprovedInfoActionResult> {
  const session = await getSession();
  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    return { success: false, error: 'Unauthorized.' };
  }

  const parsed = SaveApprovedInfoSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid school information entry.',
    };
  }

  const { id, category, title, content, isActive } = parsed.data;

  try {
    const record = id
      ? await prisma.approvedSchoolInfo.update({
          where: { id },
          data: {
            category,
            title,
            content,
            isActive,
            version: { increment: 1 },
          },
          select: { id: true },
        })
      : await prisma.approvedSchoolInfo.create({
          data: {
            category,
            title,
            content,
            isActive,
          },
          select: { id: true },
        });

    let embeddingSynced = false;
    try {
      embeddingSynced = await syncPassagesForInfo(record.id, title, content);
    } catch {
      embeddingSynced = false;
    }

    logEvent({
      level: 'info',
      event: id ? 'staff_approved_info_updated' : 'staff_approved_info_created',
      actorType: session.role,
      actorId: session.userId,
      entityType: 'ApprovedSchoolInfo',
      entityId: record.id,
      outcome: 'success',
      details: { embeddingSynced },
    });

    revalidatePath('/info');
    revalidatePath('/dashboard');
    return { success: true, embeddingSynced };
  } catch {
    return { success: false, error: 'Failed to save approved school information.' };
  }
}

export async function toggleApprovedInfoActiveAction(
  id: string,
  nextActive: boolean
): Promise<ApprovedInfoActionResult> {
  const session = await getSession();
  if (!session || (session.role !== 'staff' && session.role !== 'admin')) {
    return { success: false, error: 'Unauthorized.' };
  }

  if (!id.trim()) {
    return { success: false, error: 'Invalid entry ID.' };
  }

  try {
    await prisma.approvedSchoolInfo.update({
      where: { id },
      data: { isActive: nextActive },
    });

    logEvent({
      level: 'info',
      event: 'staff_approved_info_toggled',
      actorType: session.role,
      actorId: session.userId,
      entityType: 'ApprovedSchoolInfo',
      entityId: id,
      outcome: 'success',
      details: { isActive: nextActive },
    });

    revalidatePath('/info');
    revalidatePath('/dashboard');
    return { success: true };
  } catch {
    return { success: false, error: 'Failed to update entry status.' };
  }
}
