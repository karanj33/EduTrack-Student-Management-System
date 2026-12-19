import { Fragment, useEffect, useMemo, useState } from 'react';
import { examinationService } from '../../services/examinationService';
import { resultService } from '../../services/resultService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { calculateGrade } from '../../utils/constants';
import { formatDate } from '../../utils/format';

/** Results overview: pick an examination, see per-student totals and grades. */
const ResultsManagement = () => {
  const toast = useToast();
  const [examinations, setExaminations] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [results, setResults] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    examinationService
      .list()
      .then((data) => {
        setExaminations(data.examinations);
        if (data.examinations.length > 0) setSelectedExamId(data.examinations[0]._id);
      })
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load examinations.')))
      .finally(() => setLoadingExams(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedExamId) return;
    setLoadingResults(true);
    resultService
      .list({ examinationId: selectedExamId, limit: 500 })
      .then((data) => setResults(data.results))
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load results.')))
      .finally(() => setLoadingResults(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExamId]);

  const selectedExam = examinations.find((e) => e._id === selectedExamId);

  const summaries = useMemo(() => {
    const byStudent = new Map();
    results.forEach((r) => {
      const student = r.studentId;
      const key = student._id;
      if (!byStudent.has(key)) {
        byStudent.set(key, { student, subjects: [] });
      }
      byStudent.get(key).subjects.push(r);
    });

    const list = Array.from(byStudent.values()).map(({ student, subjects }) => {
      const totalObtained = subjects.reduce((sum, s) => sum + Number(s.obtainedMarks), 0);
      const totalMaximum = subjects.reduce((sum, s) => sum + Number(s.maximumMarks), 0);
      const percentage = totalMaximum === 0 ? 0 : Math.round((totalObtained / totalMaximum) * 10000) / 100;
      return { student, subjects, totalObtained, totalMaximum, percentage, grade: calculateGrade(percentage) };
    });

    list.sort((a, b) => b.percentage - a.percentage);

    if (search) {
      const q = search.toLowerCase();
      return list.filter(
        (item) =>
          item.student.fullName?.toLowerCase().includes(q) || item.student.rollNumber?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [results, search]);

  if (loadingExams) return <Spinner message="Loading examinations…" />;

  return (
    <div className="space-y-4">
      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="label">Examination</label>
          <select className="input" value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)}>
            {examinations.map((exam) => (
              <option key={exam._id} value={exam._id}>
                {exam.examinationName} — {exam.examinationType} ({exam.status})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Search Student</label>
          <input
            className="input"
            placeholder="Name or roll number…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {selectedExam && (
        <div className="card flex flex-wrap items-center gap-3 px-5 py-4">
          <div className="flex-1">
            <p className="text-sm font-bold text-navy-900">{selectedExam.examinationName}</p>
            <p className="text-xs text-slate-500">
              {selectedExam.branchId?.branchName} · {selectedExam.academicYear} · Section {selectedExam.section} ·{' '}
              {formatDate(selectedExam.examinationDate)}
            </p>
          </div>
          <Badge value={selectedExam.status} />
        </div>
      )}

      {loadingResults ? (
        <Spinner message="Loading results…" />
      ) : examinations.length === 0 ? (
        <EmptyState
          title="No examinations yet"
          message="Create an examination and enter marks to see results here."
        />
      ) : summaries.length === 0 ? (
        <EmptyState
          title="No results for this examination"
          message="Enter marks for this examination from the Examinations page."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="table-head">Rank</th>
                <th className="table-head">Roll</th>
                <th className="table-head">Student</th>
                <th className="table-head text-center">Total Obtained</th>
                <th className="table-head text-center">Total Maximum</th>
                <th className="table-head text-center">Percentage</th>
                <th className="table-head text-center">Grade</th>
                <th className="table-head text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summaries.map((item, index) => (
                <Fragment key={item.student._id}>
                  <tr className="transition hover:bg-navy-50/50">
                    <td className="table-cell font-bold text-navy-800">{index + 1}</td>
                    <td className="table-cell">{item.student.rollNumber}</td>
                    <td className="table-cell font-semibold text-navy-900">{item.student.fullName}</td>
                    <td className="table-cell text-center">{item.totalObtained}</td>
                    <td className="table-cell text-center">{item.totalMaximum}</td>
                    <td className="table-cell text-center font-semibold">{item.percentage}%</td>
                    <td className="table-cell text-center">
                      <span className="rounded-md bg-navy-700 px-2 py-0.5 text-xs font-bold text-white">
                        {item.grade}
                      </span>
                    </td>
                    <td className="table-cell text-right">
                      <button
                        className="btn-secondary px-3 py-1.5 text-xs"
                        onClick={() => setExpanded(expanded === item.student._id ? null : item.student._id)}
                      >
                        {expanded === item.student._id ? 'Hide' : 'View'}
                      </button>
                    </td>
                  </tr>
                  {expanded === item.student._id && (
                    <tr>
                      <td colSpan={8} className="bg-slate-50 px-4 py-3">
                        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-700">
                          {item.subjects.map((s) => (
                            <span key={s._id}>
                              {s.subjectName}: <strong>{s.obtainedMarks}/{s.maximumMarks}</strong>
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ResultsManagement;
