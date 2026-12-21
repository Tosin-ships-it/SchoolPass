# Approved Fee Payment Methods

**Card ID:** CARD-11  
**Title:** Approved Fee Payment Methods  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Fees and payment policy  
**Review Interval:** Termly  
**Status:** Fictional reference school policy & verified SchoolPass payment flow  
**Provenance:** Verified SchoolPass Functionality (VSP — `src/lib/payments/api/initiate.ts`, `src/lib/payments/flutterwave.ts`, `src/lib/payments/offline.ts`); Cedar Grove Policy (CGP)

## Online Payments via SchoolPass (Verified SchoolPass Functionality)
- Verified parents with an active `ParentStudent` link can pay fees online in **Nigerian Naira (NGN)** through **Pay Fees** (`/pay`) using Flutterwave Standard Hosted Checkout.
- The minimum online payment amount enforced by SchoolPass is **₦1,000.00**.
- Online payments cannot exceed the student's outstanding ledger balance.
- Flutterwave hosted checkout presents the NGN payment channels enabled on the school's Flutterwave merchant account (such as card, bank transfer, or USSD).

## Offline / Bursary Payments (Cedar Grove Policy & Verified SchoolPass Functionality)
- Cedar Grove Academy also accepts approved offline fee payments at the school bursary/office (such as bank transfer or POS).
- Authorised school Staff or Admin record verified offline payments in SchoolPass (`OFFLINE_PAYMENT`), which updates the student's fee ledger.

## Sample Parent Questions
1. How can parents pay school fees at Cedar Grove Academy?
2. Can I pay school fees online through SchoolPass in Naira?
3. What is the minimum amount I can pay online through SchoolPass?
4. Can I pay less than ₦1,000 online?
5. If I pay by bank transfer or POS at the school office, will it reflect in SchoolPass?
6. Does SchoolPass allow paying more than my child's outstanding fee balance online?
7. What payment processor does SchoolPass use for online fee checkout?
8. Can an unverified parent or unlinked account initiate an online fee payment?
