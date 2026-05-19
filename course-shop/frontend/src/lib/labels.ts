/** UI labels for API enums / codes (Chinese). */

/** 与后端 MajorSubject 枚举一致，用于课程列表标签栏顺序 */
export const MAJOR_SUBJECT_LABEL_ORDER = ['数学', '英语', '科学', '历史', '法语', '计算机'] as const;

export const MAJOR_SUBJECT_CODE_TO_LABEL: Record<string, string> = {
  MATH: '数学',
  ENGLISH: '英语',
  SCIENCE: '科学',
  HISTORY: '历史',
  FRENCH: '法语',
  COMPUTER: '计算机',
};

/** 卡片/详情上的学科展示：优先 API 给的 label，其次由 code 映射，最后用课程类目名 */
export function courseSubjectTag(course: {
  majorSubjectLabel?: string | null;
  majorSubject?: string | null;
  categoryName?: string | null;
}): string | undefined {
  if (course.majorSubjectLabel) return course.majorSubjectLabel;
  if (course.majorSubject && MAJOR_SUBJECT_CODE_TO_LABEL[course.majorSubject]) {
    return MAJOR_SUBJECT_CODE_TO_LABEL[course.majorSubject];
  }
  return course.categoryName ?? undefined;
}

export function ledgerTypeLabel(type: string): string {
  switch (type) {
    case 'RECHARGE':
      return '预缴入账';
    case 'PURCHASE_DEBIT':
      return '报名学费扣款';
    case 'ADJUSTMENT':
      return '账务调整';
    default:
      return type;
  }
}

export function difficultyLabel(code: string | null | undefined): string | undefined {
  if (!code) return undefined;
  switch (code.toUpperCase()) {
    case 'BEGINNER':
      return '初级';
    case 'INTERMEDIATE':
      return '中级';
    case 'ADVANCED':
      return '高级';
    default:
      return code;
  }
}
