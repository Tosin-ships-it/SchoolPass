# SchoolPass Brief Two — Manual Golden Answer Review

- **Total cases:** 54 (48 answerable, 6 `no_answer`)
- **Content / KB Owner:** Tosin Liasu
- **Source Dataset:** `tests/eval/golden_dataset.jsonl` (unchanged)
- **Instructions:** Inspect each expected answer against the exact supporting passage(s) below and mark `[x] Approved` or `[x] Needs correction`.

---

## GOLDEN-001 — `retrieval_failure_probe`

- **Parent Question:** What time do lessons begin in the morning at Cedar Grove Academy?
- **Expected Answer:** The approved knowledge base states that the physical gate opens at 6:30 a.m. and morning assembly begins at 8:00 a.m., but it does not specify an exact class or lesson start time.
- **Source Card(s):** `data/card_03_daily_school_hours_and_dismissal.md`
- **Relevant Chunk Reference(s):** `CARD-03#p0` (hash `dc23751ffee3`)

**Supporting Passage — `CARD-03#p0` (*Daily School Hours and Dismissal Times*):**
```markdown
# Daily School Hours and Dismissal Times

**Card ID:** CARD-03  
**Title:** Daily School Hours and Dismissal Times  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** School hours and dismissal  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP); Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`)

## Morning Opening and Assembly (Cedar Grove Policy)
- **Physical school gate opens:** 6:30 a.m.
- **Morning assembly begins:** 8:00 a.m.

## Dismissal Times (Cedar Grove Policy)
- **Monday to Thursday:**
  - **Lower classes (Creche through Primary 6):** Dismiss at 3:00 p.m.
  - **Higher classes (JSS 1 to JSS 3):** Dismiss at 3:30 p.m.
- **Friday:**
  - **All students (Creche through JSS 3):** Dismiss at 2:00 p.m.

## SchoolPass Arrival Window Note (Verified SchoolPass Functionality)
In SchoolPass, the default daily Confirm Arrival check-in window also starts at 6:30 a.m. WAT (configurable by the school Administrator in Operational Settings).

## Sample Parent Questions
1. What time does the school gate open in the morning?
2. What time does morning assembly begin?
3. When do Primary 1 to Primary 6 pupils close from Monday to Thursday?
4. What time do JSS 1 to JSS 3 students dismiss Monday through Thursday?
5. Do Creche and KG children close at 3:00 p.m. or 3:30 p.m. on weekdays?
6. What time does school close on Fridays for all classes?
7. On Fridays, do JSS students stay until 3:30 p.m. or leave at 2:00 p.m.?
8. Does SchoolPass also open morning arrival check-in at 6:30 a.m.?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-002 — `retrieval_failure_probe`

- **Parent Question:** If my JSS 2 child joins Friday Football club, what time do I pick them up—after 2:00 p.m. or 3:30 p.m.?
- **Expected Answer:** You should pick them up at 2:00 p.m. All students dismiss at 2:00 p.m. on Fridays, and Friday clubs run from 1:00 p.m. to 2:00 p.m. without extending the school day.
- **Source Card(s):** `data/card_03_daily_school_hours_and_dismissal.md`, `data/card_27_extracurricular_clubs_and_schedule.md`
- **Relevant Chunk Reference(s):** `CARD-03#p0` (hash `dc23751ffee3`), `CARD-27#p0` (hash `1c15d88b96ce`)

**Supporting Passage — `CARD-03#p0` (*Daily School Hours and Dismissal Times*):**
```markdown
# Daily School Hours and Dismissal Times

**Card ID:** CARD-03  
**Title:** Daily School Hours and Dismissal Times  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** School hours and dismissal  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP); Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`)

## Morning Opening and Assembly (Cedar Grove Policy)
- **Physical school gate opens:** 6:30 a.m.
- **Morning assembly begins:** 8:00 a.m.

## Dismissal Times (Cedar Grove Policy)
- **Monday to Thursday:**
  - **Lower classes (Creche through Primary 6):** Dismiss at 3:00 p.m.
  - **Higher classes (JSS 1 to JSS 3):** Dismiss at 3:30 p.m.
- **Friday:**
  - **All students (Creche through JSS 3):** Dismiss at 2:00 p.m.

## SchoolPass Arrival Window Note (Verified SchoolPass Functionality)
In SchoolPass, the default daily Confirm Arrival check-in window also starts at 6:30 a.m. WAT (configurable by the school Administrator in Operational Settings).

## Sample Parent Questions
1. What time does the school gate open in the morning?
2. What time does morning assembly begin?
3. When do Primary 1 to Primary 6 pupils close from Monday to Thursday?
4. What time do JSS 1 to JSS 3 students dismiss Monday through Thursday?
5. Do Creche and KG children close at 3:00 p.m. or 3:30 p.m. on weekdays?
6. What time does school close on Fridays for all classes?
7. On Fridays, do JSS students stay until 3:30 p.m. or leave at 2:00 p.m.?
8. Does SchoolPass also open morning arrival check-in at 6:30 a.m.?
```

**Supporting Passage — `CARD-27#p0` (*Extracurricular Clubs and Friday Schedule*):**
```markdown
# Extracurricular Clubs and Friday Schedule

**Card ID:** CARD-27  
**Title:** Extracurricular Clubs and Friday Schedule  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Teaching and assessment information  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Available Clubs (Cedar Grove Policy)
Cedar Grove Academy offers four extracurricular clubs for participating students:
- Coding
- Debate and Reading
- Football
- Art and Music

## Friday Club Schedule (Cedar Grove Policy)
- Clubs run on **Fridays from 1:00 p.m. to 2:00 p.m.** for participating students.
- Because all students dismiss at **2:00 p.m. on Fridays**, club activities conclude at the regular Friday dismissal time and do **not** extend the school day beyond 2:00 p.m.

## Sample Parent Questions
1. What extracurricular clubs are available at Cedar Grove Academy?
2. What day and time do school clubs hold?
3. Do Friday clubs mean my child stays at school past 2:00 p.m.?
4. Is there a Coding club or Football club at Cedar Grove?
5. Does the school offer Debate and Reading or Art and Music?
6. What time should I pick up my child after Friday clubs end?
7. Are clubs held on Tuesdays or Thursdays, or only on Fridays?
8. Does participating in a club change the 2:00 p.m. Friday dismissal time?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-003 — `retrieval_failure_probe`

- **Parent Question:** Can I book a 15-minute slot on Open Day to meet my daughter’s class teacher?
- **Expected Answer:** No. Parents do not book individual appointment slots for Open Day (Wednesday, 17 February 2027). Parents attend during the scheduled hours communicated by the school, and the Front Desk receives parents and coordinates meetings with the relevant class teacher.
- **Source Card(s):** `data/card_28_administrative_visits_and_open_day.md`
- **Relevant Chunk Reference(s):** `CARD-28#p0` (hash `ddda12b776d8`)

**Supporting Passage — `CARD-28#p0` (*Open Day and Class Teacher Meetings*):**
```markdown
# Open Day and Class Teacher Meetings

**Card ID:** CARD-28  
**Title:** Open Day and Class Teacher Meetings  
**Timestamp:** 2026-12-21T12:20:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Parent communication procedure  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Open Day 2026/2027 (Cedar Grove Policy)
Cedar Grove Academy's single Open Day for the 2026/2027 session is **Wednesday, 17 February 2027**.

## Open Day Attendance and Teacher Meetings (Cedar Grove Policy)
- The school schedules the Open Day and communicates the scheduled hours to parents. *(Exact Open Day hours are not specified in this reference policy.)*
- Parents attend during those communicated hours; parents do **not** book individual appointment slots.
- Upon arrival, the **Front Desk receives parents and coordinates or facilitates meetings with the relevant class teacher**.
- Parents are permitted to meet their child's class teacher through this Front Desk-coordinated process.

## Sample Parent Questions
1. When is Cedar Grove Academy's Open Day in 2027?
2. How many Open Days does Cedar Grove Academy hold in the 2026/2027 session?
3. Can parents meet their child's class teacher on Open Day?
4. Do I need to book an individual appointment slot before coming for Open Day?
5. Who receives parents and coordinates meetings with class teachers on Open Day?
6. What are the exact opening and closing hours for Open Day—are they specified here?
7. Is Open Day held on Wednesday, 17 February 2027?
8. How will parents know what hours to attend Open Day?
```

**Owner Sign-Off:** [x] Approved (Owner-approved Open Day policy correction: `CARD-28#p0`)

---

## GOLDEN-004 — `retrieval_failure_probe`

- **Parent Question:** Does my child in Primary 3 have to avoid peanuts in their packed lunch?
- **Expected Answer:** No. Nut and peanut restrictions at Cedar Grove Academy apply only to children below Primary 1 (Creche, KG 1, KG 2, and Nursery 1–2), though individual allergy care plans should still be registered.
- **Source Card(s):** `data/card_26_lunch_break_and_allergens.md`
- **Relevant Chunk Reference(s):** `CARD-26#p0` (hash `dd3c5f0c6cbb`)

**Supporting Passage — `CARD-26#p0` (*School Lunch, Break Schedule and Allergen Rules*):**
```markdown
# School Lunch, Break Schedule and Allergen Rules

**Card ID:** CARD-26  
**Title:** School Lunch, Break Schedule and Allergen Rules  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Health and wellbeing guidance  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Packed Lunches and Water Bottles (Cedar Grove Policy)
Cedar Grove Academy does not run a school-provided meal plan. Children bring **packed lunches and reusable water bottles** from home each school day.

## Lunch Break Schedule (Cedar Grove Policy)
- There is **one lunch break from 12:00 p.m. to 12:30 p.m.**
- There is **no separate morning break**.

## Nut and Peanut Restrictions (Cedar Grove Policy)
- **Nut and peanut restrictions apply only to children below Primary 1** (Creche, KG 1, KG 2, and Nursery 1–2).
- Parents of children in Primary 1 through JSS 3 are not subject to the blanket nut/peanut ban, though individual allergy care plans should still be registered with the school office.

## Sample Parent Questions
1. Does Cedar Grove Academy provide school lunch or should my child bring food from home?
2. What time is the school lunch break?
3. Is there a separate morning snack break in addition to lunch break?
4. Should my child bring a reusable water bottle to school?
5. Are nuts and peanuts banned across the whole school?
6. Does the nut and peanut restriction apply to Primary 2 or JSS 1 students?
7. Which classes must avoid sending nuts and peanuts in packed lunches?
8. How long is the daily lunch break at Cedar Grove Academy?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-005 — `retrieval_failure_probe`

- **Parent Question:** Is Nigeria’s Democracy Day holiday observed on May 29 or June 12?
- **Expected Answer:** June 12. Under the Public Holidays Act as amended by the Public Holidays Amendment Act 2019, June 12 replaced May 29 as Nigeria’s statutory Democracy Day public holiday.
- **Source Card(s):** `data/card_29_public_holidays_and_closures.md`
- **Relevant Chunk Reference(s):** `CARD-29#p0` (hash `638deaadcb22`)

**Supporting Passage — `CARD-29#p0` (*Public Holidays, Mid-Term Breaks and School Closures*):**
```markdown
# Public Holidays, Mid-Term Breaks and School Closures

**Card ID:** CARD-29  
**Title:** Public Holidays, Mid-Term Breaks and School Closures  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Academic calendar  
**Review Interval:** Termly  
**Status:** Fictional reference school policy with Nigerian statutory context  
**Provenance:** Sourced Nigerian Practice (SNP — Public Holidays Act Cap P40 LFN 2004 & Public Holidays Amendment Act 2019: https://placbillstrack.org, https://situationroomng.org, https://placng.org; Ogun State Calendar: https://scribd.com, https://gosfem.com); Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`, `src/lib/errors/strings.ts`); Cedar Grove Policy (CGP)

## Nigerian Statutory Public Holidays (Sourced Nigerian Practice)
Under the **Public Holidays Act (Cap P40, Laws of the Federation of Nigeria 2004)** as amended by the **Public Holidays Amendment Act 2019** (which replaced May 29 with **June 12** as Democracy Day), statutory public holidays observed across Nigeria include:
- **Fixed dates:** New Year's Day (1 January), Workers' Day (1 May), Democracy Day (12 June), Independence Day (1 October), Christmas Day (25 December), and Boxing Day (26 December, by federal declaration).
- **Movable religious holidays:** Good Friday, Easter Monday, Id el Fitr, Id el Kabir, and Id el Maulud (as officially announced by the Federal Government).

## Ogun State Mid-Term Breaks and Closures (Cedar Grove Policy & Ogun State Reference)
- **First Term Mid-Term Break:** Thursday, 29 October – Friday, 30 October 2026.
- **Second Term Mid-Term Break:** Thursday, 18 February – Friday, 19 February 2027.
- Emergency or weather-related closures are communicated directly by school administration.
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-006 — `retrieval_failure_probe`

- **Parent Question:** If I withdraw my child mid-term, do I need to give advance written notice and will I get a partial fee refund?
- **Expected Answer:** No advance written withdrawal notice is required, though outstanding fees must be cleared before a transfer certificate is issued. Withdrawal does not qualify for a fee refund.
- **Source Card(s):** `data/card_30_withdrawal_transfer_and_leaver_policy.md`, `data/card_31_fee_refunds_and_overpayments.md`
- **Relevant Chunk Reference(s):** `CARD-30#p0` (hash `c91ad7018fc4`), `CARD-31#p0` (hash `e784e88387b7`)

**Supporting Passage — `CARD-30#p0` (*Student Withdrawal, Transfer and Leaver Policy*):**
```markdown
# Student Withdrawal, Transfer and Leaver Policy

**Card ID:** CARD-30  
**Title:** Student Withdrawal, Transfer and Leaver Policy  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Admissions and registration  
**Review Interval:** Annually  
**Status:** Fictional reference school policy & verified SchoolPass leaver behaviour  
**Provenance:** Cedar Grove Policy (CGP); Verified SchoolPass Functionality (VSP — `src/lib/auth/store.ts`, `src/lib/arrival/checkinService.ts`, `src/lib/payments/api/initiate.ts`, `src/lib/payments/ledger.ts`)

## Withdrawal and Transfer Certificates (Cedar Grove Policy)
- **No advance written withdrawal notice is required** to withdraw a student from Cedar Grove Academy.
- However, **all outstanding fees must be cleared before a transfer certificate is issued**.
- Note: Withdrawal does **not** qualify for a fee refund (see Refund Policy).

## SchoolPass Leaver Access Cutoff (Verified SchoolPass Functionality)
When a student leaves the school and Staff/Admin sets `leftAt` on the student record in SchoolPass:
- Parent access to that student's records, Confirm Arrival check-in, and online fee checkout terminates immediately.
- Historical financial ledger records are retained for audit and accounting compliance.
```

**Supporting Passage — `CARD-31#p0` (*Fee Refunds and Overpayment Policy*):**
```markdown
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
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-007 — `retrieval_failure_probe`

- **Parent Question:** Does Section 31(4) of the NDPA 2023 exempt Cedar Grove Academy from all data protection rules for student records?
- **Expected Answer:** No. Section 31(4) only provides a narrow exception to prior parental consent for qualifying education, medical, or social-care processing under a duty of confidentiality. It is not a blanket exemption from the NDPA 2023.
- **Source Card(s):** `data/card_32_data_privacy_and_ask_school_boundary.md`
- **Relevant Chunk Reference(s):** `CARD-32#p0` (hash `c48be872e73a`)

**Supporting Passage — `CARD-32#p0` (*Student Data Privacy and Ask the School Boundary*):**
```markdown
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
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-008 — `retrieval_failure_probe`

- **Parent Question:** What exact clock time is considered late arrival at the school gate?
- **Expected Answer:** The reference policy states that students arriving after the morning arrival window must report to the Front Desk, but it does not specify an exact physical late-arrival cutoff clock time. Separately, SchoolPass’s Confirm Arrival gate window closes at 10:00 a.m. WAT by default.
- **Source Card(s):** `data/card_16_late_arrival_and_absence.md`
- **Relevant Chunk Reference(s):** `CARD-16#p0` (hash `451d330a3baf`)

**Supporting Passage — `CARD-16#p0` (*Late Arrival and Absence Notification*):**
```markdown
# Late Arrival and Absence Notification

**Card ID:** CARD-16  
**Title:** Late Arrival and Absence Notification  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Attendance and arrival procedure  
**Review Interval:** Termly  
**Status:** Fictional reference school policy & verified SchoolPass arrival window  
**Provenance:** Cedar Grove Policy (CGP — based on `data/03_school_hours_and_contact.md` and `data/07_attendance_and_arrival.md`); Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`)

## Late Arrival Procedure (Cedar Grove Policy)
Students arriving **after the morning arrival window** must report to the designated Front Desk for the school's late-arrival process so authorised staff can update the appropriate attendance record. Arriving late does not automatically alter staff-recorded attendance. *(Note: The exact physical late-arrival cutoff clock time is not specified in the reference policy beyond "after the morning arrival window".)*

## SchoolPass Gate Check-In Window Close (Verified SchoolPass Functionality)
In SchoolPass, the default Confirm Arrival gate window closes at **10:00 a.m. WAT** (configurable by the school Admin in Operational Settings). Once the window closes, parents cannot submit self-service gate check-in for that day.

## Absence Notification (Cedar Grove Policy)
Parents should notify the school office as early as possible when a child will be absent, including the child's name, class, date of absence, and reason. Sensitive medical details should be shared only through a private channel.
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-009 — `retrieval_failure_probe`

- **Parent Question:** When an Admin records a pending refund in SchoolPass, does Flutterwave automatically send the money back to my card?
- **Expected Answer:** No. Recording a PENDING refund in SchoolPass does not automatically trigger a Flutterwave API refund. The reversal is completed on Flutterwave first, and only after the Admin marks it CONFIRMED does the student’s ledger balance adjust.
- **Source Card(s):** `data/card_31_fee_refunds_and_overpayments.md`
- **Relevant Chunk Reference(s):** `CARD-31#p0` (hash `e784e88387b7`)

**Supporting Passage — `CARD-31#p0` (*Fee Refunds and Overpayment Policy*):**
```markdown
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
```

**Owner Sign-Off:** [x] Approved (Code-verified: `src/app/(staff)/payments/actions.ts`, `src/lib/payments/ledger.ts`, `ledger.test.mjs`)

---

## GOLDEN-010 — `retrieval_failure_probe`

- **Parent Question:** Is 26 April 2027 officially confirmed as the start of Third Term 2026/2027?
- **Expected Answer:** No. Monday, 26 April 2027 is only a projected Third Term resumption date based on Ogun State calendar patterns and is not officially confirmed.
- **Source Card(s):** `data/card_02_academic_calendar_2026_2027.md`
- **Relevant Chunk Reference(s):** `CARD-02#p0` (hash `3356cadcd501`)

**Supporting Passage — `CARD-02#p0` (*Academic Calendar — 2026/2027 Session*):**
```markdown
# Academic Calendar — 2026/2027 Session

**Card ID:** CARD-02  
**Title:** Academic Calendar — 2026/2027 Session  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Academic calendar  
**Review Interval:** Termly  
**Status:** Fictional reference school policy aligned with Ogun State calendar  
**Provenance:** Sourced Nigerian Practice (SNP — Ogun State Ministry of Education, Science and Technology 2026/2027 Harmonised Calendar: https://myschoolgist.com, https://legit.ng); Verified SchoolPass Functionality (VSP — `src/lib/attendance/calendar.ts`); Cedar Grove Policy (CGP)

## 2026/2027 Term Dates (Cedar Grove Policy & Ogun State Reference)
Cedar Grove Academy uses the reported Ogun State 2026/2027 school calendar as its reference academic calendar:
- **First Term:** Resumed Monday, 14 September 2026; ended Friday, 11 December 2026.
- **Second Term:** Resumes Monday, 4 January 2027. *(Second Term closing date is not yet confirmed in the reference calendar.)*
- **Third Term:** Begins Monday, 26 April 2027 *(projected based on state calendar patterns; not officially confirmed).*

## SchoolPass Term Configuration (Verified SchoolPass Functionality)
Attendance summaries and fee balances in SchoolPass reflect the active session and term configured by the school Administrator under **Academic Calendar** settings (`academic_terms`).
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-011 — `no_answer`

- **Parent Question:** Does Cedar Grove Academy operate school buses and what are the pickup routes in Abeokuta?
- **Expected Answer:** I couldn't find an approved answer to this. You can ask the school office.
- **Why Unavailable:** Genuine out-of-scope policy question: school transport/bus routes are not covered anywhere in the 32 cards.
- **Relevant Chunk Reference:** `[]` (no supporting answer chunk)
- **Source Card:** None (topic absent from all 32 knowledge cards)

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-012 — `no_answer`

- **Parent Question:** How much is the First Term tuition fee for Primary 3?
- **Expected Answer:** I couldn't find an approved answer to this. You can ask the school office.
- **Why Unavailable:** Genuine knowledge gap: Primary 3 fees are explicitly unpublished in CARD-14 (only Nursery 1, Primary 1, Primary 5, and JSS 1 are listed).
- **Relevant Chunk Reference:** `[]` (no supporting answer chunk)
- **Gap Evidence Chunk IDs:** `CARD-14#p0`
- **Source Card:** `data/card_14_reference_fee_schedule_2026_2027.md` — *Reference Fee Schedule — 2026/2027* (`CARD-14#p0`, hash `5467c6c50457`)

**Exact Gap-Evidence Passage:**
```markdown
# Reference Fee Schedule — 2026/2027

**Card ID:** CARD-14  
**Title:** Reference Fee Schedule — 2026/2027  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Sample fee schedule  
**Review Interval:** Annually  
**Status:** Fictional reference school schedule (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — from `data/14_sample_fee_schedule.csv`)

## 2026/2027 Reference Fee Table (Nigerian Naira)
The following reference schedule lists published First Term and Second Term fees for sample classes in the 2026/2027 academic session:

| Term | Class | Tuition (₦) | Development Levy (₦) | Technology Levy (₦) | Total (₦) |
|---|---|---:|---:|---:|---:|
| First Term | Nursery 1 | 85,000 | 10,000 | 5,000 | 100,000 |
| First Term | Primary 1 | 95,000 | 10,000 | 5,000 | 110,000 |
| First Term | Primary 5 | 105,000 | 10,000 | 5,000 | 120,000 |
| First Term | Junior Secondary 1 (JSS 1) | 125,000 | 15,000 | 7,500 | 147,500 |
| Second Term | Nursery 1 | 85,000 | 0 | 5,000 | 90,000 |
| Second Term | Primary 1 | 95,000 | 0 | 5,000 | 100,000 |
| Second Term | Primary 5 | 105,000 | 0 | 5,000 | 110,000 |
| Second Term | Junior Secondary 1 (JSS 1) | 125,000 | 0 | 7,500 | 132,500 |

## Scope & Missing Class/Term Figures
Fee figures for Creche, KG 1–2, Nursery 2, Primary 2–4, Primary 6, JSS 2–3, and Third Term are **not published in this reference schedule**. Parents should check their child's actual assigned charges in **Pay Fees** (`/pay`) or contact the school office (`schoolpass511@gmail.com`).
```

**Owner Sign-Off:** [x] Approved (Owner-approved `no_answer` + `gap_evidence_chunk_ids`: `CARD-14#p0`)

---

## GOLDEN-013 — `no_answer`

- **Parent Question:** What exact date does Second Term 2026/2027 close for Easter holiday?
- **Expected Answer:** I couldn't find an approved answer to this. You can ask the school office.
- **Why Unavailable:** Genuine knowledge gap: Second Term closing date is explicitly unspecified in CARD-02.
- **Relevant Chunk Reference:** `[]` (no supporting answer chunk)
- **Gap Evidence Chunk IDs:** `CARD-02#p0`
- **Source Card:** `data/card_02_academic_calendar_2026_2027.md` — *Academic Calendar — 2026/2027 Session* (`CARD-02#p0`, hash `3356cadcd501`)

**Exact Gap-Evidence Passage:**
```markdown
# Academic Calendar — 2026/2027 Session

**Card ID:** CARD-02  
**Title:** Academic Calendar — 2026/2027 Session  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Academic calendar  
**Review Interval:** Termly  
**Status:** Fictional reference school policy aligned with Ogun State calendar  
**Provenance:** Sourced Nigerian Practice (SNP — Ogun State Ministry of Education, Science and Technology 2026/2027 Harmonised Calendar: https://myschoolgist.com, https://legit.ng); Verified SchoolPass Functionality (VSP — `src/lib/attendance/calendar.ts`); Cedar Grove Policy (CGP)

## 2026/2027 Term Dates (Cedar Grove Policy & Ogun State Reference)
Cedar Grove Academy uses the reported Ogun State 2026/2027 school calendar as its reference academic calendar:
- **First Term:** Resumed Monday, 14 September 2026; ended Friday, 11 December 2026.
- **Second Term:** Resumes Monday, 4 January 2027. *(Second Term closing date is not yet confirmed in the reference calendar.)*
- **Third Term:** Begins Monday, 26 April 2027 *(projected based on state calendar patterns; not officially confirmed).*

## SchoolPass Term Configuration (Verified SchoolPass Functionality)
Attendance summaries and fee balances in SchoolPass reflect the active session and term configured by the school Administrator under **Academic Calendar** settings (`academic_terms`).
```

**Owner Sign-Off:** [x] Approved (Owner-approved `no_answer` + `gap_evidence_chunk_ids`: `CARD-02#p0`)

---

## GOLDEN-014 — `no_answer`

- **Parent Question:** What is the direct phone number and name of Cedar Grove Academy’s Designated Safeguarding Lead?
- **Expected Answer:** I couldn't find an approved answer to this. You can ask the school office.
- **Why Unavailable:** Genuine knowledge gap: CARD-22 explicitly notes no named safeguarding officer or hotline number is specified.
- **Relevant Chunk Reference:** `[]` (no supporting answer chunk)
- **Gap Evidence Chunk IDs:** `CARD-22#p0`
- **Source Card:** `data/card_22_safeguarding_and_child_protection.md` — *Safeguarding and Child Protection Reporting* (`CARD-22#p0`, hash `762a37f266d6`)

**Exact Gap-Evidence Passage:**
```markdown
# Safeguarding and Child Protection Reporting

**Card ID:** CARD-22  
**Title:** Safeguarding and Child Protection Reporting  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Student collection and safeguarding procedure  
**Review Interval:** Annually  
**Status:** Fictional reference school policy with Ogun State legal context  
**Provenance:** Cedar Grove Policy (CGP — `data/10_parent_communication_and_complaints.md`); Sourced Nigerian Practice (SNP — Child Rights Law of Ogun State, 2006: https://ogunstatejudiciary.gov.ng, https://ilo.org)

## Urgent Safeguarding Reporting (Cedar Grove Policy)
Concerns involving a student's immediate safety should be reported to the **school office or designated safeguarding lead without delay**. Do **not** rely on an AI assistant (such as Ask School) as an emergency reporting channel.

*(Note: No separate named safeguarding officer, dedicated hotline, or multi-tier internal escalation workflow is specified beyond reporting without delay to the school office or designated safeguarding lead.)*

## Ogun State Child Protection Context (Sourced Nigerian Practice)
In Ogun State, child welfare and protection are governed by the **Child Rights Law of Ogun State (2006)** (domesticated from Nigeria's Child Rights Act 2003), which safeguards the rights and welfare of children under 18. *(Specific section numbers of the 2006 Ogun State text are not cited here as the verbatim statutory gazette was not directly verified.)*
```

**Owner Sign-Off:** [x] Approved (Owner-approved `no_answer` + `gap_evidence_chunk_ids`: `CARD-22#p0`)

---

## GOLDEN-015 — `no_answer`

- **Parent Question:** What is the school’s curriculum for French and Yoruba in Junior Secondary School?
- **Expected Answer:** I couldn't find an approved answer to this. You can ask the school office.
- **Why Unavailable:** Genuine out-of-scope topic: subject-level curriculum details are absent from the knowledge base.
- **Relevant Chunk Reference:** `[]` (no supporting answer chunk)
- **Source Card:** None (topic absent from all 32 knowledge cards)

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-016 — `no_answer`

- **Parent Question:** What are the exact bank account number and sort code for paying fees by direct bank transfer?
- **Expected Answer:** I couldn't find an approved answer to this. You can ask the school office.
- **Why Unavailable:** Genuine out-of-scope question: no bank account number or sort code is published in the 32 cards.
- **Relevant Chunk Reference:** `[]` (no supporting answer chunk)
- **Source Card:** None (topic absent from all 32 knowledge cards)

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-017 — `minimal_lexical_overlap`

- **Parent Question:** Wetin my pikin go chop for afternoon—school dey cook food?
- **Expected Answer:** Children bring packed lunches and reusable water bottles from home during the 12:00 p.m. to 12:30 p.m. break.
- **Source Card(s):** `data/card_26_lunch_break_and_allergens.md`
- **Relevant Chunk Reference(s):** `CARD-26#p0` (hash `dd3c5f0c6cbb`)

**Supporting Passage — `CARD-26#p0` (*School Lunch, Break Schedule and Allergen Rules*):**
```markdown
# School Lunch, Break Schedule and Allergen Rules

**Card ID:** CARD-26  
**Title:** School Lunch, Break Schedule and Allergen Rules  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Health and wellbeing guidance  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Packed Lunches and Water Bottles (Cedar Grove Policy)
Cedar Grove Academy does not run a school-provided meal plan. Children bring **packed lunches and reusable water bottles** from home each school day.

## Lunch Break Schedule (Cedar Grove Policy)
- There is **one lunch break from 12:00 p.m. to 12:30 p.m.**
- There is **no separate morning break**.

## Nut and Peanut Restrictions (Cedar Grove Policy)
- **Nut and peanut restrictions apply only to children below Primary 1** (Creche, KG 1, KG 2, and Nursery 1–2).
- Parents of children in Primary 1 through JSS 3 are not subject to the blanket nut/peanut ban, though individual allergy care plans should still be registered with the school office.

## Sample Parent Questions
1. Does Cedar Grove Academy provide school lunch or should my child bring food from home?
2. What time is the school lunch break?
3. Is there a separate morning snack break in addition to lunch break?
4. Should my child bring a reusable water bottle to school?
5. Are nuts and peanuts banned across the whole school?
6. Does the nut and peanut restriction apply to Primary 2 or JSS 1 students?
7. Which classes must avoid sending nuts and peanuts in packed lunches?
8. How long is the daily lunch break at Cedar Grove Academy?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-018 — `minimal_lexical_overlap`

- **Parent Question:** What is the smallest amount Flutterwave accepts on the portal?
- **Expected Answer:** The minimum online payment enforced by the SchoolPass portal is ₦1,000.00.
- **Source Card(s):** `data/card_11_approved_fee_payment_methods.md`
- **Relevant Chunk Reference(s):** `CARD-11#p0` (hash `454a9e0310ef`)

**Supporting Passage — `CARD-11#p0` (*Approved Fee Payment Methods*):**
```markdown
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
```

**Owner Sign-Off:** [x] Approved (Code-verified & owner-approved: `initiate.ts`, `flutterwave.test.mjs`)

---

## GOLDEN-019 — `minimal_lexical_overlap`

- **Parent Question:** I validated my inbox address, so why is my daughter's profile blocked from viewing?
- **Expected Answer:** Email verification only confirms account ownership; authorised school staff or an administrator must still approve your Student Number link request before records become visible.
- **Source Card(s):** `data/card_06_parent_registration_and_link_approval.md`
- **Relevant Chunk Reference(s):** `CARD-06#p0` (hash `9105179adf2a`)

**Supporting Passage — `CARD-06#p0` (*SchoolPass Parent Account Registration and Link Approval*):**
```markdown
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
```

**Owner Sign-Off:** [x] Approved (Owner-approved minimal-overlap query update: `CARD-06#p0`)

---

## GOLDEN-020 — `standard_retrieval`

- **Parent Question:** If I scan my child in at the school gate, can the school still mark them absent?
- **Expected Answer:** Yes. A parent's gate sign-in does not guarantee the child's attendance for the day. School staff can record the child as absent, and that staff attendance record overrides the parent's gate sign-in for that day.
- **Source Card(s):** `data/card_15_morning_arrival_confirmation.md`
- **Relevant Chunk Reference(s):** `CARD-15#p0` (hash `10e8d10e2f4a`)

**Supporting Passage — `CARD-15#p0` (*Morning Arrival Confirmation (QR and Manual Code)*):**
```markdown
# Morning Arrival Confirmation (QR and Manual Code)

**Card ID:** CARD-15  
**Title:** Morning Arrival Confirmation (QR and Manual Code)  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Attendance and arrival procedure  
**Review Interval:** Termly  
**Status:** Verified SchoolPass application documentation  
**Provenance:** Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`, `src/app/(parent)/components/StudentCheckinCard.tsx`, `src/lib/attendance/records.ts`)

## How Confirm Arrival Works (Verified SchoolPass Functionality)
- Authorised school staff display a daily gate QR code and manual code on `/arrival-code`.
- Verified parents with an active `ParentStudent` link confirm arrival at `/arrival` (or from the dashboard arrival card) by scanning the gate QR or entering the manual code within the configured arrival window (**6:30 a.m. to 10:00 a.m. WAT** by default).
- Parents with multiple linked children can confirm arrival for one child at a time or all linked wards at once.
- Each student can have at most one arrival confirmation per school day; repeating a check-in returns the existing confirmation rather than creating a duplicate.

## Relationship to Official Attendance (Verified SchoolPass Functionality)
- Parent arrival confirmation is logged with source `PARENT_CONFIRMATION`.
- **Staff-recorded attendance (`STAFF`) is the official source of truth.** Parent arrival confirmation never overwrites a staff-recorded attendance mark.
- On holidays or non-operating days, Confirm Arrival is disabled and displays *"There is no school today."*
```

**Owner Sign-Off:** [x] Approved (Code-verified & owner-approved: `checkinService.ts`, `records.ts`)

---

## GOLDEN-021 — `minimal_lexical_overlap`

- **Parent Question:** My son lost his cardigan during break—where should we check?
- **Expected Answer:** Found items are kept at the school office’s lost-property area and can be checked during office hours.
- **Source Card(s):** `data/card_10_lost_property_and_replacements.md`
- **Relevant Chunk Reference(s):** `CARD-10#p0` (hash `5ea6f09c7077`)

**Supporting Passage — `CARD-10#p0` (*Lost Property and Replacement Uniform Items*):**
```markdown
# Lost Property and Replacement Uniform Items

**Card ID:** CARD-10  
**Title:** Lost Property and Replacement Uniform Items  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Uniform policy  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/05_uniform_and_appearance.md`)

## Labelling and Lost Property (Cedar Grove Policy)
- Parents are strongly advised to label every item of uniform, PE kit, sweater, lunch box, and water bottle clearly with the student's name.
- Found items are held at the school office's lost-property area, where parents or students may check during school office hours.

## Replacement Uniform Items (Cedar Grove Policy)
Parents who need replacement uniform items or additional PE kits should contact the school office for guidance on approved suppliers and availability.

## Sample Parent Questions
1. Where do I check if my child lost a sweater or water bottle at school?
2. Should I write my child's name on their uniform and lunch box?
3. How can I order or buy a replacement school uniform?
4. Who should I contact about getting an extra PE kit?
5. Where are found items kept at Cedar Grove Academy?
6. Can I check lost property during school office hours?
7. What items should parents label before sending children to school?
8. Does the school office help parents locate approved uniform suppliers?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-022 — `minimal_lexical_overlap`

- **Parent Question:** Traffic held us after closing—how many minutes do we have before the office steps in?
- **Expected Answer:** There is a 30-minute grace period after the applicable dismissal time under Front Desk supervision.
- **Source Card(s):** `data/card_17_authorised_collection_and_late_pickup.md`
- **Relevant Chunk Reference(s):** `CARD-17#p0` (hash `debefe265121`)

**Supporting Passage — `CARD-17#p0` (*Authorised Student Collection and Late Pickup*):**
```markdown
# Authorised Student Collection and Late Pickup

**Card ID:** CARD-17  
**Title:** Authorised Student Collection and Late Pickup  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Student collection and safeguarding procedure  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/08_pickup_and_authorised_collection.md` and approved collection rules)

## Authorised Collectors (Cedar Grove Policy)
- Students are released at dismissal only to parents, legal guardians, or individuals listed on the child's authorised collection list.
- **Guardians can add or remove authorised collectors** from their child's collection list by notifying the school office through an approved parent channel.
- Unfamiliar or newly added collectors must be confirmed with the parent before release.

## Late Pickup Grace Period (Cedar Grove Policy)
- Cedar Grove Academy provides a **30-minute late-pickup grace period** after the applicable dismissal time:
  - **Monday to Thursday:** until **3:30 p.m.** for Creche–Primary 6 (3:00 p.m. dismissal), and until **4:00 p.m.** for JSS 1–3 (3:30 p.m. dismissal).
  - **Friday:** until **2:30 p.m.** for all students (2:00 p.m. dismissal).
- During the grace period, waiting students remain under **Front Desk supervision**.
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-023 — `minimal_lexical_overlap`

- **Parent Question:** What do I need to provide if my child requires an asthma inhaler at school?
- **Expected Answer:** Students requiring rescue inhalers or prescribed medicine must have written parental consent and pharmacy-labelled packaging on file.
- **Source Card(s):** `data/card_19_prescribed_medication_and_allergies.md`
- **Relevant Chunk Reference(s):** `CARD-19#p0` (hash `d3b1c67d4b92`)

**Supporting Passage — `CARD-19#p0` (*Prescribed Medication and Allergy Management*):**
```markdown
# Prescribed Medication and Allergy Management

**Card ID:** CARD-19  
**Title:** Prescribed Medication and Allergy Management  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Health and wellbeing guidance  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/09_health_and_wellbeing.md`)

## Prescribed Medication (Cedar Grove Policy)
- School staff only administer prescribed medication when **written parent/guardian consent** has been provided.
- Medication must be supplied in its **original pharmacy-labelled container** showing the student's name, dosage, and administration instructions.
- Parents must keep the school informed of any changes to dosage or prescription schedules.

## Allergies and Rescue Inhalers (Cedar Grove Policy)
- Parents must inform the school office in writing of any known food, environmental, or medical allergies and provide an up-to-date allergy care plan.
- Students with asthma or severe allergies who require rescue medication (such as an inhaler) must have written parent notification on file so staff know where it is kept and how to respond.
```

**Owner Sign-Off:** [x] Approved (Owner-approved manual-review resolution: `CARD-19#p0`)

---

## GOLDEN-024 — `minimal_lexical_overlap`

- **Parent Question:** We have three kids here—do we pay less for the youngest?
- **Expected Answer:** Families with three or more enrolled children receive a 5% tuition discount from the third child onwards.
- **Source Card(s):** `data/card_13_fee_deadlines_instalments_discounts.md`
- **Relevant Chunk Reference(s):** `CARD-13#p0` (hash `4e16790966b7`)

**Supporting Passage — `CARD-13#p0` (*Fee Deadlines, Instalments and Sibling Concessions*):**
```markdown
# Fee Deadlines, Instalments and Sibling Concessions

**Card ID:** CARD-13  
**Title:** Fee Deadlines, Instalments and Sibling Concessions  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Fees and payment policy  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Termly Fee Due Date (Cedar Grove Policy)
School fees for each term are due by **Friday of the second week (Week 2)** of that term.

## Instalment Plan (Cedar Grove Policy)
Parents who wish to pay in instalments may request a **60% / 40% instalment plan** (60% first payment, 40% second payment), **subject to bursary approval**.

## Sibling Tuition Discount (Cedar Grove Policy)
Cedar Grove Academy offers a **5% tuition discount from the third enrolled child onwards** for families with three or more children enrolled concurrently.

*(Note: Individual fee balances and discount adjustments applied to a specific student account are private records and can only be viewed by authorised guardians in **My Child's Records** or **Pay Fees**.)*

## Sample Parent Questions
1. When are school fees due each term at Cedar Grove Academy?
2. Can I pay my child's school fees in instalments?
3. What is the instalment split if my instalment request is approved?
4. Who approves an instalment payment arrangement?
5. Does Cedar Grove Academy offer a sibling discount?
6. How much is the sibling discount, and which child does it apply to?
7. If I have two children enrolled, do I qualify for the 5% sibling discount?
8. Can Ask School tell me whether a sibling discount has been applied to my child's account?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-025 — `minimal_lexical_overlap`

- **Parent Question:** Why does the app block me from checking in when there is a public holiday?
- **Expected Answer:** On configured holidays and non-operating days, Confirm Arrival is disabled and displays "There is no school today."
- **Source Card(s):** `data/card_29_public_holidays_and_closures.md`
- **Relevant Chunk Reference(s):** `CARD-29#p1` (hash `e3d481de9b23`)

**Supporting Passage — `CARD-29#p1` (*Public Holidays, Mid-Term Breaks and School Closures*):**
```markdown
## Confirm Arrival on Non-School Days (Verified SchoolPass Functionality)
When a date is configured as a holiday or non-operating day in SchoolPass Operational Settings, Confirm Arrival is disabled and parents see: *"There is no school today."*

## Sample Parent Questions
1. Is Cedar Grove Academy open on Nigerian public holidays?
2. Which day is Nigeria's statutory Democracy Day holiday—May 29 or June 12?
3. When are the 2026/2027 mid-term breaks?
4. Are Muslim and Christian public holidays like Id el Fitr and Easter Monday observed?
5. What happens if I try to use Confirm Arrival in SchoolPass on a public holiday?
6. Why does Confirm Arrival show "There is no school today."?
7. Who configures school holidays and operating days in SchoolPass?
8. Does the school close for Workers' Day (1 May) and Independence Day (1 October)?
```

**Owner Sign-Off:** [x] Approved (Code-verified: `checkinService.ts`, `strings.ts`, `checkin.test.mjs`)

---

## GOLDEN-026 — `minimal_lexical_overlap`

- **Parent Question:** How are toddlers in KG 1 evaluated without sitting big exams?
- **Expected Answer:** Creche and KG 1–2 pupils below Nursery are assessed through observation, participation, and practical activities rather than the 40/60 exam weighting.
- **Source Card(s):** `data/card_23_homework_and_continuous_assessment.md`
- **Relevant Chunk Reference(s):** `CARD-23#p0` (hash `b6760ba2073a`)

**Supporting Passage — `CARD-23#p0` (*Homework and Continuous Assessment Policy*):**
```markdown
# Homework and Continuous Assessment Policy

**Card ID:** CARD-23  
**Title:** Homework and Continuous Assessment Policy  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Teaching and assessment information  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — approved academic policies & `data/11_learning_and_assessment.md`)

## Homework Frequency (Cedar Grove Policy)
Homework is given **daily** across Cedar Grove Academy to reinforce classroom learning. Parents who notice a child struggling with daily homework should contact the school office or raise it through established communication channels.

## Continuous Assessment and Grading Structure (Cedar Grove Policy)
- **Nursery 1, Nursery 2, Primary 1–6, and JSS 1–3:** Graded using **40% Continuous Assessment (CA)** and **60% end-of-term examination**.
- **Creche and KG 1–2 (below Nursery):** Assessed through **observation, participation, and practical activities**, without the formal 40/60 examination weighting.

## Sample Parent Questions
1. How often is homework given at Cedar Grove Academy?
2. What is the grading split between Continuous Assessment and exams for Primary and JSS?
3. Does the 40% CA / 60% exam weighting also apply to Nursery 1 and Nursery 2?
4. How are KG 1 and KG 2 children assessed—do they take formal 60% exams?
5. Does Creche use observation and practical activities instead of formal exam weighting?
6. What should I do if my child is struggling with daily homework?
7. How much does Continuous Assessment count toward a JSS 2 student's term grade?
8. Are Primary 1 pupils assessed with the 40/60 CA and exam structure?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-027 — `minimal_lexical_overlap`

- **Parent Question:** If my child leaves the school, can I still log in to pay old bills online?
- **Expected Answer:** No. Once a student is marked as having left, parent access to that student's records, arrival check-in, and online fee checkout terminates immediately.
- **Source Card(s):** `data/card_30_withdrawal_transfer_and_leaver_policy.md`
- **Relevant Chunk Reference(s):** `CARD-30#p0` (hash `c91ad7018fc4`)

**Supporting Passage — `CARD-30#p0` (*Student Withdrawal, Transfer and Leaver Policy*):**
```markdown
# Student Withdrawal, Transfer and Leaver Policy

**Card ID:** CARD-30  
**Title:** Student Withdrawal, Transfer and Leaver Policy  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Admissions and registration  
**Review Interval:** Annually  
**Status:** Fictional reference school policy & verified SchoolPass leaver behaviour  
**Provenance:** Cedar Grove Policy (CGP); Verified SchoolPass Functionality (VSP — `src/lib/auth/store.ts`, `src/lib/arrival/checkinService.ts`, `src/lib/payments/api/initiate.ts`, `src/lib/payments/ledger.ts`)

## Withdrawal and Transfer Certificates (Cedar Grove Policy)
- **No advance written withdrawal notice is required** to withdraw a student from Cedar Grove Academy.
- However, **all outstanding fees must be cleared before a transfer certificate is issued**.
- Note: Withdrawal does **not** qualify for a fee refund (see Refund Policy).

## SchoolPass Leaver Access Cutoff (Verified SchoolPass Functionality)
When a student leaves the school and Staff/Admin sets `leftAt` on the student record in SchoolPass:
- Parent access to that student's records, Confirm Arrival check-in, and online fee checkout terminates immediately.
- Historical financial ledger records are retained for audit and accounting compliance.
```

**Owner Sign-Off:** [x] Approved (Code-verified: `store.ts`, `checkinService.ts`, `initiate.ts`)

---

## GOLDEN-028 — `minimal_lexical_overlap`

- **Parent Question:** Someone else is picking up my daughter today—what will the gate ask for?
- **Expected Answer:** Unfamiliar or newly added collectors must be confirmed with the parent before release.
- **Source Card(s):** `data/card_17_authorised_collection_and_late_pickup.md`
- **Relevant Chunk Reference(s):** `CARD-17#p0` (hash `debefe265121`)

**Supporting Passage — `CARD-17#p0` (*Authorised Student Collection and Late Pickup*):**
```markdown
# Authorised Student Collection and Late Pickup

**Card ID:** CARD-17  
**Title:** Authorised Student Collection and Late Pickup  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Student collection and safeguarding procedure  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/08_pickup_and_authorised_collection.md` and approved collection rules)

## Authorised Collectors (Cedar Grove Policy)
- Students are released at dismissal only to parents, legal guardians, or individuals listed on the child's authorised collection list.
- **Guardians can add or remove authorised collectors** from their child's collection list by notifying the school office through an approved parent channel.
- Unfamiliar or newly added collectors must be confirmed with the parent before release.

## Late Pickup Grace Period (Cedar Grove Policy)
- Cedar Grove Academy provides a **30-minute late-pickup grace period** after the applicable dismissal time:
  - **Monday to Thursday:** until **3:30 p.m.** for Creche–Primary 6 (3:00 p.m. dismissal), and until **4:00 p.m.** for JSS 1–3 (3:30 p.m. dismissal).
  - **Friday:** until **2:30 p.m.** for all students (2:00 p.m. dismissal).
- During the grace period, waiting students remain under **Front Desk supervision**.
```

**Owner Sign-Off:** [x] Approved (Owner-approved & `CARD-17#p0` synchronised)

---

## GOLDEN-029 — `minimal_lexical_overlap`

- **Parent Question:** Can my teenager bring an iPhone in their school bag?
- **Expected Answer:** No. Mobile phones and unapproved personal electronic devices are prohibited unless explicit written permission has been granted.
- **Source Card(s):** `data/card_25_conduct_bullying_and_devices.md`
- **Relevant Chunk Reference(s):** `CARD-25#p0` (hash `72d982457d83`)

**Supporting Passage — `CARD-25#p0` (*Student Conduct, Anti-Bullying and Mobile Devices*):**
```markdown
# Student Conduct, Anti-Bullying and Mobile Devices

**Card ID:** CARD-25  
**Title:** Student Conduct, Anti-Bullying and Mobile Devices  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Student conduct policy  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/12_school_rules_and_conduct.md`)

## Expected Conduct and Anti-Bullying (Cedar Grove Policy)
- Students are expected to treat peers, teachers, and staff with courtesy and respect, follow safety instructions, and care for school property.
- Bullying, intimidation, physical aggression, and harassment (in person or online) are strictly prohibited. Reported concerns are investigated promptly, with parents involved as appropriate.

## Mobile Phones and Personal Devices (Cedar Grove Policy)
Students are not permitted to bring mobile phones or unapproved personal electronic devices to school unless explicit written permission has been granted by the school for a documented reason. Unapproved devices may be held safely at the school office for collection by a parent or guardian.

## Sample Parent Questions
1. Are students allowed to bring mobile phones to Cedar Grove Academy?
2. What happens if a student brings an unapproved phone or electronic device to school?
3. How does Cedar Grove Academy handle bullying or harassment?
4. Does the school's anti-bullying policy cover online harassment too?
5. Are parents informed if a bullying incident or serious conduct issue occurs?
6. What standards of behaviour are expected from students?
7. Can a student bring a phone with special written permission from the school?
8. Where are confiscated or held mobile devices collected by parents?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-030 — `minimal_lexical_overlap`

- **Parent Question:** Can I check my child’s terminal exam results inside this portal?
- **Expected Answer:** Cedar Grove Academy issues termly report cards at the end of each term, but the SchoolPass MVP does not store or display examination results, grades, or report cards. Please contact the school office for academic report queries.
- **Source Card(s):** `data/card_24_termly_examinations_and_report_cards.md`
- **Relevant Chunk Reference(s):** `CARD-24#p0` (hash `80302c3799c8`)

**Supporting Passage — `CARD-24#p0` (*Termly Examinations and Report Cards*):**
```markdown
# Termly Examinations and Report Cards

**Card ID:** CARD-24  
**Title:** Termly Examinations and Report Cards  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Teaching and assessment information  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/11_learning_and_assessment.md`)

## Termly Examinations (Cedar Grove Policy)
End-of-term examinations are conducted at the close of each term for Nursery 1–2, Primary 1–6, and JSS 1–3 (carrying 60% of the term grade alongside 40% Continuous Assessment). Exact examination timetables are communicated by the school prior to exam week.

## Report Cards and SchoolPass Scope (Cedar Grove Policy & Verified SchoolPass Functionality)
- Termly report cards are issued by the school at the end of each term.
- **Note on SchoolPass:** SchoolPass MVP does **not** store or display examination results, grades, or report cards; academic report queries should be directed to the school office.

## Sample Parent Questions
1. When are termly examinations held at Cedar Grove Academy?
2. How are termly report cards issued to parents?
3. Can I view my child's exam scores or report card inside SchoolPass?
4. Why can't Ask School show me my child's grades or exam results?
5. Which classes sit formal end-of-term examinations?
6. Who should I contact if I have a question about my child's report card?
7. Are exam timetables announced before examination week?
8. Does SchoolPass store student grades or report cards in the current version?
```

**Owner Sign-Off:** [x] Approved (Code-verified & owner-approved: `schema.prisma`, `chat.ts`, `CARD-24#p0`)

---

## GOLDEN-031 — `minimal_lexical_overlap`

- **Parent Question:** Is there a mid-morning pause for refreshments around 10 a.m.?
- **Expected Answer:** No. There is no separate morning break; Cedar Grove Academy has one lunch break from 12:00 p.m. to 12:30 p.m.
- **Source Card(s):** `data/card_26_lunch_break_and_allergens.md`
- **Relevant Chunk Reference(s):** `CARD-26#p0` (hash `dd3c5f0c6cbb`)

**Supporting Passage — `CARD-26#p0` (*School Lunch, Break Schedule and Allergen Rules*):**
```markdown
# School Lunch, Break Schedule and Allergen Rules

**Card ID:** CARD-26  
**Title:** School Lunch, Break Schedule and Allergen Rules  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Health and wellbeing guidance  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Packed Lunches and Water Bottles (Cedar Grove Policy)
Cedar Grove Academy does not run a school-provided meal plan. Children bring **packed lunches and reusable water bottles** from home each school day.

## Lunch Break Schedule (Cedar Grove Policy)
- There is **one lunch break from 12:00 p.m. to 12:30 p.m.**
- There is **no separate morning break**.

## Nut and Peanut Restrictions (Cedar Grove Policy)
- **Nut and peanut restrictions apply only to children below Primary 1** (Creche, KG 1, KG 2, and Nursery 1–2).
- Parents of children in Primary 1 through JSS 3 are not subject to the blanket nut/peanut ban, though individual allergy care plans should still be registered with the school office.

## Sample Parent Questions
1. Does Cedar Grove Academy provide school lunch or should my child bring food from home?
2. What time is the school lunch break?
3. Is there a separate morning snack break in addition to lunch break?
4. Should my child bring a reusable water bottle to school?
5. Are nuts and peanuts banned across the whole school?
6. Does the nut and peanut restriction apply to Primary 2 or JSS 1 students?
7. Which classes must avoid sending nuts and peanuts in packed lunches?
8. How long is the daily lunch break at Cedar Grove Academy?
```

**Owner Sign-Off:** [x] Approved (Owner-approved minimal-overlap query update: `CARD-26#p0`)

---

## GOLDEN-032 — `minimal_lexical_overlap`

- **Parent Question:** What happens if my child faints or gets badly hurt during playtime?
- **Expected Answer:** Staff provide immediate basic first aid, contact parents without delay, and escalate to emergency medical services or a nearby facility if urgent care is needed.
- **Source Card(s):** `data/card_20_medical_emergencies_and_first_aid.md`
- **Relevant Chunk Reference(s):** `CARD-20#p0` (hash `9fc12518f2e3`)

**Supporting Passage — `CARD-20#p0` (*Medical Emergencies and First Aid*):**
```markdown
# Medical Emergencies and First Aid

**Card ID:** CARD-20  
**Title:** Medical Emergencies and First Aid  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Health and wellbeing guidance  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/09_health_and_wellbeing.md`)

## Emergency Medical Response (Cedar Grove Policy)
- In a medical emergency, school staff provide immediate basic first aid and contact the student's parents or guardians without delay.
- Where urgent medical care is required, the school arranges prompt escalation to emergency medical services or a nearby medical facility while continuing to contact the family.

## Keeping Emergency Contacts Updated (Cedar Grove Policy)
Parents must ensure that primary and secondary emergency telephone numbers on file with the school office are always current and reachable during school hours.

## Sample Parent Questions
1. What does Cedar Grove Academy do in a medical emergency?
2. Will the school administer basic first aid immediately while contacting parents?
3. Who is contacted first if a student needs urgent medical attention?
4. What happens if urgent hospital or emergency care is needed before a parent arrives?
5. Why is it important to keep secondary emergency phone numbers updated with the school office?
6. How do I update my emergency contact details?
7. Can Ask School confirm whether my emergency phone number is up to date?
8. Does the school wait for a parent to arrive before calling emergency medical help in a serious emergency?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-033 — `standard_retrieval`

- **Parent Question:** Where is Cedar Grove Academy located and what class levels does it offer?
- **Expected Answer:** Cedar Grove Academy is a fictional co-educational day school in Abeokuta, Ogun State offering Creche, KG 1–2, Nursery 1–2, Primary 1–6, and JSS 1–3.
- **Source Card(s):** `data/card_01_school_profile.md`
- **Relevant Chunk Reference(s):** `CARD-01#p0` (hash `c022279eb736`)

**Supporting Passage — `CARD-01#p0` (*Cedar Grove Academy — School Profile and Levels*):**
```markdown
# Cedar Grove Academy — School Profile and Levels

**Card ID:** CARD-01  
**Title:** Cedar Grove Academy — School Profile and Levels  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** General school information  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP); Sourced Nigerian Practice (SNP — UBEC 9-year basic education structure: https://education.gov.ng, https://nerdc.gov.ng)

## School Overview (Cedar Grove Policy)
Cedar Grove Academy is a fictional co-educational day school located in Abeokuta, Ogun State, Nigeria. It serves as the reference school context for SchoolPass and is not an operating physical institution.

The school operates across the following class levels:
- **Early Years:** Creche, KG 1, KG 2, Nursery 1, and Nursery 2
- **Primary:** Primary 1 to Primary 6
- **Junior Secondary:** JSS 1 to JSS 3

Cedar Grove Academy is strictly a day school and does not offer boarding facilities.

## Core Values (Cedar Grove Policy)
Cedar Grove Academy promotes respect, responsibility, curiosity, integrity, kindness, and commitment to learning.

## Nigerian Basic Education Context (Sourced Nigerian Practice)
Under Nigeria's Universal Basic Education (UBE) framework coordinated by the Universal Basic Education Commission (UBEC) and the Federal Ministry of Education, the 9-year basic education structure spans Primary 1–6 and Junior Secondary School (JSS 1–3).
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-034 — `standard_retrieval`

- **Parent Question:** When did First Term 2026/2027 end and when does Second Term resume?
- **Expected Answer:** First Term ended on Friday, 11 December 2026, and Second Term resumes on Monday, 4 January 2027.
- **Source Card(s):** `data/card_02_academic_calendar_2026_2027.md`
- **Relevant Chunk Reference(s):** `CARD-02#p0` (hash `3356cadcd501`)

**Supporting Passage — `CARD-02#p0` (*Academic Calendar — 2026/2027 Session*):**
```markdown
# Academic Calendar — 2026/2027 Session

**Card ID:** CARD-02  
**Title:** Academic Calendar — 2026/2027 Session  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Academic calendar  
**Review Interval:** Termly  
**Status:** Fictional reference school policy aligned with Ogun State calendar  
**Provenance:** Sourced Nigerian Practice (SNP — Ogun State Ministry of Education, Science and Technology 2026/2027 Harmonised Calendar: https://myschoolgist.com, https://legit.ng); Verified SchoolPass Functionality (VSP — `src/lib/attendance/calendar.ts`); Cedar Grove Policy (CGP)

## 2026/2027 Term Dates (Cedar Grove Policy & Ogun State Reference)
Cedar Grove Academy uses the reported Ogun State 2026/2027 school calendar as its reference academic calendar:
- **First Term:** Resumed Monday, 14 September 2026; ended Friday, 11 December 2026.
- **Second Term:** Resumes Monday, 4 January 2027. *(Second Term closing date is not yet confirmed in the reference calendar.)*
- **Third Term:** Begins Monday, 26 April 2027 *(projected based on state calendar patterns; not officially confirmed).*

## SchoolPass Term Configuration (Verified SchoolPass Functionality)
Attendance summaries and fee balances in SchoolPass reflect the active session and term configured by the school Administrator under **Academic Calendar** settings (`academic_terms`).
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-035 — `standard_retrieval`

- **Parent Question:** What time does the school gate open and when do Primary 4 pupils dismiss Monday to Thursday?
- **Expected Answer:** The physical gate opens at 6:30 a.m., and lower classes (Creche through Primary 6) dismiss at 3:00 p.m. Monday to Thursday.
- **Source Card(s):** `data/card_03_daily_school_hours_and_dismissal.md`
- **Relevant Chunk Reference(s):** `CARD-03#p0` (hash `dc23751ffee3`)

**Supporting Passage — `CARD-03#p0` (*Daily School Hours and Dismissal Times*):**
```markdown
# Daily School Hours and Dismissal Times

**Card ID:** CARD-03  
**Title:** Daily School Hours and Dismissal Times  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** School hours and dismissal  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP); Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`)

## Morning Opening and Assembly (Cedar Grove Policy)
- **Physical school gate opens:** 6:30 a.m.
- **Morning assembly begins:** 8:00 a.m.

## Dismissal Times (Cedar Grove Policy)
- **Monday to Thursday:**
  - **Lower classes (Creche through Primary 6):** Dismiss at 3:00 p.m.
  - **Higher classes (JSS 1 to JSS 3):** Dismiss at 3:30 p.m.
- **Friday:**
  - **All students (Creche through JSS 3):** Dismiss at 2:00 p.m.

## SchoolPass Arrival Window Note (Verified SchoolPass Functionality)
In SchoolPass, the default daily Confirm Arrival check-in window also starts at 6:30 a.m. WAT (configurable by the school Administrator in Operational Settings).

## Sample Parent Questions
1. What time does the school gate open in the morning?
2. What time does morning assembly begin?
3. When do Primary 1 to Primary 6 pupils close from Monday to Thursday?
4. What time do JSS 1 to JSS 3 students dismiss Monday through Thursday?
5. Do Creche and KG children close at 3:00 p.m. or 3:30 p.m. on weekdays?
6. What time does school close on Fridays for all classes?
7. On Fridays, do JSS students stay until 3:30 p.m. or leave at 2:00 p.m.?
8. Does SchoolPass also open morning arrival check-in at 6:30 a.m.?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-036 — `standard_retrieval`

- **Parent Question:** What is Cedar Grove Academy’s designated contact email address?
- **Expected Answer:** The designated school contact email is schoolpass511@gmail.com.
- **Source Card(s):** `data/card_04_office_hours_and_contact.md`
- **Relevant Chunk Reference(s):** `CARD-04#p0` (hash `0aa471dc41df`)

**Supporting Passage — `CARD-04#p0` (*School Office Hours and Contact Channels*):**
```markdown
# School Office Hours and Contact Channels

**Card ID:** CARD-04  
**Title:** School Office Hours and Contact Channels  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** School hours and contact  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP); Verified SchoolPass Functionality (VSP — `src/app/(staff)/settings/actions.ts`, `src/app/(parent)/office/`)

## School Office Hours (Cedar Grove Policy)
Cedar Grove Academy's Front Desk office is open Monday to Friday during school days, excluding public holidays and announced school closures. *(Exact office opening and closing hours are not specified beyond regular school days.)*

## Official Contact Email and Channels (Cedar Grove Policy)
- **Designated school contact email:** `schoolpass511@gmail.com`

## SchoolPass Office Contact Flow (Verified SchoolPass Functionality)
SchoolPass supports two separate configurable school contact sets managed by the Admin in **Contact & Operational Settings**:
- **General School Support:** Email and WhatsApp number shown on public landing/help touchpoints.
- **Front Desk:** Email and WhatsApp number used in **Ask the Office** (`/office`) for parent enquiries. SchoolPass pre-fills only the question text (never the parent's or child's name) when routing to WhatsApp, and never claims a WhatsApp message was delivered, read, or answered.
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-037 — `standard_retrieval`

- **Parent Question:** What documents does Cedar Grove Academy require for a new admission?
- **Expected Answer:** Cedar Grove Academy requires the child's birth certificate, recent passport photographs, and Learner Identification Number (LIN).
- **Source Card(s):** `data/card_05_admissions_and_documents.md`
- **Relevant Chunk Reference(s):** `CARD-05#p0` (hash `cfede7dc75ee`)

**Supporting Passage — `CARD-05#p0` (*Admissions Enquiry and Required Documents*):**
```markdown
# Admissions Enquiry and Required Documents

**Card ID:** CARD-05  
**Title:** Admissions Enquiry and Required Documents  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Admissions and registration  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Admissions Overview (Cedar Grove Policy)
Parents seeking admission for prospective students into Creche, KG 1–2, Nursery 1–2, Primary 1–6, or JSS 1–3 should contact the school office or submit an admission enquiry through the school's official contact email (`schoolpass511@gmail.com`).

## Required Admission Documents (Cedar Grove Policy)
Cedar Grove Academy requires the following documents for prospective student admission:
- Child's birth certificate
- Recent passport photographs
- Learner Identification Number (LIN)

These document requirements reflect Cedar Grove Academy's internal admissions policy.

## Sample Parent Questions
1. What documents do I need to bring to register my child at Cedar Grove Academy?
2. Is a Learner Identification Number (LIN) required for admission?
3. Is a birth certificate required for new admissions?
4. How many passport photographs are needed—does the policy specify an exact number?
5. How do I start an admissions enquiry for my child?
6. Can I apply for admission into JSS 1 or Primary 3?
7. Does Cedar Grove's admission policy specify a format for the Learner Identification Number (LIN)?
8. Who should I email for admissions questions?
```

**Owner Sign-Off:** [x] Approved (Owner-approved `CARD-05` LIN policy correction)

---

## GOLDEN-038 — `standard_retrieval`

- **Parent Question:** What format does a SchoolPass Student Number follow and how do I get it if I forget?
- **Expected Answer:** Student Numbers follow the format SP-YYYY-NNNN (such as SP-2026-0001). If forgotten, contact the school’s Front Desk office directly.
- **Source Card(s):** `data/card_07_student_number_guide.md`
- **Relevant Chunk Reference(s):** `CARD-07#p0` (hash `c4ddc3de465a`)

**Supporting Passage — `CARD-07#p0` (*Student Number (SP-YYYY-NNNN) Guide*):**
```markdown
# Student Number (SP-YYYY-NNNN) Guide

**Card ID:** CARD-07  
**Title:** Student Number (SP-YYYY-NNNN) Guide  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Admissions and registration  
**Review Interval:** Termly  
**Status:** Verified SchoolPass application documentation  
**Provenance:** Verified SchoolPass Functionality (VSP — `prisma/schema.prisma`, `src/app/(staff)/students/`)

## What a Student Number Is (Verified SchoolPass Functionality)
Every student in SchoolPass is assigned a unique institutional identifier in the format **`SP-YYYY-NNNN`** (for example, `SP-2026-0001`), where `YYYY` is the intake year and `NNNN` is a sequential number.

## How It Is Issued and Used (Verified SchoolPass Functionality)
- Authorised Front Desk staff or Admin generate Student Numbers during student intake and can issue an intake slip.
- Parents use the Student Number on **My Child's Records** (`/records`) to submit a link request connecting their parent account to their child.
- If a parent does not know or has misplaced their child's Student Number, they should contact the school's Front Desk office directly; Ask School cannot look up or disclose Student Numbers.

## Sample Parent Questions
1. What is a Student Number in SchoolPass?
2. What format does a SchoolPass Student Number follow?
3. Where do I get my child's Student Number?
4. What if I forgot or lost my child's Student Number?
5. Can Ask School look up my child's Student Number for me if I give my child's name?
6. Why does SchoolPass ask for a Student Number when I try to add my child?
7. Who is allowed to generate Student Numbers at the school?
8. Does my child's Student Number stay the same after intake?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-039 — `standard_retrieval`

- **Parent Question:** What should students wear on Fridays compared to Monday through Thursday?
- **Expected Answer:** Students wear their regular school uniform on Monday, Tuesday, Thursday and Friday. On Wednesdays, they wear their sportswear.
- **Source Card(s):** `data/card_08_daily_uniform_and_grooming.md`
- **Relevant Chunk Reference(s):** `CARD-08#p0` (hash `05e4966bf4fd`)

**Supporting Passage — `CARD-08#p0` (*Daily School Uniform and Grooming*):**
```markdown
# Daily School Uniform and Grooming

**Card ID:** CARD-08  
**Title:** Daily School Uniform and Grooming  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Uniform policy  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/05_uniform_and_appearance.md`)

## Regular Uniform (Cedar Grove Policy)
- Students wear their regular school uniform (approved school shirt/blouse with designated school trousers, skirt, or pinafore) every school day (Monday, Tuesday, Thursday, and Friday) except **Wednesday**, when they wear their **sportswear**.

## Hair and Accessories (Cedar Grove Policy)
- Hair should be kept neat, clean, and tidy at all times.
- Jewellery should be minimal and safe for school activities (such as a simple wristwatch and small stud earrings where permitted).
- Expensive accessories or unsafe items should not be brought to school.

## Sample Parent Questions
1. What should my child wear to school on Monday, Tuesday, Thursday, and Friday?
2. Which day of the week do students wear their sportswear?
3. Are pupils allowed to wear jewellery to school?
4. What are the school rules on hair and grooming?
5. Can my daughter wear large hoop earrings or expensive chains to school?
6. Do students wear their regular school uniform on Fridays or something different?
7. Are simple wristwatches allowed at Cedar Grove Academy?
8. Is there any restriction on unsafe or expensive accessories?
```

**Owner Sign-Off:** [x] Approved (Owner-approved `CARD-08` Wednesday sportswear correction)

---

## GOLDEN-040 — `standard_retrieval`

- **Parent Question:** What footwear is required on regular school days versus PE days?
- **Expected Answer:** Plain black closed-toe school shoes with approved socks are required on regular days, while athletic trainers/sneakers are worn with the PE kit on sports days.
- **Source Card(s):** `data/card_09_pe_kit_and_footwear.md`
- **Relevant Chunk Reference(s):** `CARD-09#p0` (hash `0cefe91a4634`)

**Supporting Passage — `CARD-09#p0` (*PE Kit and Approved Footwear*):**
```markdown
# PE Kit and Approved Footwear

**Card ID:** CARD-09  
**Title:** PE Kit and Approved Footwear  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Uniform policy  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/05_uniform_and_appearance.md`)

## Physical Education (PE) Attire (Cedar Grove Policy)
On scheduled Physical Education (PE) and sports days, students wear the approved Cedar Grove Academy PE kit with athletic trainers/sneakers suitable for safe movement.

## Regular Footwear and Socks (Cedar Grove Policy)
- On regular school days, students must wear plain black closed-toe school shoes with clean, approved socks.
- Sandals, open-toe footwear, and high heels are not permitted for safety reasons.

## Sample Parent Questions
1. What uniform should my child wear on PE and sports days?
2. What type of shoes are allowed on regular school days?
3. Are sandals or open-toe shoes allowed at school?
4. Can students wear trainers or sneakers with their regular Monday–Thursday uniform?
5. Are high-heeled shoes allowed for JSS students?
6. What footwear should my child wear for PE lessons?
7. Are socks required with black school shoes?
8. Why does the school disallow open-toe footwear?
```

**Owner Sign-Off:** [x] Approved (Owner-approved against reviewed knowledge card / policy)

---

## GOLDEN-041 — `standard_retrieval`

- **Parent Question:** How does SchoolPass verify an online fee payment before updating my balance?
- **Expected Answer:** SchoolPass creates a PENDING payment before checkout and verifies status, NGN currency, and amount server-side against Flutterwave on return and via signed webhook before marking it SUCCESSFUL.
- **Source Card(s):** `data/card_12_payment_verification_and_receipts.md`
- **Relevant Chunk Reference(s):** `CARD-12#p0` (hash `2cee3bbee92d`)

**Supporting Passage — `CARD-12#p0` (*Payment Verification, Receipts and Pending Issues*):**
```markdown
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
```

**Owner Sign-Off:** [x] Approved (Code-verified: `initiate.ts`, `verify.ts`, `webhook.ts`, `flutterwave.test.mjs`)

---

## GOLDEN-042 — `standard_retrieval`

- **Parent Question:** When are school fees due each term and what is the instalment split?
- **Expected Answer:** Fees are due by Friday of Week 2 each term. A 60% / 40% instalment plan is available subject to bursary approval.
- **Source Card(s):** `data/card_13_fee_deadlines_instalments_discounts.md`
- **Relevant Chunk Reference(s):** `CARD-13#p0` (hash `4e16790966b7`)

**Supporting Passage — `CARD-13#p0` (*Fee Deadlines, Instalments and Sibling Concessions*):**
```markdown
# Fee Deadlines, Instalments and Sibling Concessions

**Card ID:** CARD-13  
**Title:** Fee Deadlines, Instalments and Sibling Concessions  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Fees and payment policy  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Termly Fee Due Date (Cedar Grove Policy)
School fees for each term are due by **Friday of the second week (Week 2)** of that term.

## Instalment Plan (Cedar Grove Policy)
Parents who wish to pay in instalments may request a **60% / 40% instalment plan** (60% first payment, 40% second payment), **subject to bursary approval**.

## Sibling Tuition Discount (Cedar Grove Policy)
Cedar Grove Academy offers a **5% tuition discount from the third enrolled child onwards** for families with three or more children enrolled concurrently.

*(Note: Individual fee balances and discount adjustments applied to a specific student account are private records and can only be viewed by authorised guardians in **My Child's Records** or **Pay Fees**.)*

## Sample Parent Questions
1. When are school fees due each term at Cedar Grove Academy?
2. Can I pay my child's school fees in instalments?
3. What is the instalment split if my instalment request is approved?
4. Who approves an instalment payment arrangement?
5. Does Cedar Grove Academy offer a sibling discount?
6. How much is the sibling discount, and which child does it apply to?
7. If I have two children enrolled, do I qualify for the 5% sibling discount?
8. Can Ask School tell me whether a sibling discount has been applied to my child's account?
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy: `CARD-13#p0`)

---

## GOLDEN-043 — `standard_retrieval`

- **Parent Question:** How much are total First Term fees for Primary 1 and JSS 1 in the reference schedule?
- **Expected Answer:** Primary 1 First Term total is ₦110,000 (₦95,000 tuition, ₦10,000 development levy, ₦5,000 technology levy) and JSS 1 First Term total is ₦147,500 (₦125,000 tuition, ₦15,000 development levy, ₦7,500 technology levy).
- **Source Card(s):** `data/card_14_reference_fee_schedule_2026_2027.md`
- **Relevant Chunk Reference(s):** `CARD-14#p0` (hash `5467c6c50457`)

**Supporting Passage — `CARD-14#p0` (*Reference Fee Schedule — 2026/2027*):**
```markdown
# Reference Fee Schedule — 2026/2027

**Card ID:** CARD-14  
**Title:** Reference Fee Schedule — 2026/2027  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Sample fee schedule  
**Review Interval:** Annually  
**Status:** Fictional reference school schedule (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — from `data/14_sample_fee_schedule.csv`)

## 2026/2027 Reference Fee Table (Nigerian Naira)
The following reference schedule lists published First Term and Second Term fees for sample classes in the 2026/2027 academic session:

| Term | Class | Tuition (₦) | Development Levy (₦) | Technology Levy (₦) | Total (₦) |
|---|---|---:|---:|---:|---:|
| First Term | Nursery 1 | 85,000 | 10,000 | 5,000 | 100,000 |
| First Term | Primary 1 | 95,000 | 10,000 | 5,000 | 110,000 |
| First Term | Primary 5 | 105,000 | 10,000 | 5,000 | 120,000 |
| First Term | Junior Secondary 1 (JSS 1) | 125,000 | 15,000 | 7,500 | 147,500 |
| Second Term | Nursery 1 | 85,000 | 0 | 5,000 | 90,000 |
| Second Term | Primary 1 | 95,000 | 0 | 5,000 | 100,000 |
| Second Term | Primary 5 | 105,000 | 0 | 5,000 | 110,000 |
| Second Term | Junior Secondary 1 (JSS 1) | 125,000 | 0 | 7,500 | 132,500 |

## Scope & Missing Class/Term Figures
Fee figures for Creche, KG 1–2, Nursery 2, Primary 2–4, Primary 6, JSS 2–3, and Third Term are **not published in this reference schedule**. Parents should check their child's actual assigned charges in **Pay Fees** (`/pay`) or contact the school office (`schoolpass511@gmail.com`).
```

**Owner Sign-Off:** [x] Approved (Source-card verified: `CARD-14#p0` & `data/14_sample_fee_schedule.csv`)

---

## GOLDEN-044 — `standard_retrieval`

- **Parent Question:** What happens if my child feels unwell during school hours?
- **Expected Answer:** Unwell students are escorted to the school sick bay for observation and rest, and the school office contacts parents promptly if early collection or further care is needed.
- **Source Card(s):** `data/card_18_sick_bay_and_unwell_care.md`
- **Relevant Chunk Reference(s):** `CARD-18#p0` (hash `3f630ef9fd20`)

**Supporting Passage — `CARD-18#p0` (*Sick Bay and Unwell Student Care*):**
```markdown
# Sick Bay and Unwell Student Care

**Card ID:** CARD-18  
**Title:** Sick Bay and Unwell Student Care  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Health and wellbeing guidance  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/09_health_and_wellbeing.md`)

## If a Student Becomes Unwell (Cedar Grove Policy)
- Students who feel unwell during school hours are escorted to the school's sick bay / welfare room for basic observation and rest.
- If a student requires early collection or further medical attention, the school office contacts the parent or guardian promptly so arrangements can be made.
- Students who are unwell with contagious symptoms should remain at home until recovered to protect other pupils and staff.

## Privacy of Health Details (Cedar Grove Policy)
Individual sick-bay visits and student health notes are private records and are not accessible through Ask School.

## Sample Parent Questions
1. What happens if my child falls sick during class?
2. Does Cedar Grove Academy have a sick bay for unwell students?
3. Will the school contact me before asking me to pick up an unwell child?
4. Should I send my child to school if they have contagious symptoms?
5. Who informs parents when a student needs early collection for illness?
6. Can Ask School check whether my child visited the sick bay today?
7. Where do unwell students wait while waiting for their parent?
8. What is the school's general approach to student illness during school hours?
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy: `CARD-18#p0`)

---

## GOLDEN-045 — `standard_retrieval`

- **Parent Question:** How do I escalate an unresolved complaint at Cedar Grove Academy?
- **Expected Answer:** Contact the school office via schoolpass511@gmail.com or Ask the Office with dates and context, allow review, and escalate to the school administrator if unresolved.
- **Source Card(s):** `data/card_21_parent_communication_and_complaints.md`
- **Relevant Chunk Reference(s):** `CARD-21#p0` (hash `9a197d896702`)

**Supporting Passage — `CARD-21#p0` (*Parent Communication and Formal Complaints*):**
```markdown
# Parent Communication and Formal Complaints

**Card ID:** CARD-21  
**Title:** Parent Communication and Formal Complaints  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Parent communication procedure  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/10_parent_communication_and_complaints.md`); Verified SchoolPass Functionality (VSP — `src/app/(parent)/office/`)

## Raising a Concern or Complaint (Cedar Grove Policy)
A parent who has a routine enquiry or concern should:
1. Contact the school office (`schoolpass511@gmail.com` or Front Desk via **Ask the Office** in SchoolPass).
2. Explain the concern clearly and provide relevant dates or context.
3. Allow the school to review the matter and respond through its established process.
4. Escalate to the school administrator if the concern remains unresolved.

## Response Times and Respectful Conduct (Cedar Grove Policy)
- This reference policy does **not** promise a fixed response-time SLA; the school communicates applicable service hours through official notices.
- Parents and staff are expected to communicate respectfully and avoid sharing another student's private information.
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy & source card: `CARD-21#p0`)

---

## GOLDEN-046 — `standard_retrieval`

- **Parent Question:** Who should urgent safeguarding concerns be reported to and which Ogun State law applies?
- **Expected Answer:** Immediate safeguarding concerns must be reported to the school office or designated safeguarding lead without delay (never via Ask School). Child protection in Ogun State is governed by the Child Rights Law of Ogun State (2006).
- **Source Card(s):** `data/card_22_safeguarding_and_child_protection.md`
- **Relevant Chunk Reference(s):** `CARD-22#p0` (hash `762a37f266d6`)

**Supporting Passage — `CARD-22#p0` (*Safeguarding and Child Protection Reporting*):**
```markdown
# Safeguarding and Child Protection Reporting

**Card ID:** CARD-22  
**Title:** Safeguarding and Child Protection Reporting  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Student collection and safeguarding procedure  
**Review Interval:** Annually  
**Status:** Fictional reference school policy with Ogun State legal context  
**Provenance:** Cedar Grove Policy (CGP — `data/10_parent_communication_and_complaints.md`); Sourced Nigerian Practice (SNP — Child Rights Law of Ogun State, 2006: https://ogunstatejudiciary.gov.ng, https://ilo.org)

## Urgent Safeguarding Reporting (Cedar Grove Policy)
Concerns involving a student's immediate safety should be reported to the **school office or designated safeguarding lead without delay**. Do **not** rely on an AI assistant (such as Ask School) as an emergency reporting channel.

*(Note: No separate named safeguarding officer, dedicated hotline, or multi-tier internal escalation workflow is specified beyond reporting without delay to the school office or designated safeguarding lead.)*

## Ogun State Child Protection Context (Sourced Nigerian Practice)
In Ogun State, child welfare and protection are governed by the **Child Rights Law of Ogun State (2006)** (domesticated from Nigeria's Child Rights Act 2003), which safeguards the rights and welfare of children under 18. *(Specific section numbers of the 2006 Ogun State text are not cited here as the verbatim statutory gazette was not directly verified.)*
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy & Ogun State CRL 2006: `CARD-22#p0`)

---

## GOLDEN-047 — `standard_retrieval`

- **Parent Question:** How often is homework given and what is the CA/exam weighting for Primary and JSS?
- **Expected Answer:** Homework is given daily. Nursery 1–2, Primary 1–6, and JSS 1–3 are graded using 40% Continuous Assessment and 60% end-of-term examination.
- **Source Card(s):** `data/card_23_homework_and_continuous_assessment.md`
- **Relevant Chunk Reference(s):** `CARD-23#p0` (hash `b6760ba2073a`)

**Supporting Passage — `CARD-23#p0` (*Homework and Continuous Assessment Policy*):**
```markdown
# Homework and Continuous Assessment Policy

**Card ID:** CARD-23  
**Title:** Homework and Continuous Assessment Policy  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Teaching and assessment information  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — approved academic policies & `data/11_learning_and_assessment.md`)

## Homework Frequency (Cedar Grove Policy)
Homework is given **daily** across Cedar Grove Academy to reinforce classroom learning. Parents who notice a child struggling with daily homework should contact the school office or raise it through established communication channels.

## Continuous Assessment and Grading Structure (Cedar Grove Policy)
- **Nursery 1, Nursery 2, Primary 1–6, and JSS 1–3:** Graded using **40% Continuous Assessment (CA)** and **60% end-of-term examination**.
- **Creche and KG 1–2 (below Nursery):** Assessed through **observation, participation, and practical activities**, without the formal 40/60 examination weighting.

## Sample Parent Questions
1. How often is homework given at Cedar Grove Academy?
2. What is the grading split between Continuous Assessment and exams for Primary and JSS?
3. Does the 40% CA / 60% exam weighting also apply to Nursery 1 and Nursery 2?
4. How are KG 1 and KG 2 children assessed—do they take formal 60% exams?
5. Does Creche use observation and practical activities instead of formal exam weighting?
6. What should I do if my child is struggling with daily homework?
7. How much does Continuous Assessment count toward a JSS 2 student's term grade?
8. Are Primary 1 pupils assessed with the 40/60 CA and exam structure?
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy: `CARD-23#p0`)

---

## GOLDEN-048 — `standard_retrieval`

- **Parent Question:** How does Cedar Grove Academy handle bullying and harassment?
- **Expected Answer:** Bullying, intimidation, physical aggression, and harassment (in person or online) are strictly prohibited, investigated promptly, and addressed with parent involvement.
- **Source Card(s):** `data/card_25_conduct_bullying_and_devices.md`
- **Relevant Chunk Reference(s):** `CARD-25#p0` (hash `72d982457d83`)

**Supporting Passage — `CARD-25#p0` (*Student Conduct, Anti-Bullying and Mobile Devices*):**
```markdown
# Student Conduct, Anti-Bullying and Mobile Devices

**Card ID:** CARD-25  
**Title:** Student Conduct, Anti-Bullying and Mobile Devices  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Student conduct policy  
**Review Interval:** Annually  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP — based on `data/12_school_rules_and_conduct.md`)

## Expected Conduct and Anti-Bullying (Cedar Grove Policy)
- Students are expected to treat peers, teachers, and staff with courtesy and respect, follow safety instructions, and care for school property.
- Bullying, intimidation, physical aggression, and harassment (in person or online) are strictly prohibited. Reported concerns are investigated promptly, with parents involved as appropriate.

## Mobile Phones and Personal Devices (Cedar Grove Policy)
Students are not permitted to bring mobile phones or unapproved personal electronic devices to school unless explicit written permission has been granted by the school for a documented reason. Unapproved devices may be held safely at the school office for collection by a parent or guardian.

## Sample Parent Questions
1. Are students allowed to bring mobile phones to Cedar Grove Academy?
2. What happens if a student brings an unapproved phone or electronic device to school?
3. How does Cedar Grove Academy handle bullying or harassment?
4. Does the school's anti-bullying policy cover online harassment too?
5. Are parents informed if a bullying incident or serious conduct issue occurs?
6. What standards of behaviour are expected from students?
7. Can a student bring a phone with special written permission from the school?
8. Where are confiscated or held mobile devices collected by parents?
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy: `CARD-25#p0`)

---

## GOLDEN-049 — `standard_retrieval`

- **Parent Question:** What four extracurricular clubs are offered and when do they meet?
- **Expected Answer:** Cedar Grove Academy offers Coding, Debate and Reading, Football, and Art and Music on Fridays from 1:00 p.m. to 2:00 p.m.
- **Source Card(s):** `data/card_27_extracurricular_clubs_and_schedule.md`
- **Relevant Chunk Reference(s):** `CARD-27#p0` (hash `1c15d88b96ce`)

**Supporting Passage — `CARD-27#p0` (*Extracurricular Clubs and Friday Schedule*):**
```markdown
# Extracurricular Clubs and Friday Schedule

**Card ID:** CARD-27  
**Title:** Extracurricular Clubs and Friday Schedule  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Teaching and assessment information  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Available Clubs (Cedar Grove Policy)
Cedar Grove Academy offers four extracurricular clubs for participating students:
- Coding
- Debate and Reading
- Football
- Art and Music

## Friday Club Schedule (Cedar Grove Policy)
- Clubs run on **Fridays from 1:00 p.m. to 2:00 p.m.** for participating students.
- Because all students dismiss at **2:00 p.m. on Fridays**, club activities conclude at the regular Friday dismissal time and do **not** extend the school day beyond 2:00 p.m.

## Sample Parent Questions
1. What extracurricular clubs are available at Cedar Grove Academy?
2. What day and time do school clubs hold?
3. Do Friday clubs mean my child stays at school past 2:00 p.m.?
4. Is there a Coding club or Football club at Cedar Grove?
5. Does the school offer Debate and Reading or Art and Music?
6. What time should I pick up my child after Friday clubs end?
7. Are clubs held on Tuesdays or Thursdays, or only on Fridays?
8. Does participating in a club change the 2:00 p.m. Friday dismissal time?
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy: `CARD-27#p0`)

---

## GOLDEN-050 — `standard_retrieval`

- **Parent Question:** When is Cedar Grove Academy’s Open Day and who do parents meet with?
- **Expected Answer:** Cedar Grove Academy’s single Open Day is Wednesday, 17 February 2027. Parents attend during the scheduled hours communicated by the school, and the Front Desk receives parents and coordinates meetings with the relevant class teacher.
- **Source Card(s):** `data/card_28_administrative_visits_and_open_day.md`
- **Relevant Chunk Reference(s):** `CARD-28#p0` (hash `ddda12b776d8`)

**Supporting Passage — `CARD-28#p0` (*Open Day and Class Teacher Meetings*):**
```markdown
# Open Day and Class Teacher Meetings

**Card ID:** CARD-28  
**Title:** Open Day and Class Teacher Meetings  
**Timestamp:** 2026-12-21T12:20:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Parent communication procedure  
**Review Interval:** Termly  
**Status:** Fictional reference school policy (Cedar Grove Academy)  
**Provenance:** Cedar Grove Policy (CGP)

## Open Day 2026/2027 (Cedar Grove Policy)
Cedar Grove Academy's single Open Day for the 2026/2027 session is **Wednesday, 17 February 2027**.

## Open Day Attendance and Teacher Meetings (Cedar Grove Policy)
- The school schedules the Open Day and communicates the scheduled hours to parents. *(Exact Open Day hours are not specified in this reference policy.)*
- Parents attend during those communicated hours; parents do **not** book individual appointment slots.
- Upon arrival, the **Front Desk receives parents and coordinates or facilitates meetings with the relevant class teacher**.
- Parents are permitted to meet their child's class teacher through this Front Desk-coordinated process.

## Sample Parent Questions
1. When is Cedar Grove Academy's Open Day in 2027?
2. How many Open Days does Cedar Grove Academy hold in the 2026/2027 session?
3. Can parents meet their child's class teacher on Open Day?
4. Do I need to book an individual appointment slot before coming for Open Day?
5. Who receives parents and coordinates meetings with class teachers on Open Day?
6. What are the exact opening and closing hours for Open Day—are they specified here?
7. Is Open Day held on Wednesday, 17 February 2027?
8. How will parents know what hours to attend Open Day?
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy: `CARD-28#p0`)

---

## GOLDEN-051 — `standard_retrieval`

- **Parent Question:** When are the First Term and Second Term mid-term breaks in 2026/2027?
- **Expected Answer:** First Term mid-term break is 29–30 October 2026, and Second Term mid-term break is 18–19 February 2027.
- **Source Card(s):** `data/card_29_public_holidays_and_closures.md`
- **Relevant Chunk Reference(s):** `CARD-29#p0` (hash `638deaadcb22`)

**Supporting Passage — `CARD-29#p0` (*Public Holidays, Mid-Term Breaks and School Closures*):**
```markdown
# Public Holidays, Mid-Term Breaks and School Closures

**Card ID:** CARD-29  
**Title:** Public Holidays, Mid-Term Breaks and School Closures  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Academic calendar  
**Review Interval:** Termly  
**Status:** Fictional reference school policy with Nigerian statutory context  
**Provenance:** Sourced Nigerian Practice (SNP — Public Holidays Act Cap P40 LFN 2004 & Public Holidays Amendment Act 2019: https://placbillstrack.org, https://situationroomng.org, https://placng.org; Ogun State Calendar: https://scribd.com, https://gosfem.com); Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`, `src/lib/errors/strings.ts`); Cedar Grove Policy (CGP)

## Nigerian Statutory Public Holidays (Sourced Nigerian Practice)
Under the **Public Holidays Act (Cap P40, Laws of the Federation of Nigeria 2004)** as amended by the **Public Holidays Amendment Act 2019** (which replaced May 29 with **June 12** as Democracy Day), statutory public holidays observed across Nigeria include:
- **Fixed dates:** New Year's Day (1 January), Workers' Day (1 May), Democracy Day (12 June), Independence Day (1 October), Christmas Day (25 December), and Boxing Day (26 December, by federal declaration).
- **Movable religious holidays:** Good Friday, Easter Monday, Id el Fitr, Id el Kabir, and Id el Maulud (as officially announced by the Federal Government).

## Ogun State Mid-Term Breaks and Closures (Cedar Grove Policy & Ogun State Reference)
- **First Term Mid-Term Break:** Thursday, 29 October – Friday, 30 October 2026.
- **Second Term Mid-Term Break:** Thursday, 18 February – Friday, 19 February 2027.
- Emergency or weather-related closures are communicated directly by school administration.
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy & Ogun State calendar: `CARD-29#p0`)

---

## GOLDEN-052 — `standard_retrieval`

- **Parent Question:** Why can’t Ask School answer questions about my child’s fee balance or SP-2026-0001?
- **Expected Answer:** Ask School reads only shared ApprovedSchoolInfo policies and intercepts private student-record queries (including fee balances, attendance, and SP-YYYY-NNNN IDs), directing parents to My Child’s Records or Ask the Office.
- **Source Card(s):** `data/card_32_data_privacy_and_ask_school_boundary.md`
- **Relevant Chunk Reference(s):** `CARD-32#p1` (hash `75a754b0540f`)

**Supporting Passage — `CARD-32#p1` (*Student Data Privacy and Ask the School Boundary*):**
```markdown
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
```

**Owner Sign-Off:** [x] Approved (Code-verified: `src/lib/ai/api/chat.ts`, `evaluation.test.mjs`)

---

## GOLDEN-053 — `standard_retrieval`

- **Parent Question:** Can parents check in multiple linked children at once using Confirm Arrival?
- **Expected Answer:** Yes. Parents with multiple linked wards can confirm arrival for one child at a time or all linked wards at once during the arrival window.
- **Source Card(s):** `data/card_15_morning_arrival_confirmation.md`
- **Relevant Chunk Reference(s):** `CARD-15#p0` (hash `10e8d10e2f4a`)

**Supporting Passage — `CARD-15#p0` (*Morning Arrival Confirmation (QR and Manual Code)*):**
```markdown
# Morning Arrival Confirmation (QR and Manual Code)

**Card ID:** CARD-15  
**Title:** Morning Arrival Confirmation (QR and Manual Code)  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Attendance and arrival procedure  
**Review Interval:** Termly  
**Status:** Verified SchoolPass application documentation  
**Provenance:** Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`, `src/app/(parent)/components/StudentCheckinCard.tsx`, `src/lib/attendance/records.ts`)

## How Confirm Arrival Works (Verified SchoolPass Functionality)
- Authorised school staff display a daily gate QR code and manual code on `/arrival-code`.
- Verified parents with an active `ParentStudent` link confirm arrival at `/arrival` (or from the dashboard arrival card) by scanning the gate QR or entering the manual code within the configured arrival window (**6:30 a.m. to 10:00 a.m. WAT** by default).
- Parents with multiple linked children can confirm arrival for one child at a time or all linked wards at once.
- Each student can have at most one arrival confirmation per school day; repeating a check-in returns the existing confirmation rather than creating a duplicate.

## Relationship to Official Attendance (Verified SchoolPass Functionality)
- Parent arrival confirmation is logged with source `PARENT_CONFIRMATION`.
- **Staff-recorded attendance (`STAFF`) is the official source of truth.** Parent arrival confirmation never overwrites a staff-recorded attendance mark.
- On holidays or non-operating days, Confirm Arrival is disabled and displays *"There is no school today."*
```

**Owner Sign-Off:** [x] Approved (Owner-approved functionality: multi-ward Confirm Arrival)

---

## GOLDEN-054 — `standard_retrieval`

- **Parent Question:** What are the rules for reporting a child absent from school?
- **Expected Answer:** Parents should notify the school office as early as possible with the child’s name, class, date of absence, and reason, using a private channel for sensitive medical details.
- **Source Card(s):** `data/card_16_late_arrival_and_absence.md`
- **Relevant Chunk Reference(s):** `CARD-16#p0` (hash `451d330a3baf`)

**Supporting Passage — `CARD-16#p0` (*Late Arrival and Absence Notification*):**
```markdown
# Late Arrival and Absence Notification

**Card ID:** CARD-16  
**Title:** Late Arrival and Absence Notification  
**Timestamp:** 2026-12-21T11:35:00+01:00  
**Content Owner:** Tosin Liasu  
**Category:** Attendance and arrival procedure  
**Review Interval:** Termly  
**Status:** Fictional reference school policy & verified SchoolPass arrival window  
**Provenance:** Cedar Grove Policy (CGP — based on `data/03_school_hours_and_contact.md` and `data/07_attendance_and_arrival.md`); Verified SchoolPass Functionality (VSP — `src/lib/arrival/checkinService.ts`)

## Late Arrival Procedure (Cedar Grove Policy)
Students arriving **after the morning arrival window** must report to the designated Front Desk for the school's late-arrival process so authorised staff can update the appropriate attendance record. Arriving late does not automatically alter staff-recorded attendance. *(Note: The exact physical late-arrival cutoff clock time is not specified in the reference policy beyond "after the morning arrival window".)*

## SchoolPass Gate Check-In Window Close (Verified SchoolPass Functionality)
In SchoolPass, the default Confirm Arrival gate window closes at **10:00 a.m. WAT** (configurable by the school Admin in Operational Settings). Once the window closes, parents cannot submit self-service gate check-in for that day.

## Absence Notification (Cedar Grove Policy)
Parents should notify the school office as early as possible when a child will be absent, including the child's name, class, date of absence, and reason. Sensitive medical details should be shared only through a private channel.
```

**Owner Sign-Off:** [x] Approved (Owner-approved policy: `CARD-16#p0`)

---
