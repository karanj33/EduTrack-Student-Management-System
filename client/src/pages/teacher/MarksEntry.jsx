import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { examinationService } from '../../services/examinationService';
import { attendanceService } from '../../services/attendanceService';
import { resultService } from '../../services/resultService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { calculateGrade } from '../../utils/constants';
import { formatDate } from '../../utils/format';

/**
 * Marks entry grid: one row per student, one input per subject.
 * Totals and grades are computed live. Saving upserts records on the backend
 * (existing marks are updated, never duplicated).
 */
const MarksEntry = () => {
  const { id } = useParams();
  const toast = useToast();
  const [examination, setExamination] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const examData = await examinationService.get(id);
        setExamination(examData.examination);

        const exam = examData.examination;
        const studentsData = await attendanceService.students({
          branchId: exam.branchId._id,
          academicYear: exam.academicYear,
          section: exam.section,
        });

        const existing = await resultService.list({ examinationId: id, limit: 500 });
        const existingMap = new Map();
        existing.results.forEach((r) => {
          existingMap.set(`${r.studentId._id || r.studentId}|${r.subjectName}`, r.obtainedMarks);
        });

        setRows(
          studentsData.students.map((entry) => {
            const marks = {};
            exam.subjects.forEach((subject) => {
              marks[subject.subjectName] =
                existingMap.get(`${entry.student._id}|${subject.subjectName}`) ?? '';
            });
            return {
              studentId: entry.student._id,
              rollNumber: entry.student.rollNumber,
              fullName: entry.student.fullName,
              marks,
            };
          })
        );
      } catch (err) {
        toast.error(apiErrorMessage(err, 'Could not load examination data.'));
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const totals = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      let obtained = 0;
      let maximum = 0;
      let complete = true;
      examination?.subjects.forEach((subject) => {
        maximum += Number(subject.maximumMarks);
        const value = row.marks[subject.subjectName];
        if (value === '' || value === undefined || value === null) {
          complete = false;
        } else {
          obtained += Number(value);
        }
      });
      const percentage = maximum === 0 ? 0 : Math.round((obtained / maximum) * 10000) / 100;
      map.set(row.studentId, { obtained, maximum, percentage, grade: calculateGrade(percentage), complete });
    });
    return map;
  }, [rows, examination]);

  const setMark = (studentId, subjectName, value) => {
    setRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, marks: { ...row.marks, [subjectName]: value } } : row))
    );
  };

  const handleSave = async () => {
    const results = [];
    for (const row of rows) {
      for (const subject of examination.subjects) {
        const value = row.marks[subject.subjectName];
        if (value === '' || value === undefined || value === null) continue;
        const obtained = Number(value);
        if (!Number.isFinite(obtained) || obtained < 0 || obtained > Number(subject.maximumMarks)) {
          toast.error(
            `Invalid marks for ${row.fullName} in ${subject.subjectName}: must be between 0 and ${subject.maximumMarks}.`
          );
          return;
        }
        results.push({ studentId: row.studentId, subjectName: subject.subjectName, obtainedMarks: obtained });
      }
    }

    if (results.length === 0) {
      toast.error('Enter at least one mark before saving.');
      return;
    }

    setSaving(true);
    try {
      const data = await resultService.bulkSave({ examinationId: id, results });
      toast.success(data.message);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save marks.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner message="Loading marks entry…" />;
  if (!examination) return null;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-lg font-extrabold text-navy-900">{examination.examinationName}</h2>
          <p className="text-sm text-slate-500">
            {examination.examinationType} · {examination.branchId?.branchName} · {examination.academicYear} ·
            Section {examination.section} · {formatDate(examination.examinationDate)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge value={examination.status} />
          <Link to="/teacher/examinations" className="btn-secondary">
            ← Back
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No students in this cohort"
          message="There are no active students matching this examination's branch, year and section."
        />
      ) : (
        <div className="card overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-700">
              {rows.length} student(s) · {examination.subjects.length} subject(s)
            </p>
            <button className="btn-primary px-4 py-1.5 text-xs" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save Marks'}
            </button>
          </div>
          <table className="w-full min-w-[860px]">
            <thead>
              <tr>
                <th className="table-head">Roll</th>
                <th className="table-head">Student</th>
                {examination.subjects.map((subject) => (
                  <th key={subject.subjectName} className="table-head text-center">
                    {subject.subjectName}
                    <span className="block text-[10px] font-medium normal-case text-slate-400">
                      / {subject.maximumMarks}
                    </span>
                  </th>
                ))}
                <th className="table-head text-center">Total</th>
                <th className="table-head text-center">%</th>
                <th className="table-head text-center">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const total = totals.get(row.studentId);
                return (
                  <tr key={row.studentId} className="transition hover:bg-navy-50/50">
                    <td className="table-cell">{row.rollNumber}</td>
                    <td className="table-cell font-semibold text-navy-900">{row.fullName}</td>
                    {examination.subjects.map((subject) => (
                      <td key={subject.subjectName} className="table-cell text-center">
                        <input
                          type="number"
                          min="0"
                          max={subject.maximumMarks}
                          className="input mx-auto w-20 text-center"
                          placeholder="—"
                          value={row.marks[subject.subjectName]}
                          onChange={(e) => setMark(row.studentId, subject.subjectName, e.target.value)}
                        />
                      </td>
                    ))}
                    <td className="table-cell text-center font-semibold">
                      {total.complete ? `${total.obtained}/${total.maximum}` : '—'}
                    </td>
                    <td className="table-cell text-center">{total.complete ? `${total.percentage}%` : '—'}</td>
                    <td className="table-cell text-center">
                      {total.complete ? (
                        <span className="rounded-md bg-navy-700 px-2 py-0.5 text-xs font-bold text-white">
                          {total.grade}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-slate-500">
        Grading scale — 90–100: A+ · 80–89: A · 70–79: B · 60–69: C · 50–59: D · Below 50: F. Marks are saved as
        Draft until the examination is published from the Examinations page.
      </p>
    </div>
  );
};

export default MarksEntry;
