/**
 * Documented grading scale used across EduTrack.
 * Keep this scale in one place so it can be changed consistently.
 *
 *   90–100 : A+
 *   80–89  : A
 *   70–79  : B
 *   60–69  : C
 *   50–59  : D
 *   Below 50 : F
 */
const GRADING_SCALE = [
  { min: 90, grade: 'A+' },
  { min: 80, grade: 'A' },
  { min: 70, grade: 'B' },
  { min: 60, grade: 'C' },
  { min: 50, grade: 'D' },
  { min: 0, grade: 'F' },
];

/**
 * Returns the letter grade for a percentage value.
 * @param {number} percentage
 * @returns {string} grade letter
 */
const calculateGrade = (percentage) => {
  const value = Number(percentage);
  if (Number.isNaN(value)) return 'F';
  for (const band of GRADING_SCALE) {
    if (value >= band.min) return band.grade;
  }
  return 'F';
};

/**
 * Builds a result summary for one student in one examination from
 * their subject-wise result documents.
 *
 * Total Obtained = sum of obtainedMarks
 * Total Maximum  = sum of maximumMarks
 * Percentage     = (Total Obtained / Total Maximum) * 100
 *
 * @param {Array<{subjectName: string, obtainedMarks: number, maximumMarks: number}>} results
 * @returns {{totalObtained: number, totalMaximum: number, percentage: number, grade: string}}
 */
const calculateResultSummary = (results = []) => {
  const totalObtained = results.reduce((sum, r) => sum + Number(r.obtainedMarks || 0), 0);
  const totalMaximum = results.reduce((sum, r) => sum + Number(r.maximumMarks || 0), 0);
  const percentage = totalMaximum === 0 ? 0 : Math.round((totalObtained / totalMaximum) * 10000) / 100;

  return { totalObtained, totalMaximum, percentage, grade: calculateGrade(percentage) };
};

module.exports = { GRADING_SCALE, calculateGrade, calculateResultSummary };
