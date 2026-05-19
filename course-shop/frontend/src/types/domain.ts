export type CourseSummary = {
  id: number;
  title: string;
  subtitle: string | null;
  difficulty: string | null;
  durationHours: number | null;
  categoryName: string | null;
  /** Matches backend MajorSubject, e.g. MATH */
  majorSubject: string | null;
  /** Display label from API when present */
  majorSubjectLabel: string | null;
};

export type CourseDetail = {
  id: number;
  title: string;
  subtitle: string | null;
  description: string | null;
  difficulty: string | null;
  durationHours: number | null;
  categoryName: string | null;
  majorSubject: string | null;
  majorSubjectLabel: string | null;
  instructorName: string | null;
  products: {
    id: number;
    title: string;
    description: string | null;
    priceMinor: number;
    currency: string;
    requiresLiveCohort: boolean;
    cohorts: {
      id: number;
      name: string;
      startsAt: string | null;
      endsAt: string | null;
      seatTotal: number;
      seatSold: number;
    }[];
  }[];
};

export type ApiError = {
  code?: string;
  message?: string;
};

export type Enrollment = {
  id: number;
  productId: number;
  productTitle: string;
  courseTitle: string;
  cohortId: number | null;
  cohortName: string | null;
  cohortStartsAt: string | null;
  cohortEndsAt: string | null;
  totalLessons: number;
  attendedLessons: number;
  remainingLessons: number;
  status: 'ACTIVE' | 'CANCELLED' | 'REFUNDED';
  createdAt: string;
};

export type LeaveRequest = {
  id: number;
  enrollmentId: number;
  courseTitle: string;
  cohortName: string | null;
  leaveDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote: string | null;
  createdAt: string;
};
