/**
 * Calculates attendance statistics from an array of attendance records.
 *
 * Present Days        = count of records with status "Present"
 * Absent Days         = count of records with status "Absent"
 * Total Recorded Days = Present + Absent
 * Percentage          = (Present / Total) * 100  (0 when no days recorded)
 *
 * @param {Array<{status: string}>} records
 * @returns {{presentDays: number, absentDays: number, totalDays: number, percentage: number}}
 */
const calculateAttendance = (records = []) => {
  const presentDays = records.filter((r) => r.status === 'Present').length;
  const absentDays = records.filter((r) => r.status === 'Absent').length;
  const totalDays = presentDays + absentDays;
  const percentage = totalDays === 0 ? 0 : Math.round((presentDays / totalDays) * 10000) / 100;

  return { presentDays, absentDays, totalDays, percentage };
};

module.exports = calculateAttendance;
