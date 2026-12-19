import { useEffect, useState } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { apiErrorMessage } from '../../services/api';
import StatCard from '../../components/common/StatCard';
import Spinner from '../../components/common/Spinner';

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
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-navy-950 px-6 py-5 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-navy-200">Institution</p>
        <h2 className="mt-1 text-xl font-extrabold">Siddhartha Institute of Engineering and Technology</h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={stats.totalStudents} icon="◉" accent="bg-navy-700" />
        <StatCard label="Total Branches" value={stats.totalBranches} icon="⬡" accent="bg-navy-600" />
        <StatCard label="Present Today" value={stats.presentToday} icon="✓" accent="bg-emerald-600" />
        <StatCard label="Absent Today" value={stats.absentToday} icon="✕" accent="bg-red-500" />
      </div>
      <div className="card overflow-x-auto p-5">
        <h3 className="mb-4 text-base font-bold text-navy-900">Students by Branch</h3>
        <table className="w-full min-w-[700px]">
          <thead>
            <tr>
              <th className="table-head">Branch</th>
              <th className="table-head">1st Year</th>
              <th className="table-head">2nd Year</th>
              <th className="table-head">3rd Year</th>
              <th className="table-head">4th Year</th>
              <th className="table-head">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {['CSM','CSE','CSD','MECH','CIVIL'].map((code) => {
              const branch = charts.branchDistribution.find((item) => item.branchCode === code);
              const row = charts.enrollmentByBranch?.find((item) => item.branchCode === code);
              return (
                <tr key={code}>
                  <td className="table-cell font-semibold text-navy-900">{code}</td>
                  {[ 'First Year', 'Second Year', 'Third Year', 'Fourth Year' ].map((year) => (
                    <td className="table-cell" key={year}>{row?.[year] || 0}</td>
                  ))}
                  <td className="table-cell font-bold">{branch?.students || 0}</td>
                </tr>
              );
            })}
            <tr className="bg-navy-50">
              <td className="table-cell font-bold text-navy-900">Total</td>
              {[ 'First Year', 'Second Year', 'Third Year', 'Fourth Year' ].map((year) => (
                <td className="table-cell font-bold" key={year}>
                  {charts.enrollmentOverview.find((item) => item.academicYear === year)?.students || 0}
                </td>
              ))}
              <td className="table-cell font-bold text-navy-900">{stats.totalStudents}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TeacherDashboard;
