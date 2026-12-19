import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../../services/dashboardService';
import { apiErrorMessage } from '../../services/api';
import StatCard from '../../components/common/StatCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import BranchChart from '../../components/charts/BranchChart';
import MonthlyAttendanceChart from '../../components/charts/MonthlyAttendanceChart';
import PresentAbsentChart from '../../components/charts/PresentAbsentChart';
import EnrollmentChart from '../../components/charts/EnrollmentChart';
import { formatDate } from '../../utils/format';

const TeacherDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    dashboardService
      .teacher()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (!active || err?.response?.status === 401) return;
        setError(apiErrorMessage(err, 'Could not load dashboard data.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner message="Loading dashboard…" />;
  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
    );
  }

  const { stats, charts, recentActivity } = data;
  const hasData =
    stats.totalStudents > 0 || stats.totalBranches > 0 || charts.presentVsAbsent.some((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={stats.totalStudents} icon="◉" accent="bg-navy-700" />
        <StatCard label="Total Branches" value={stats.totalBranches} icon="⬡" accent="bg-navy-600" />
        <StatCard label="Total Teachers" value={stats.totalTeachers} icon="◐" accent="bg-navy-500" />
        <StatCard label="Present Today" value={stats.presentToday} icon="✓" accent="bg-emerald-600" />
        <StatCard label="Absent Today" value={stats.absentToday} icon="✕" accent="bg-red-500" />
        <StatCard label="Late Today" value={stats.lateToday} icon="◷" accent="bg-amber-500" />
        <StatCard label="Leave Today" value={stats.leaveToday} icon="◌" accent="bg-sky-500" />
        <StatCard label="Today Total" value={stats.totalToday} icon="▦" accent="bg-slate-700" />
        <StatCard label="Overall Attendance" value={`${stats.overallAttendance}%`} icon="%" accent="bg-navy-800" />
      </div>

      {!hasData && (
        <EmptyState
          title="No data yet"
          message="Add branches and students to see live statistics and charts here. Everything on this dashboard is computed from real backend data."
          action={
            <div className="mt-3 flex gap-3">
              <Link to="/teacher/branches" className="btn-primary">
                Add a Branch
              </Link>
              <Link to="/teacher/students" className="btn-secondary">
                Add a Student
              </Link>
            </div>
          }
        />
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-navy-900">Branch-wise Student Distribution</h3>
          {charts.branchDistribution.length > 0 ? (
            <BranchChart data={charts.branchDistribution} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">No students enrolled yet.</p>
          )}
        </div>
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-navy-900">Monthly Attendance Overview</h3>
          <MonthlyAttendanceChart data={charts.monthlyAttendance} />
        </div>
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-navy-900">Present vs Absent Distribution</h3>
          {charts.presentVsAbsent.some((d) => d.value > 0) ? (
            <PresentAbsentChart data={charts.presentVsAbsent} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">No attendance recorded yet.</p>
          )}
        </div>
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-navy-900">Student Enrollment Overview</h3>
          {charts.enrollmentOverview.length > 0 ? (
            <EnrollmentChart data={charts.enrollmentOverview} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">No enrollment data yet.</p>
          )}
        </div>
        <div className="card p-5 xl:col-span-2">
          <h3 className="mb-4 text-base font-bold text-navy-900">Branch-wise Attendance Percentage</h3>
          {charts.branchAttendance?.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {charts.branchAttendance.map((branch) => (
                <div key={`${branch.branchCode}-${branch.branchName}`} className="rounded-lg border border-slate-200 p-4">
                  <p className="text-sm font-semibold text-navy-900">{branch.branchName}</p>
                  <p className="mt-1 text-2xl font-bold text-navy-800">{Number(branch.percentage).toFixed(2)}%</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {branch.present} present · {branch.late} late · {branch.total} records
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">No branch attendance recorded yet.</p>
          )}
        </div>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="card p-5">
          <h3 className="mb-3 text-base font-bold text-navy-900">Recently Added Students</h3>
          {recentActivity.students.length === 0 ? (
            <p className="text-sm text-slate-500">No students yet.</p>
          ) : (
            <ul className="space-y-3">
              {recentActivity.students.map((s) => (
                <li key={s._id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/teacher/students/${s._id}`} className="block truncate text-sm font-semibold text-navy-800 hover:underline">
                      {s.fullName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {s.rollNumber} · {s.branchId?.branchName || '—'}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{formatDate(s.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-base font-bold text-navy-900">Recently Published Notices</h3>
          {recentActivity.notices.length === 0 ? (
            <p className="text-sm text-slate-500">No notices yet.</p>
          ) : (
            <ul className="space-y-3">
              {recentActivity.notices.map((n) => (
                <li key={n._id}>
                  <p className="truncate text-sm font-semibold text-navy-800">{n.title}</p>
                  <p className="text-xs text-slate-500">
                    {n.status} · {formatDate(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-base font-bold text-navy-900">Recently Created Examinations</h3>
          {recentActivity.examinations.length === 0 ? (
            <p className="text-sm text-slate-500">No examinations yet.</p>
          ) : (
            <ul className="space-y-3">
              {recentActivity.examinations.map((e) => (
                <li key={e._id}>
                  <p className="truncate text-sm font-semibold text-navy-800">{e.examinationName}</p>
                  <p className="text-xs text-slate-500">
                    {e.examinationType} · {e.status} · {formatDate(e.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
