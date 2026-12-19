import { useEffect, useState } from 'react';
import { studentSelfService } from '../../services/studentSelfService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/format';

/** Notices targeted at this student (all students, their branch, year or section). */
const StudentNotices = () => {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentSelfService
      .notices()
      .then((data) => setNotices(data.notices))
      .catch((err) => toast.error(apiErrorMessage(err, 'Could not load notices.')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Spinner message="Loading notices…" />;

  return (
    <div className="space-y-4">
      {notices.length === 0 ? (
        <EmptyState
          title="No notices for you"
          message="Notices targeted at you, your branch, year or section will appear here."
        />
      ) : (
        notices.map((notice) => (
          <div key={notice._id} className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h3 className="text-base font-extrabold text-navy-900">{notice.title}</h3>
              <Badge value={notice.priority} />
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{notice.description}</p>
            <p className="mt-3 text-xs text-slate-500">
              Published: {formatDate(notice.publishedAt)}
              {notice.expiryDate ? ` · Expires: ${formatDate(notice.expiryDate)}` : ''}
            </p>
          </div>
        ))
      )}
    </div>
  );
};

export default StudentNotices;
