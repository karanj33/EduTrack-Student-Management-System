import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { formatDate, initials } from '../../utils/format';

const StudentDetails = () => {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentService
      .academicSummary(id)
      .then(setData)
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load student details.')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <Spinner message="Loading student…" />;
  if (!data) return null;

  const { student, attendance, examinations } = data;

  const infoRows = [
    ['Roll Number', student.rollNumber],
    ['Email', student.email],
    ['Phone', student.phone],
    ['Branch', student.branchId?.branchName || '—'],
    ['Academic Year', student.academicYear],
    ['Section', student.section],
    ['Date of Birth', formatDate(student.dateOfBirth)],
    ['Gender', student.gender],
    ['Address', student.address || '—'],
    ['Status', student.isArchived ? 'Archived' : 'Active'],
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-700 text-2xl font-extrabold text-white">
          {initials(student.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold text-navy-900">{student.fullName}</h2>
          <p className="text-sm text-slate-500">
            {student.rollNumber} · {student.branchId?.branchName || '—'} · {student.academicYear} · Section {student.section}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/teacher/attendance" className="btn-secondary">
            Attendance
          </Link>
          <Link to="/teacher/results" className="btn-secondary">
            Results
          </Link>
        </div>
      </div>

      {/* Attendance summary */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Present Days" value={attendance.presentDays} icon="✓" accent="bg-emerald-600" />
        <StatCard label="Absent Days" value={attendance.absentDays} icon="✕" accent="bg-red-500" />
        <StatCard label="Total Recorded" value={attendance.totalDays} icon="▦" accent="bg-navy-600" />
        <StatCard label="Attendance %" value={`${attendance.percentage}%`} icon="%" accent="bg-navy-800" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Personal information */}
        <div className="card p-6">
          <h3 className="mb-4 text-base font-bold text-navy-900">Personal Information</h3>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            {infoRows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                <dd className="text-sm font-medium text-slate-800">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Latest examination results */}
        <div className="card p-6">
          <h3 className="mb-4 text-base font-bold text-navy-900">Latest Examination Results</h3>
          {examinations.length === 0 ? (
            <p className="text-sm text-slate-500">No examination results recorded for this student yet.</p>
          ) : (
            <div className="space-y-4">
              {examinations.map(({ examination, subjects, summary }) => (
                <div key={examination._id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-navy-900">{examination.examinationName}</p>
                      <p className="text-xs text-slate-500">
                        {examination.examinationType} · {formatDate(examination.examinationDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge value={examination.status} />
                      <span className="rounded-md bg-navy-700 px-2 py-0.5 text-xs font-bold text-white">
                        {summary.grade}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                    {subjects.map((s) => (
                      <span key={s._id}>
                        {s.subjectName}: <strong>{s.obtainedMarks}/{s.maximumMarks}</strong>
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-700">
                    Total: {summary.totalObtained}/{summary.totalMaximum} · {summary.percentage}%
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent attendance history */}
      <div className="card overflow-x-auto p-6">
        <h3 className="mb-4 text-base font-bold text-navy-900">Recent Attendance History</h3>
        {data.recentAttendance.length === 0 ? (
          <p className="text-sm text-slate-500">No attendance recorded yet.</p>
        ) : (
          <table className="w-full min-w-[420px]">
            <thead>
              <tr>
                <th className="table-head">Date</th>
                <th className="table-head">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentAttendance.map((record) => (
                <tr key={record._id}>
                  <td className="table-cell">{formatDate(record.attendanceDate)}</td>
                  <td className="table-cell">
                    <Badge value={record.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default StudentDetails;
