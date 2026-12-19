import { useEffect, useState } from 'react';
import { studentSelfService } from '../../services/studentSelfService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import { formatDate, initials } from '../../utils/format';

/** Read-only student profile. Students cannot modify academic information. */
const StudentProfile = () => {
  const toast = useToast();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentSelfService
      .profile()
      .then((data) => setStudent(data.student))
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load your profile.')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Spinner message="Loading your profile…" />;
  if (!student) return null;

  const rows = [
    ['Full Name', student.fullName],
    ['Roll Number', student.rollNumber],
    ['Email', student.email],
    ['Phone', student.phone],
    ['Branch', student.branchId?.branchName || '—'],
    ['Academic Year', student.academicYear],
    ['Section', student.section],
    ['Date of Birth', formatDate(student.dateOfBirth)],
    ['Gender', student.gender],
    ['Address', student.address || '—'],
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-6">
        <div className="mb-6 flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-700 text-2xl font-extrabold text-white">
            {initials(student.fullName)}
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-navy-900">{student.fullName}</h2>
            <p className="text-sm text-slate-500">
              {student.rollNumber} · {student.branchId?.branchName || '—'}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
              <dd className="text-sm font-medium text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-6 rounded-lg bg-navy-50 px-4 py-3 text-xs text-navy-800">
          This information is maintained by your teacher and cannot be changed from your account. Contact your teacher
          if any detail is incorrect.
        </p>
      </div>
    </div>
  );
};

export default StudentProfile;
