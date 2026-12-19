import { useEffect, useState } from 'react';
import { noticeService } from '../../services/noticeService';
import { branchService } from '../../services/branchService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Badge from '../../components/common/Badge';
import { ACADEMIC_YEARS, SECTIONS, PRIORITIES, TARGET_TYPES } from '../../utils/constants';
import { formatDate } from '../../utils/format';

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'Normal',
  targetType: 'all',
  branchId: '',
  academicYear: 'First Year',
  section: 'A',
  expiryDate: '',
};

const targetLabel = (notice) => {
  switch (notice.targetType) {
    case 'all':
      return 'All Students';
    case 'branch':
      return notice.branchId?.branchName || 'Branch';
    case 'year':
      return notice.academicYear;
    case 'section':
      return `Section ${notice.section}`;
    case 'combined':
      return `${notice.branchId?.branchName || ''} · ${notice.academicYear} · Section ${notice.section}`;
    default:
      return '—';
  }
};

const NoticeManagement = () => {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [viewing, setViewing] = useState(null);

  const load = async (q = search, status = statusFilter) => {
    setLoading(true);
    try {
      const params = {};
      if (q) params.search = q;
      if (status) params.status = status;
      const data = await noticeService.list(params);
      setNotices(data.notices);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not load notices.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    branchService
      .list()
      .then((data) => setBranches(data.branches))
      .catch(() => {});
    load('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (notice) => {
    setEditing(notice);
    setForm({
      title: notice.title,
      description: notice.description,
      priority: notice.priority,
      targetType: notice.targetType,
      branchId: notice.branchId?._id || '',
      academicYear: notice.academicYear || 'First Year',
      section: notice.section || 'A',
      expiryDate: notice.expiryDate ? new Date(notice.expiryDate).toISOString().slice(0, 10) : '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const buildPayload = () => {
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      targetType: form.targetType,
      expiryDate: form.expiryDate || null,
    };
    if (['branch', 'combined'].includes(form.targetType)) payload.branchId = form.branchId;
    if (['year', 'combined'].includes(form.targetType)) payload.academicYear = form.academicYear;
    if (['section', 'combined'].includes(form.targetType)) payload.section = form.section;
    return payload;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim() || !form.description.trim()) {
      setFormError('Title and description are required.');
      return;
    }
    if (['branch', 'combined'].includes(form.targetType) && !form.branchId) {
      setFormError('Please select a branch for this target type.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await noticeService.update(editing._id, buildPayload());
        toast.success('Notice updated successfully.');
      } else {
        await noticeService.create(buildPayload());
        toast.success('Notice created as Draft. Publish it when ready.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save the notice.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await noticeService.remove(deleting._id);
      toast.success('Notice deleted successfully.');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete the notice.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const togglePublish = async (notice) => {
    try {
      const next = notice.status === 'Published' ? 'Draft' : 'Published';
      await noticeService.publish(notice._id, next);
      toast.success(next === 'Published' ? 'Notice published.' : 'Notice unpublished.');
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not change publication status.'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-3">
          <input
            className="input max-w-sm"
            placeholder="Search notices…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              load(e.target.value, statusFilter);
            }}
          />
          <select
            className="input max-w-[160px]"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              load(search, e.target.value);
            }}
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
          </select>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          + Create Notice
        </button>
      </div>

      {loading ? (
        <Spinner message="Loading notices…" />
      ) : notices.length === 0 ? (
        <EmptyState
          title="No notices found"
          message="Create a notice and publish it to reach your students."
          action={
            <button className="btn-primary mt-3" onClick={openCreate}>
              Create Notice
            </button>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr>
                <th className="table-head">Title</th>
                <th className="table-head">Priority</th>
                <th className="table-head">Target Audience</th>
                <th className="table-head">Published</th>
                <th className="table-head">Expiry</th>
                <th className="table-head">Status</th>
                <th className="table-head text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {notices.map((notice) => (
                <tr key={notice._id} className="transition hover:bg-navy-50/50">
                  <td className="table-cell max-w-[280px] truncate font-semibold text-navy-900">{notice.title}</td>
                  <td className="table-cell">
                    <Badge value={notice.priority} />
                  </td>
                  <td className="table-cell">{targetLabel(notice)}</td>
                  <td className="table-cell">{notice.publishedAt ? formatDate(notice.publishedAt) : '—'}</td>
                  <td className="table-cell">{notice.expiryDate ? formatDate(notice.expiryDate) : '—'}</td>
                  <td className="table-cell">
                    <Badge value={notice.status} />
                  </td>
                  <td className="table-cell">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setViewing(notice)}>
                        View
                      </button>
                      <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => openEdit(notice)}>
                        Edit
                      </button>
                      <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => togglePublish(notice)}>
                        {notice.status === 'Published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => setDeleting(notice)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Notice' : 'Create Notice'} wide>
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div>
            <label className="label">Notice Title <span className="text-red-500">*</span></label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="label">Description <span className="text-red-500">*</span></label>
            <textarea className="input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Target Audience</label>
              <select className="input" value={form.targetType} onChange={(e) => setForm({ ...form, targetType: e.target.value })}>
                {TARGET_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            {['branch', 'combined'].includes(form.targetType) && (
              <div>
                <label className="label">Branch <span className="text-red-500">*</span></label>
                <select className="input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                  <option value="">Select branch…</option>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.branchName} ({b.branchCode})
                    </option>
                  ))}
                </select>
              </div>
            )}
            {['year', 'combined'].includes(form.targetType) && (
              <div>
                <label className="label">Academic Year</label>
                <select className="input" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })}>
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}
            {['section', 'combined'].includes(form.targetType) && (
              <div>
                <label className="label">Section</label>
                <select className="input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>Section {s}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="label">Expiry Date (optional)</label>
              <input type="date" className="input" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Notice' : 'Create Notice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View modal */}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.title || 'Notice'}>
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge value={viewing.priority} />
              <Badge value={viewing.status} />
              <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">
                {targetLabel(viewing)}
              </span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{viewing.description}</p>
            <p className="text-xs text-slate-500">
              Published: {viewing.publishedAt ? formatDate(viewing.publishedAt) : 'Not published'} · Expiry:{' '}
              {viewing.expiryDate ? formatDate(viewing.expiryDate) : 'None'} · By {viewing.createdBy?.name || '—'}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Notice"
        message={`Delete the notice "${deleting?.title}"? This cannot be undone.`}
      />
    </div>
  );
};

export default NoticeManagement;
