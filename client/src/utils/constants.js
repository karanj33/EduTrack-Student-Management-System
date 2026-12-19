export const ACADEMIC_YEARS = ['First Year', 'Second Year', 'Third Year', 'Fourth Year'];
export const SECTIONS = ['A', 'B', 'C'];
export const GENDERS = ['Male', 'Female', 'Other'];

export const EXAMINATION_TYPES = [
  'Unit Test 1',
  'Unit Test 2',
  'Mid Examination',
  'Semester Examination',
  'Final Examination',
];

export const PRIORITIES = ['Normal', 'Important', 'Urgent'];

export const TARGET_TYPES = [
  { value: 'all', label: 'All Students' },
  { value: 'branch', label: 'Specific Branch' },
  { value: 'year', label: 'Specific Academic Year' },
  { value: 'section', label: 'Specific Section' },
  { value: 'combined', label: 'Branch + Year + Section' },
];

/** Documented grading scale (mirrors server/utils/calculateGrade.js). */
export const GRADING_SCALE = [
  { min: 90, grade: 'A+' },
  { min: 80, grade: 'A' },
  { min: 70, grade: 'B' },
  { min: 60, grade: 'C' },
  { min: 50, grade: 'D' },
  { min: 0, grade: 'F' },
];

export const calculateGrade = (percentage) => {
  const value = Number(percentage);
  if (Number.isNaN(value)) return 'F';
  for (const band of GRADING_SCALE) {
    if (value >= band.min) return band.grade;
  }
  return 'F';
};
