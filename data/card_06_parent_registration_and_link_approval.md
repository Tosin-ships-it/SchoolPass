# SchoolPass Parent Account Registration and Link Approval

**Card ID:** CARD-06  
**Title:** SchoolPass Parent Account Registration and Link Approval  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Admissions and registration  
**Review Interval:** Termly  
**Status:** Verified SchoolPass application documentation  
**Provenance:** Verified SchoolPass Functionality (VSP — `src/app/api/auth/register/route.ts`, `src/app/api/records/link-requests/route.ts`, `src/lib/auth/store.ts`)

## Parent Self-Registration and Email Verification (Verified SchoolPass Functionality)
Parents and guardians create an account on SchoolPass using their full name, email address, and password (minimum 8 characters). After registering, parents must verify their email address via the verification link sent to their inbox before signing in.

## Requesting a Child Link and Staff Approval (Verified SchoolPass Functionality)
Verifying an email address confirms account ownership only; it does **not** grant access to any child's records. To access a child's attendance, fee balance, or arrival check-in:
1. The verified parent submits a **Student Link Request** using the child's official Student Number (`SP-YYYY-NNNN`).
2. Authorised school Staff or Admin must review and **approve** the request, creating an active `ParentStudent` link.
3. Self-service linking without staff approval is never permitted. Multiple guardians can be linked to the same student once approved by Staff or Admin.

## Sample Parent Questions
1. How do I create a parent account on SchoolPass?
2. I just verified my email—why can't I see my child's attendance and fees yet?
3. Who approves my request to link my account to my child?
4. Can I link myself to my child automatically without waiting for staff?
5. Can both mum and dad have separate SchoolPass accounts linked to the same child?
6. What do I need to submit a link request for my child?
7. What happens if my link request is still pending?
8. What is the minimum password length for a SchoolPass parent account?
