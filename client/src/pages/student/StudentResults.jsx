import { useEffect, useState } from 'react';
import { studentSelfService } from '../../services/studentSelfService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { formatDate } from '../../utils/format';

/** Published examination results for the logged-in student only. */
const StudentResults = () => {
  const toast = useToast();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentSelfService
      .results()
      .then((data) => setResults(data.results))
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load your results.')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Spinner message="Loading your results…" />;

  return (
    <div className="space-y-4">
      {results.length === 0 ? (
        <EmptyState
          title="No published results yet"
          message="Only published examination results are shown here. Check back after your teacher publishes them."
        />
      ) : (
        results.map(({ examination, subjects, summary }) => (
          <div key={examination._id} className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-navy-900">{examination.examinationName}</h3>
                <p className="text-xs text-slate-500">
                  {examination.examinationType} · {formatDate(examination.examinationDate)} · Published{' '}
                  {formatDate(examination.publishedAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-navy-700 px-2.5 py-1 text-sm font-bold text-white">
                  Grade {summary.grade}
                </span>
                <span className="rounded-md bg-navy-50 px-2.5 py-1 text-sm font-bold text-navy-800">
                  {summary.percentage}%
                </span>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px]">
                <thead>
                  <tr>
                    <th className="table-head">Subject</th>
                    <th className="table-head text-center">Obtained</th>
                    <th className="table-head text-center">Maximum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subjects.map((subject) => (
                    <tr key={subject._id}>
                      <td className="table-cell font-semibold text-navy-900">{subject.subjectName}</td>
                      <td className="table-cell text-center">{subject.obtainedMarks}</td>
                      <td className="table-cell text-center">{subject.maximumMarks}</td>
                    </tr>
                  ))}
                  <tr className="bg-navy-50/60">
                    <td className="table-cell font-bold text-navy-900">Total</td>
                    <td className="table-cell text-center font-bold">{summary.totalObtained}</td>
                    <td className="table-cell text-center font-bold">{summary.totalMaximum}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default StudentResults;
