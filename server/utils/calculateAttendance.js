/**
 * Calculates attendance statistics from an array of attendance records.
 *
 * Present Days        = count of records with status "Present"
 * Absent Days         = count of records with status "Absent"
 * Late Days           = count of records with status "Late"
 * Leave Days          = count of records with status "Leave"
 * Total Recorded Days = all attendance records
 * Percentage          = (Present + Late) / Total * 100
 *                      (Late is counted as attended; Leave and Absent are not)
 *
 * @param {Array<{status: string}>} records
 * @returns attendance counts and percentage
 */
const calculateAttendance = (records = []) => {
  const presentDays = records.filter((r) => r.status === 'Present').length;
  const absentDays = records.filter((r) => r.status === 'Absent').length;
  const lateDays = records.filter((r) => r.status === 'Late').length;
  const leaveDays = records.filter((r) => r.status === 'Leave').length;
  const totalDays = records.length;
  const attendedDays = presentDays + lateDays;
  const percentage = totalDays === 0 ? 0 : Math.round((attendedDays / totalDays) * 10000) / 100;

  return { presentDays, absentDays, lateDays, leaveDays, totalDays, percentage };
};

module.exports = calculateAttendance;
