/** UI labels for API enums / codes. */

/** Matches backend MajorSubject enum; order used for catalog filter tabs */
export const MAJOR_SUBJECT_LABEL_ORDER = ['Math', 'English', 'Science', 'History', 'French', 'Computer Science'] as const;

export const MAJOR_SUBJECT_CODE_TO_LABEL: Record<string, string> = {
  MATH: 'Math',
  ENGLISH: 'English',
  SCIENCE: 'Science',
  HISTORY: 'History',
  FRENCH: 'French',
  COMPUTER: 'Computer Science',
};

/** Prefer English labels from codes; fall back to API label then category name */
export function courseSubjectTag(course: {
  majorSubjectLabel?: string | null;
  majorSubject?: string | null;
  categoryName?: string | null;
}): string | undefined {
  if (course.majorSubject && MAJOR_SUBJECT_CODE_TO_LABEL[course.majorSubject]) {
    return MAJOR_SUBJECT_CODE_TO_LABEL[course.majorSubject];
  }
  if (course.majorSubjectLabel) return course.majorSubjectLabel;
  return course.categoryName ?? undefined;
}

export function ledgerTypeLabel(type: string): string {
  switch (type) {
    case 'RECHARGE':
      return 'Deposit';
    case 'PURCHASE_DEBIT':
      return 'Enrollment debit';
    case 'ADJUSTMENT':
      return 'Adjustment';
    default:
      return type;
  }
}

export function difficultyLabel(code: string | null | undefined): string | undefined {
  if (!code) return undefined;
  switch (code.toUpperCase()) {
    case 'BEGINNER':
      return 'Introductory';
    case 'INTERMEDIATE':
      return 'Intermediate';
    case 'ADVANCED':
      return 'Advanced';
    default:
      return code;
  }
}
