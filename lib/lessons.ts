/**
 * Vandenlenčių pamokos (lessons): events of category `akademija`, created on /admin/pamokos.
 * An instructor (instruktorius) is a row of `public.lesson_instructors`; a lesson names one in `instructorId`.
 */
export interface LessonInstructor {
  id: string;
  name: string;
  active: boolean;
  sortOrder: number;
}
