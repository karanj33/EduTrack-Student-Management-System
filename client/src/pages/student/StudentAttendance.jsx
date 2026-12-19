import { useEffect, useState } from 'react';
import { studentSelfService } from '../../services/studentSelfService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/format';

const StudentAttendance = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentSelfService
      .attendance()
      .then(setData)
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load your attendance.')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Spinner message="Loading your attendance…" />;
  if (!data) return null;

  const { records, summary } = data;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Attendance %" value={`${summary.percentage}%`} icon="%" accent="bg-navy-800" />
        <StatCard label="Present Days" value={summary.presentDays} icon="✓" accent="bg-emerald-600" />
        <StatCard label="Absent Days" value={summary.absentDays} icon="✕" accent="bg-red-500" />
        <StatCard label="Late Days" value={summary.lateDays} icon="◷" accent="bg-amber-500" />
        <StatCard label="Leave Days" value={summary.leaveDays} icon="◌" accent="bg-sky-500" />
        <StatCard label="Total Recorded" value={summary.totalDays} icon="▦" accent="bg-navy-600" />
      </div>

      {records.length === 0 ? (
        <EmptyState
          title="No attendance recorded yet"
          message="Your attendance history will appear here once your teacher marks it."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[420px]">
            <thead>
              <tr>
                <th className="table-head">Date</th>
                <th className="table-head">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((record) => (
                <tr key={record._id} className="transition hover:bg-navy-50/50">
                  <td className="table-cell">{formatDate(record.attendanceDate)}</td>
                  <td className="table-cell">
                    <Badge value={record.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudentAttendance;
