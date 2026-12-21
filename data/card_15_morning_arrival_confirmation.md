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

## Sample Parent Questions
1. How do I confirm my child's morning arrival on SchoolPass?
2. What if my phone camera can't scan the gate QR code—is there a manual code?
3. If I have two children at the school, can I confirm arrival for both at once?
4. What time window is Confirm Arrival open in the morning?
5. Does confirming arrival on SchoolPass replace the teacher's classroom roll call?
6. What happens if I accidentally submit Confirm Arrival twice for the same child today?
7. Why does Confirm Arrival say "There is no school today." on a holiday?
8. Can Ask School tell me whether my child was checked in at the gate today?
