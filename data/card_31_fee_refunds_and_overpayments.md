# Fee Refunds and Overpayment Policy

**Card ID:** CARD-31  
**Title:** Fee Refunds and Overpayment Policy  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Fees and payment policy  
**Review Interval:** Termly  
**Status:** Fictional reference school policy & verified SchoolPass refund workflow  
**Provenance:** Cedar Grove Policy (CGP); Verified SchoolPass Functionality (VSP — `src/app/(staff)/payments/actions.ts`, `src/app/(staff)/payments/RefundsManager.tsx`, `src/lib/payments/ledger.ts`, `src/lib/payments/api/verify.ts`)

## Refund Eligibility (Cedar Grove Policy)
- Refunds at Cedar Grove Academy are **restricted strictly to duplicate payments and confirmed overpayments**.
- **Withdrawal from the school does not qualify for a refund.**

## How Refunds and Overpayments Work in SchoolPass (Verified SchoolPass Functionality)
- By default, SchoolPass blocks overpayments (`allowOverpayment` is disabled unless explicitly enabled by an Admin in Operational Settings).
- Refunds in SchoolPass are **Admin-only** (teaching staff and Front Desk cannot initiate or confirm refunds) and follow a two-step local tracking workflow in `/payments`:
  1. An Admin records a `PENDING` refund against a `SUCCESSFUL` payment (SchoolPass does not automatically trigger a Flutterwave API refund).
  2. After the reversal is completed and confirmed on Flutterwave, the Admin confirms the refund (`CONFIRMED`), and the student's ledger balance is adjusted upward by the confirmed refund amount.
- Cumulative refunds can never exceed the original payment amount.

## Sample Parent Questions
1. Under what circumstances can a parent receive a fee refund at Cedar Grove Academy?
2. If I withdraw my child mid-term, can I get a refund of school fees?
3. What happens if I accidentally make a duplicate fee payment?
4. Does SchoolPass normally allow paying more than my outstanding balance online?
5. Who is authorised to record and confirm refunds in SchoolPass?
6. Does recording a refund in SchoolPass automatically send money back through Flutterwave?
7. When does a student's fee balance reflect a refund in SchoolPass?
8. Can a refund exceed the original payment amount?
