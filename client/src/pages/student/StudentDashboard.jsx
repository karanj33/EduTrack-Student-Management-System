import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../../services/dashboardService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/format';

const StudentDashboard = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    dashboardService
      .student()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (!active || err?.response?.status === 401) return;
        toast.error(apiErrorMessage(err, 'Could not load your dashboard.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Spinner message="Loading your dashboard…" />;
  if (!data) return null;

  const { student, attendance, latestResult, notices } = data;

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="card bg-gradient-to-r from-navy-900 to-navy-700 p-6 text-white">
        <p className="text-sm text-navy-200">Welcome back,</p>
        <h2 className="text-2xl font-extrabold">{student.fullName}</h2>
        <p className="mt-1 text-sm text-navy-100">
          {student.rollNumber} · {student.branchId?.branchName || '—'} · {student.academicYear} · Section {student.section}
        </p>
      </div>

      {/* Attendance summary */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Attendance %" value={`${attendance.percentage}%`} icon="%" accent="bg-navy-800" />
        <StatCard label="Present Days" value={attendance.presentDays} icon="✓" accent="bg-emerald-600" />
        <StatCard label="Absent Days" value={attendance.absentDays} icon="✕" accent="bg-red-500" />
        <StatCard label="Total Recorded" value={attendance.totalDays} icon="▦" accent="bg-navy-600" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Latest published result */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">Latest Published Result</h3>
            <Link to="/student/results" className="text-xs font-semibold text-navy-700 hover:underline">
              View all →
            </Link>
          </div>
          {!latestResult ? (
            <p className="text-sm text-slate-500">No published results yet. Results appear here once your teacher publishes them.</p>
          ) : (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-navy-900">{latestResult.examination.examinationName}</p>
                  <p className="text-xs text-slate-500">
                    {latestResult.examination.examinationType} · {formatDate(latestResult.examination.examinationDate)}
                  </p>
                </div>
                <span className="rounded-md bg-navy-700 px-2 py-0.5 text-xs font-bold text-white">
                  Grade {latestResult.summary.grade}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                {latestResult.subjects.map((s) => (
                  <span key={s._id}>
                    {s.subjectName}: <strong>{s.obtainedMarks}/{s.maximumMarks}</strong>
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-700">
                Total: {latestResult.summary.totalObtained}/{latestResult.summary.totalMaximum} · {latestResult.summary.percentage}%
              </p>
            </div>
          )}
        </div>

        {/* Latest notices */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">Latest Notices</h3>
            <Link to="/student/notices" className="text-xs font-semibold text-navy-700 hover:underline">
              View all →
            </Link>
          </div>
          {notices.length === 0 ? (
            <p className="text-sm text-slate-500">No notices for you right now.</p>
          ) : (
            <ul className="space-y-3">
              {notices.map((notice) => (
                <li key={notice._id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-800">{notice.title}</p>
                    <p className="text-xs text-slate-500">{formatDate(notice.publishedAt)}</p>
                  </div>
                  <Badge value={notice.priority} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
