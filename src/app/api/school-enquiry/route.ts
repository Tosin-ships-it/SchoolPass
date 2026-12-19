import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sendSchoolEnquiryEmail } from '@/lib/auth/email';
import {
  checkIpRateLimit,
  createRateLimitResponse,
  extractClientIp,
  recordIpFailedAttempt,
} from '@/lib/auth/rateLimit';
import { logEvent } from '@/lib/logging';

function isValidSchoolName(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 3) return false;
  const letters = trimmed.match(/[a-zA-Z]/g) ?? [];
  return letters.length >= 2;
}

function isValidFullName(value: string): boolean {
  const trimmed = value.trim();
  if (!/^[a-zA-Z\s.'-]+$/.test(trimmed)) return false;
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return false;
  return parts.every((part) => part.replace(/[^a-zA-Z]/g, '').length >= 2);
}

function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!/^[+\d\s()-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

const ALLOWED_ROLES = [
  'School Owner / Proprietor',
  'Principal / Head of School',
  'School Administrator',
  'Front Desk / Bursar',
  'Other',
] as const;

const ALLOWED_STUDENT_COUNTS = [
  'Under 100 students',
  '100 - 300 students',
  '300 - 700 students',
  '700+ students',
] as const;

const schoolEnquirySchema = z.object({
  schoolName: z
    .string()
    .trim()
    .max(150, 'School name cannot exceed 150 characters.')
    .refine(isValidSchoolName, 'Enter a valid school name (at least 3 characters).'),
  contactName: z
    .string()
    .trim()
    .max(120, 'Full name cannot exceed 120 characters.')
    .refine(isValidFullName, 'Enter your first and last name (letters only).'),
  role: z.enum(ALLOWED_ROLES, {
    errorMap: () => ({ message: 'Select your role at the school.' }),
  }),
  email: z
    .string()
    .trim()
    .max(160, 'Email address cannot exceed 160 characters.')
    .email('Enter a valid email address (e.g. name@school.edu.ng).')
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(val),
      'Enter a valid email address with a domain (e.g. name@school.edu.ng).'
    ),
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number is too long.')
    .refine(isValidPhone, 'Enter a valid phone or WhatsApp number (10 to 15 digits).'),
  studentCount: z.enum(ALLOWED_STUDENT_COUNTS, {
    errorMap: () => ({ message: 'Select approximate student count.' }),
  }),
  notes: z.string().trim().max(1500, 'Notes cannot exceed 1500 characters.').optional(),
});

export async function POST(request: NextRequest) {
  const ip = extractClientIp(request.headers);
  const rateCheck = checkIpRateLimit(ip, 'school_enquiry');
  if (!rateCheck.allowed) {
    return createRateLimitResponse(rateCheck.retryAfterSeconds);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request body.' },
      { status: 400 }
    );
  }

  const parsed = schoolEnquirySchema.safeParse(body);
  if (!parsed.success) {
    recordIpFailedAttempt(ip, 'school_enquiry');
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? '');
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        success: false,
        error: firstIssue?.message || 'Please check the highlighted fields and try again.',
        fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = await sendSchoolEnquiryEmail(parsed.data);

  if (!result.success) {
    logEvent({
      level: 'error',
      event: 'school_enquiry_submitted',
      actorType: 'system',
      entityType: 'SchoolEnquiry',
      outcome: 'failure',
    });
    return NextResponse.json(
      {
        success: false,
        error: 'Unable to send your enquiry right now. Please try again shortly.',
      },
      { status: 500 }
    );
  }

  logEvent({
    level: 'info',
    event: 'school_enquiry_submitted',
    actorType: 'system',
    entityType: 'SchoolEnquiry',
    outcome: 'success',
  });

  return NextResponse.json({ success: true });
}
