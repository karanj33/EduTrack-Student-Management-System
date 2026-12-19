/**
 * Builds the MongoDB filter that returns every notice relevant to a student:
 * notices targeted at everyone, at their branch, at their academic year,
 * at their section, or at their exact branch+year+section combination.
 * Only Published notices that have not expired are included.
 */
const buildStudentNoticeFilter = (student) => {
  const or = [{ targetType: 'all' }];

  if (student.branchId) {
    or.push({ targetType: 'branch', branchId: student.branchId });
  }
  if (student.academicYear) {
    or.push({ targetType: 'year', academicYear: student.academicYear });
  }
  if (student.section) {
    or.push({ targetType: 'section', section: student.section });
  }
  if (student.branchId && student.academicYear && student.section) {
    or.push({
      targetType: 'combined',
      branchId: student.branchId,
      academicYear: student.academicYear,
      section: student.section,
    });
  }

  return {
    status: 'Published',
    $or: or,
    $and: [{ $or: [{ expiryDate: null }, { expiryDate: { $gte: new Date() } }] }],
  };
};

module.exports = { buildStudentNoticeFilter };
