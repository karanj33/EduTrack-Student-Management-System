import { useEffect, useState } from 'react';
import { attendanceService } from '../../services/attendanceService';
import { branchService } from '../../services/branchService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { ACADEMIC_YEARS, SECTIONS } from '../../utils/constants';
import { formatDate, todayInputValue } from '../../utils/format';

const AttendanceManagement = () => {
  const toast = useToast();
  const [tab, setTab] = useState('mark');
  const [branches, setBranches] = useState([]);

  // Mark-attendance state
  const [cohort, setCohort] = useState({
    branchId: '',
    academicYear: 'First Year',
    section: 'A',
    date: todayInputValue(),
  });
  const [rows, setRows] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  // History state
  const [history, setHistory] = useState([]);
  const [historySummary, setHistorySummary] = useState(null);
  const [historyFilters, setHistoryFilters] = useState({ date: '', from: '', to: '', branchId: '', search: '' });
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);

  useEffect(() => {
    branchService
      .list()
      .then((data) => setBranches(data.branches))
      .catch(() => {});
  }, []);

  const loadStudents = async () => {
    if (!cohort.branchId) {
      toast.error('Please select a branch first.');
      return;
    }
    setLoadingStudents(true);
    try {
      const data = await attendanceService.students({
        branchId: cohort.branchId,
        academicYear: cohort.academicYear,
        section: cohort.section,
        date: cohort.date,
      });
      setRows(
        data.students.map((entry) => ({
          studentId: entry.student._id,
          rollNumber: entry.student.rollNumber,
          fullName: entry.student.fullName,
          status: entry.status || 'Present',
        }))
      );
      if (data.students.length === 0) {
        toast.info('No active students found for this branch, year and section.');
      }
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not load students.'));
    } finally {
      setLoadingStudents(false);
    }
  };

  const setAll = (status) => setRows((prev) => prev.map((r) => ({ ...r, status })));

  const handleSave = () => {
    if (rows.length === 0) {
      toast.error('No students to save attendance for.');
      return;
    }
    setConfirmSave(true);
  };

  const confirmAndSave = async () => {
    setSaving(true);
    try {
      const data = await attendanceService.bulkSave({
        branchId: cohort.branchId,
        academicYear: cohort.academicYear,
        section: cohort.section,
        attendanceDate: cohort.date,
        records: rows.map((r) => ({ studentId: r.studentId, status: r.status })),
      });
      toast.success(data.message);
      setConfirmSave(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save attendance.'));
    } finally {
      setSaving(false);
    }
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const params = {};
      if (historyFilters.date) params.date = historyFilters.date;
      if (historyFilters.from) params.from = historyFilters.from;
      if (historyFilters.to) params.to = historyFilters.to;
      if (historyFilters.branchId) params.branchId = historyFilters.branchId;
      const data = await attendanceService.history(params);
      let records = data.records;
      if (historyFilters.search) {
        const q = historyFilters.search.toLowerCase();
        records = records.filter(
          (r) =>
            r.studentId?.fullName?.toLowerCase().includes(q) || r.studentId?.rollNumber?.toLowerCase().includes(q)
        );
      }
      setHistory(records);
      setHistorySummary(data.summary);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not load attendance history.'));
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (tab === 'history') loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-2">
        <button
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'mark' ? 'bg-navy-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
          }`}
          onClick={() => setTab('mark')}
        >
          Mark Attendance
        </button>
        <button
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'history' ? 'bg-navy-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
          }`}
          onClick={() => setTab('history')}
        >
          Attendance History
        </button>
      </div>

      <ConfirmDialog
        open={confirmSave}
        onClose={() => setConfirmSave(false)}
        onConfirm={confirmAndSave}
        title="Save attendance?"
        message={`Save attendance for ${rows.length} student(s) in ${cohort.academicYear}, Section ${cohort.section} on ${formatDate(cohort.date)}? Existing records for this date will be updated.`}
        confirmLabel="Save Attendance"
        loading={saving}
      />

      {tab === 'mark' ? (
        <>
          {/* Cohort selectors */}
          <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5">
            <div>
              <label className="label">Branch</label>
              <select
                className="input"
                value={cohort.branchId}
                onChange={(e) => setCohort({ ...cohort, branchId: e.target.value })}
              >
                <option value="">Select branch…</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.branchName} ({b.branchCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Academic Year</label>
              <select
                className="input"
                value={cohort.academicYear}
                onChange={(e) => setCohort({ ...cohort, academicYear: e.target.value })}
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Section</label>
              <select
                className="input"
                value={cohort.section}
                onChange={(e) => setCohort({ ...cohort, section: e.target.value })}
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>Section {s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                className="input"
                max={todayInputValue()}
                value={cohort.date}
                onChange={(e) => setCohort({ ...cohort, date: e.target.value })}
              />
            </div>
            <div className="flex items-end">
              <button className="btn-primary w-full" onClick={loadStudents} disabled={loadingStudents}>
                {loadingStudents ? 'Loading…' : 'Load Students'}
              </button>
            </div>
          </div>

          {loadingStudents ? (
            <Spinner message="Loading students…" />
          ) : rows.length === 0 ? (
            <EmptyState
              title="No students loaded"
              message="Select a branch, academic year, section and date, then click Load Students to mark attendance."
            />
          ) : (
            <div className="card overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                <p className="text-sm font-semibold text-slate-700">
                  {rows.length} student(s) · {formatDate(cohort.date)}
                </p>
                <div className="flex gap-2">
                  <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setAll('Present')}>
                    Mark All Present
                  </button>
                  <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setAll('Absent')}>
                    Mark All Absent
                  </button>
                  <button className="btn-primary px-4 py-1.5 text-xs" onClick={handleSave} disabled={saving}>
                    {saving ? 'Saving…' : 'Save Attendance'}
                  </button>
                </div>
              </div>
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr>
                    <th className="table-head">Roll Number</th>
                    <th className="table-head">Student Name</th>
                    <th className="table-head">Branch</th>
                    <th className="table-head">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.studentId} className="transition hover:bg-navy-50/50">
                      <td className="table-cell">{row.rollNumber}</td>
                      <td className="table-cell font-semibold text-navy-900">{row.fullName}</td>
                      <td className="table-cell">{cohort.academicYear} · Section {cohort.section}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <button
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              row.status === 'Present'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            onClick={() =>
                              setRows((prev) =>
                                prev.map((r) => (r.studentId === row.studentId ? { ...r, status: 'Present' } : r))
                              )
                            }
                          >
                            Present
                          </button>
                          <button
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              row.status === 'Absent'
                                ? 'bg-red-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            onClick={() =>
                              setRows((prev) =>
                                prev.map((r) => (r.studentId === row.studentId ? { ...r, status: 'Absent' } : r))
                              )
                            }
                          >
                            Absent
                          </button>
                          <button
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              row.status === 'Late'
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            onClick={() =>
                              setRows((prev) =>
                                prev.map((r) => (r.studentId === row.studentId ? { ...r, status: 'Late' } : r))
                              )
                            }
                          >
                            Late
                          </button>
                          <button
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              row.status === 'Leave'
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            onClick={() =>
                              setRows((prev) =>
                                prev.map((r) => (r.studentId === row.studentId ? { ...r, status: 'Leave' } : r))
                              )
                            }
                          >
                            Leave
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6">
            <div>
              <label className="label">Exact Date</label>
              <input
                type="date"
                className="input"
                value={historyFilters.date}
                onChange={(e) => setHistoryFilters({ ...historyFilters, date: e.target.value, from: '', to: '' })}
              />
            </div>
            <div>
              <label className="label">From Date</label>
              <input
                type="date"
                className="input"
                value={historyFilters.from}
                onChange={(e) => setHistoryFilters({ ...historyFilters, date: '', from: e.target.value })}
              />
            </div>
            <div>
              <label className="label">To Date</label>
              <input
                type="date"
                className="input"
                value={historyFilters.to}
                onChange={(e) => setHistoryFilters({ ...historyFilters, date: '', to: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Branch</label>
              <select
                className="input"
                value={historyFilters.branchId}
                onChange={(e) => setHistoryFilters({ ...historyFilters, branchId: e.target.value })}
              >
                <option value="">All Branches</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.branchName} ({b.branchCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Search Student</label>
              <input
                className="input"
                placeholder="Name or roll number…"
                value={historyFilters.search}
                onChange={(e) => setHistoryFilters({ ...historyFilters, search: e.target.value })}
              />
            </div>
            <div className="flex items-end">
              <button className="btn-primary w-full" onClick={loadHistory} disabled={loadingHistory}>
                {loadingHistory ? 'Loading…' : 'Search'}
              </button>
            </div>
          </div>

          {historySummary && (
            <div className="card flex flex-wrap gap-x-8 gap-y-2 px-5 py-4 text-sm">
              <span>Present: <strong className="text-emerald-600">{historySummary.presentDays}</strong></span>
              <span>Absent: <strong className="text-red-600">{historySummary.absentDays}</strong></span>
              <span>Late: <strong className="text-amber-600">{historySummary.lateDays}</strong></span>
              <span>Leave: <strong className="text-sky-600">{historySummary.leaveDays}</strong></span>
              <span>Total: <strong>{historySummary.totalDays}</strong></span>
              <span>Percentage: <strong className="text-navy-800">{historySummary.percentage}%</strong></span>
            </div>
          )}

          {loadingHistory ? (
            <Spinner message="Loading history…" />
          ) : history.length === 0 ? (
            <EmptyState title="No attendance records" message="No attendance matches the selected filters." />
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead>
                  <tr>
                    <th className="table-head">Date</th>
                    <th className="table-head">Roll Number</th>
                    <th className="table-head">Student Name</th>
                    <th className="table-head">Branch</th>
                    <th className="table-head">Year / Section</th>
                    <th className="table-head">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((record) => (
                    <tr key={record._id} className="transition hover:bg-navy-50/50">
                      <td className="table-cell">{formatDate(record.attendanceDate)}</td>
                      <td className="table-cell">{record.studentId?.rollNumber || '—'}</td>
                      <td className="table-cell font-semibold text-navy-900">{record.studentId?.fullName || '—'}</td>
                      <td className="table-cell">{record.branchId?.branchName || '—'}</td>
                      <td className="table-cell">
                        {record.academicYear} · {record.section}
                      </td>
                      <td className="table-cell">
                        <Badge value={record.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AttendanceManagement;
