---
trigger: always_on
description: Load when creating a new file, moving a file, or adding an import. Load when the task asks for a file path. If unsure, load.
---

# RULES_FOLDER_MAP.md

## Job
Hold the confirmed folder structure and the file paths for SchoolPass.

## Activation
Always On.

## Repo shape
```
/
├── AGENTS.md
├── .agent/
│   ├── rules/
│   └── skills/
├── data/
├── docs/
├── prisma/
│   └── migrations/
├── public/
├── scripts/
├── src/
├── tests/
│   ├── ai/
│   └── eval/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── next.config.js
```

## Application folders
```
src/
├── app/
│   ├── (parent)/
│   │   ├── arrival/
│   │   ├── ask/
│   │   ├── components/
│   │   ├── office/
│   │   ├── pay/
│   │   │   ├── receipt/
│   │   │   │   └── [reference]/
│   │   │   └── verify/
│   │   └── records/
│   ├── (staff)/
│   │   ├── dashboard/
│   │   ├── info/
│   │   ├── attendance/
│   │   ├── arrival-code/
│   │   ├── payments/
│   │   ├── reports/
│   │   ├── settings/
│   │   ├── staff-accounts/
│   │   ├── guardian-links/
│   │   └── students/
│   ├── api/
│   │   ├── arrival/
│   │   │   ├── code/
│   │   │   ├── confirm/
│   │   │   └── status/
│   │   ├── ask/
│   │   ├── auth/
│   │   │   ├── cancel-deletion/
│   │   │   ├── delete-account/
│   │   │   ├── forgot-password/
│   │   │   ├── login/
│   │   │   ├── logout/
│   │   │   ├── register/
│   │   │   ├── resend-verification/
│   │   │   ├── reset-password/
│   │   │   ├── session/
│   │   │   └── verify-email/
│   │   ├── chat/
│   │   ├── payments/
│   │   │   ├── initiate/
│   │   │   ├── portal/
│   │   │   ├── receipt/
│   │   │   │   └── [reference]/
│   │   │   ├── verify/
│   │   │   └── webhook/
│   │   ├── records/
│   │   │   ├── dashboard/
│   │   │   ├── details/
│   │   │   └── link-requests/
│   │   ├── reports/
│   │   └── school-enquiry/
│   ├── auth/
│   │   ├── components/
│   │   ├── forgot-password/
│   │   ├── login/
│   │   ├── register/
│   │   ├── reset-password/
│   │   └── verify-email/
│   ├── about/
│   ├── eval/
│   ├── for-schools/
│   ├── privacy/
│   ├── terms/
│   ├── layout.tsx
│   └── page.tsx
└── lib/
    ├── ai/
    │   └── api/
    ├── payments/
    │   └── api/
    ├── arrival/
    │   └── api/
    ├── attendance/
    ├── retention/
    ├── auth/
    ├── logging/
    ├── db/
    └── errors/
```

## Purposes
| Path | Purpose |
|---|---|
| `src/app/(parent)/ask/` | F-1 Ask the School & Parent Dashboard overview UI. |
| `src/app/(parent)/components/` | Shared parent navigation, avatar dropdown, and embedded arrival confirmation card. |
| `src/app/(parent)/records/` | F-2 My Child's Records UI. |
| `src/app/(parent)/arrival/` | F-3 Confirm Arrival UI. |
| `src/app/(parent)/pay/` | F-4 Pay Fees UI, Flutterwave return verification, and receipts. |
| `src/app/(parent)/office/` | F-5 Ask the Office UI. |
| `src/app/(staff)/dashboard/` | Staff & Admin Dashboard overview, intake table, arrival pass card, and recent activity. |
| `src/app/(staff)/info/` | Approved info list and edit. |
| `src/app/(staff)/attendance/` | Classroom attendance roll-call entry. |
| `src/app/(staff)/arrival-code/` | Daily QR and manual code gate display. |
| `src/app/(staff)/payments/` | Payment verification. |
| `src/app/(staff)/reports/` | Wrong answer reports. |
| `src/app/(staff)/settings/` | School settings. Current term and session. |
| `src/app/(staff)/staff-accounts/` | Staff accounts. |
| `src/app/(staff)/guardian-links/` | Parent-to-student links. |
| `src/app/(staff)/students/` | Intending student intake and registration UI. |
| `src/app/api/ask/` | AI answer route. Thin re-export. |
| `src/app/api/auth/` | Unified parent/staff/admin login (`login/`), logout, registration, email verification, password reset, and account deletion routes. |
| `src/app/api/chat/` | AI chat route. Checks message intent, privacy boundary, and grounding before Gemini. |
| `src/app/api/records/` | Private record dashboard summary and student link-request API routes. |
| `src/app/api/arrival/` | Daily arrival code, confirm, and status routes (`code/`, `confirm/`, `status/`). Thin re-exports. |
| `src/app/api/payments/` | Payment initiation, verification, webhook, portal, and receipt routes. Thin re-exports. |
| `src/app/api/reports/` | Wrong answer reports route. |
| `src/app/api/school-enquiry/` | Public school adoption enquiry submission route. |
| `src/app/auth/` | Unified sign-in (`/auth?view=login`, served by `login/LoginForm.tsx`; `/auth/staff-login` is only a redirect alias), registration, email verification, and password reset pages. |
| `src/app/about/` | Public About Us page. |
| `src/app/eval/` | Public, read-only Brief Two Retrieval Quality Bench evaluation report page. |
| `src/app/for-schools/` | Public For Schools page for school owners and administrators. |
| `src/app/privacy/` | Public privacy notice page. |
| `src/app/terms/` | Public terms of use page. |
| `src/lib/ai/` | Chunking (`chunker.ts`), embeddings, pgvector retrieval, and grounded answer generation. |
| `src/lib/ai/api/` | Route logic for `src/app/api/ask/`, `src/app/api/chat/`, and `src/app/api/reports/`. |
| `src/lib/payments/` | Flutterwave client, payment state, webhook, refunds. |
| `src/lib/payments/api/` | Route logic for `src/app/api/payments/`. |
| `src/lib/arrival/` | Daily gate code generation and arrival confirmation validation. |
| `src/lib/arrival/api/` | Route logic for `src/app/api/arrival/`. |
| `src/lib/attendance/` | Attendance records, term config, rollover. |
| `src/lib/retention/` | Archive and delete routines. |
| `src/lib/auth/` | Session, unified login, parent-to-student check, links. `redirects.ts` is intentionally a pure, dependency-free module (no `server-only`) so middleware and the sign-in UI can share the role-aware return-URL rules. |
| `src/lib/logging/` | Structured log writer. |
| `src/lib/db/` | Prisma client instance. |
| `src/lib/errors/` | Error strings and safe-display helper. |
| `data/` | Approved school knowledge base source Markdown and fee schedule CSV files. |
| `prisma/schema.prisma` | Prisma schema. |
| `prisma/migrations/` | PostgreSQL and `pgvector` SQL migrations. |
| `scripts/` | Knowledge-base import (`import-cards.ts`) and embedding sync (`sync-embeddings.ts`) CLI utilities. |
| `tests/ai/` | Unit tests for AI passage chunking and retrieval boundaries. |
| `tests/eval/` | RAG privacy/retrieval evaluation scripts and starter datasets. |
| `public/` | Static assets. |
| `convert-tokens.js` | Node script to convert design tokens to CSS variables. |
| `tokens.css` | Generated CSS variables from design tokens. |

## Import boundaries
| Module | May import from | May not import from |
|---|---|---|
| `src/lib/ai/` | `src/lib/db/`, `src/lib/errors/`, `src/lib/logging/` | `src/lib/payments/`, `src/lib/arrival/`, `src/lib/attendance/`, `src/lib/auth/`, `src/lib/retention/` |
| `src/lib/payments/` | `src/lib/db/`, `src/lib/errors/`, `src/lib/logging/`, `src/lib/auth/` | `src/lib/ai/` |
| `src/lib/arrival/` | `src/lib/db/`, `src/lib/errors/`, `src/lib/logging/`, `src/lib/auth/` | `src/lib/ai/` |
| `src/lib/attendance/` | `src/lib/db/`, `src/lib/errors/`, `src/lib/logging/`, `src/lib/auth/` | `src/lib/ai/` |
| `src/lib/retention/` | `src/lib/db/`, `src/lib/errors/`, `src/lib/logging/`, `src/lib/auth/` | `src/lib/ai/` |
| `src/lib/auth/` | `src/lib/db/`, `src/lib/errors/`, `src/lib/logging/` | `src/lib/ai/` |
| `src/lib/logging/` | `src/lib/db/` | `src/lib/ai/`, `src/lib/payments/`, `src/lib/arrival/`, `src/lib/attendance/`, `src/lib/auth/`, `src/lib/retention/` |
| `src/lib/db/` | none internal | everything else |
| `src/lib/errors/` | none internal | everything else |

Key rule. `src/lib/ai/` never imports any private-record module.

## Route imports
A route file under `src/app/` may import from any folder under `src/lib/`.
A route file under `src/app/(parent)/` must not import `src/lib/payments/`, `src/lib/arrival/`, `src/lib/attendance/`, or `src/lib/retention/` directly. It calls the API routes instead.
A route file under `src/app/(staff)/` may import from any `src/lib/` folder.

## Server-only modules
`src/lib/db/`, `src/lib/auth/`, `src/lib/logging/`, and `src/lib/payments/` run on the server only.
Mark each file with the `server-only` import at the top.
Reason: a client bundle must not contain the Prisma client, session secrets, or the Flutterwave secret key.

## Rules
1. One source of paths. Every file lives at a path listed here.
2. Do not invent a path. If a needed path is missing, stop and ask.
3. Shape of a new entry. Add path, purpose, and allowed importers.
4. Import check. Verify the importer is on the allowed list before adding an import.
5. Change control. Update this file in the same change as any folder change.
6. API routes are thin re-exports. Every file under `src/app/api/<feature>/route.ts` re-exports from `src/lib/<feature>/api/`. The logic lives in the feature folder, covered by that feature's Glob pattern. Reason: keeps the Glob pattern tight and the rule file loaded when the agent edits route logic.