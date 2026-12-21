# Student Data Privacy and Ask the School Boundary

**Card ID:** CARD-32  
**Title:** Student Data Privacy and Ask the School Boundary  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Parent communication procedure  
**Review Interval:** Annually  
**Status:** Verified Nigerian statutory context & SchoolPass privacy architecture  
**Provenance:** Sourced Nigerian Practice (SNP — Nigeria Data Protection Act 2023, Section 31: https://ndpc.gov.ng, https://cert.gov.ng, https://lawglobalhub.com); Verified SchoolPass Functionality (VSP — `src/lib/ai/api/chat.ts`, `.agent/rules/Privacy.md`)

## Nigeria Data Protection Act 2023 — Section 31 (Sourced Nigerian Practice)
Under the **Nigeria Data Protection Act (NDPA) 2023**:
- **Section 31(1):** Where a data subject is a child (under 18) or lacks legal capacity to consent, a data controller must obtain the consent of the parent or legal guardian **where consent is the lawful basis being relied upon**.
- **Section 31(4):** Subsection (1) does not apply where processing is necessary to protect vital interests, for court proceedings, or **carried out for purposes of education, medical, or social care by or under the responsibility of a professional owing a duty of confidentiality**.
- Section 31(4) is a limited exception to prior parental consent—it is **not** a blanket exemption from the NDPA 2023. Schools remain bound by data minimisation, role-based access control, security, retention limits, and data-subject rights.

## SchoolPass Ask the School Privacy Boundary (Verified SchoolPass Functionality)
Separately from statutory law, SchoolPass enforces a strict architectural boundary:
- **Ask the School** reads **only** shared `ApprovedSchoolInfo` policies and never has access to student, attendance, arrival, or payment tables.
- Queries asking for private student data (fee balances, attendance, medication, authorised collectors, or `SP-YYYY-NNNN` records) are intercepted by `isPrivateRecordInquiry` and directed to **My Child's Records** (`/records`) or **Ask the Office** (`/office`).

## Sample Parent Questions
1. Why can't Ask School tell me my child's fee balance or today's attendance?
2. Where should I check my child's private attendance and fee records?
3. Under Nigeria's NDPA 2023, does a school need fresh parental consent for every routine educational record?
4. Does Section 31(4) of the NDPA 2023 exempt schools from all data-protection duties?
5. What does Section 31(1) of the NDPA 2023 require when a school relies on consent for a child's data?
6. Does the Ask School AI have access to student database tables in SchoolPass?
7. What happens if I type a Student Number like `SP-2026-0001` into Ask School?
8. What data-protection duties still apply to schools even when educational processing does not rely on consent?
