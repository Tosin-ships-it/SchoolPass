# Payment Verification, Receipts and Pending Issues

**Card ID:** CARD-12  
**Title:** Payment Verification, Receipts and Pending Issues  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Fees and payment policy  
**Review Interval:** Termly  
**Status:** Verified SchoolPass application documentation  
**Provenance:** Verified SchoolPass Functionality (VSP — `src/lib/payments/api/verify.ts`, `src/app/api/payments/webhook/route.ts`, `src/app/(parent)/pay/receipt/[reference]/`)

## How SchoolPass Verifies Online Payments (Verified SchoolPass Functionality)
1. Before redirecting a parent to Flutterwave, SchoolPass creates a `Payment` record with status `PENDING` and a unique internal reference (`SP-PAY-YYYYMMDD-XXXXXXXX`).
2. Redirecting back to SchoolPass after checkout does **not** by itself mark a payment successful.
3. SchoolPass verifies the transaction server-side against Flutterwave (on return verification and independently via signed webhook using `verif-hash`), checking status, `NGN` currency, and amount before updating `Payment.status` to `SUCCESSFUL` and crediting the student's balance.
4. Duplicate webhook deliveries are handled idempotently so a student's balance is never credited twice for the same payment.

## Receipts and Pending or Failed Transactions (Verified SchoolPass Functionality)
- Verified `SUCCESSFUL` payments have a viewable receipt at `/pay/receipt/[reference]`.
- If Flutterwave reports a transaction as still pending, SchoolPass keeps the payment `PENDING` so a subsequent webhook or verification check can confirm it.
- If a payment fails or remains unresolved, parents should check their payment history on `/pay` and contact the school office with their internal payment reference (`SP-PAY-...`).

## Sample Parent Questions
1. How does SchoolPass verify my online fee payment?
2. I finished paying on Flutterwave and got redirected—why does SchoolPass still verify it?
3. Where can I view or download my fee payment receipt?
4. What happens if Flutterwave sends the payment webhook twice—will it double-credit or mess up my record?
5. What should I do if my payment shows as Pending for a long time?
6. Does a failed payment reduce my child's fee balance?
7. What reference number should I give the bursary if a payment has an issue?
8. Does SchoolPass check the currency and amount during verification?
