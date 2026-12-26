/**
 * RULES_ERROR_STATES.md - Centralized cross-feature strings
 * All strings live in this single module and must not be duplicated inline.
 */

export const ERROR_STRINGS = {
  ASK_THE_OFFICE_FALLBACK: "I couldn't find an approved answer to this. You can ask the school office.",
  ASK_THE_OFFICE_BUTTON: "Ask the Office",
  DAILY_LIMIT_REACHED: "You've reached today's limit for Ask the School questions. Please try again tomorrow, or use Ask the Office.",
  SENSITIVE_INFO_NOTICE: "For general school questions only. Visit My Child's Records for attendance and fees, or Ask the Office for private enquiries.",
  GENERIC_RETRY: "Something went wrong. Please try again.",
  NOT_A_SCHOOL_DAY: "There is no school today.",
} as const;

export interface ApprovedQuestionItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export const ASK_THE_SCHOOL_COPY = {
  MORE_QUESTIONS: 'more questions',
  FEWER_QUESTIONS: 'fewer questions',
  SECTION_HEADING: 'Ask the School',
  SECTION_SUBTITLE:
    'Get direct answers about official school policies, uniform guidelines, term calendar, and closing times.',
  INPUT_LABEL: 'Type your question',
  INPUT_PLACEHOLDER: 'Ask a question about the school...',
  ASK_BUTTON: 'Ask',
  STANDARD_RECORDS_REFUSAL:
    "Ask the School only provides answers from approved school policies and public information. Private student records—such as individual attendance figures, fee balances, and personal records—are protected and cannot be accessed through this tool. Please check My Child's Records, or use Ask the Office if you have questions for school staff.",
  RECORDS_LINK_LABEL: "View My Child's Records",
  OFFICE_LINK_LABEL: 'Ask the Office',
  QUESTIONS: [
    {
      id: 'closing-time',
      question: 'What time does school close?',
      answer:
        'Monday to Thursday, lower classes (Creche through Primary 6) dismiss at 3:00 p.m., and higher classes (JSS 1 to JSS 3) dismiss at 3:30 p.m. On Friday, all students dismiss at 2:00 p.m.',
    },
    {
      id: 'friday-school',
      question: 'Is there school on Friday?',
      answer:
        'Yes, regular school sessions run on Friday, with dismissal at 2:00 p.m. for all classes (Creche through JSS 3).',
    },
    {
      id: 'wednesday-uniform',
      question: 'What uniform should students wear on Wednesday?',
      answer:
        'Students wear their regular school uniform every school day except Wednesday, when they wear their sportswear. On PE and sports days, students wear the approved PE kit with athletic trainers or sneakers suitable for safe movement.',
    },
    {
      id: 'next-term-start',
      question: 'When does the next term begin?',
      answer:
        'Second Term resumes on Monday, 4 January 2027. Third Term is projected to begin on Monday, 26 April 2027 (not yet officially confirmed).',
    },
    {
      id: 'early-pickup',
      question: 'Who can pick up my child, and what is the late-pickup grace period?',
      answer:
        "Students are released only to parents, legal guardians, or people on the child's authorised collection list (unfamiliar or newly added collectors are confirmed with the parent first). There is a 30-minute late-pickup grace period under Front Desk supervision after dismissal.",
    },
    {
      id: 'contact-office',
      question: 'How do I reach the school office for urgent enquiries?',
      answer:
        "The Front Desk office is open Monday to Friday on school days (excluding public holidays and closures). You can reach the Front Desk via WhatsApp using the 'Ask the Office' button or email schoolpass511@gmail.com.",
    },
    {
      id: 'open-day',
      question: 'When is Open Day scheduled, and can parents meet class teachers?',
      answer:
        'Open Day for the 2026/2027 session is Wednesday, 17 February 2027. Parents attend during the school’s communicated hours without booking individual slots, and the Front Desk receives parents and coordinates meetings with the relevant class teacher.',
    },
    {
      id: 'student-absence',
      question: 'What should I do if my child will be absent?',
      answer:
        "Notify the school office as early as possible when your child will be absent, including the child's name, class, date of absence, and reason. Share any sensitive medical details only through a private channel.",
    },
  ] as const satisfies readonly ApprovedQuestionItem[],
} as const;

