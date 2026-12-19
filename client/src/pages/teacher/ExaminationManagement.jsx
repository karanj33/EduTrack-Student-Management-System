import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { examinationService } from '../../services/examinationService';
import { branchService } from '../../services/branchService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Badge from '../../components/common/Badge';
import { ACADEMIC_YEARS, EXAMINATION_TYPES } from '../../utils/constants';
import { formatDate, todayInputValue } from '../../utils/format';

const EMPTY_FORM = {
  examinationName: '',
  examinationType: 'Unit Test 1',
  branchId: '',
  academicYear: 'First Year',
  examinationDate: todayInputValue(),
  subjects: [{ subjectName: '', maximumMarks: 100 }],
};

const ExaminationManagement = () => {
  const toast = useToast();
  const [examinations, setExaminations] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = async (q = search, status = statusFilter, branch = branchFilter, year = yearFilter) => {
    setLoading(true);
    try {
      const params = {};
      if (q) params.search = q;
      if (status) params.status = status;
      if (branch) params.branchId = branch;
      if (year) params.academicYear = year;
      const data = await examinationService.list(params);
      setExaminations(data.examinations);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not load examinations.'));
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

  const openEdit = (exam) => {
    setEditing(exam);
    setForm({
      examinationName: exam.examinationName,
      examinationType: exam.examinationType,
      branchId: exam.branchId?._id || '',
      academicYear: exam.academicYear,
      examinationDate: exam.examinationDate ? new Date(exam.examinationDate).toISOString().slice(0, 10) : '',
      subjects: exam.subjects.map((s) => ({ subjectName: s.subjectName, maximumMarks: s.maximumMarks })),
    });
    setFormError('');
    setModalOpen(true);
  };

  const updateSubject = (index, field, value) => {
    const subjects = form.subjects.map((s, i) => (i === index ? { ...s, [field]: value } : s));
    setForm({ ...form, subjects });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.examinationName.trim() || !form.branchId || !form.examinationDate) {
      setFormError('Examination name, branch and date are required.');
      return;
    }
    const invalid = form.subjects.find((s) => !s.subjectName.trim() || Number(s.maximumMarks) <= 0);
    if (invalid) {
      setFormError('Every subject must have a name and a maximum mark greater than 0.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        subjects: form.subjects.map((s) => ({
          subjectName: s.subjectName.trim(),
          maximumMarks: Number(s.maximumMarks),
        })),
      };
      if (editing) {
        await examinationService.update(editing._id, payload);
        toast.success('Examination updated successfully.');
      } else {
        await examinationService.create(payload);
        toast.success('Examination created as Draft. Enter marks, then publish when ready.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save the examination.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await examinationService.remove(deleting._id);
      toast.success('Examination and its results deleted.');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete the examination.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const togglePublish = async (exam) => {
    try {
      const next = exam.status === 'Published' ? 'Draft' : 'Published';
      await examinationService.publish(exam._id, next);
      toast.success(next === 'Published' ? 'Results published. Students can now see them.' : 'Examination unpublished.');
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
            placeholder="Search examinations…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              load(e.target.value, statusFilter, branchFilter, yearFilter);
            }}
          />
          <select
            className="input max-w-[160px]"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              load(search, e.target.value, branchFilter, yearFilter);
            }}
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
          </select>
          <select
            className="input max-w-[180px]"
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              load(search, statusFilter, e.target.value, yearFilter);
            }}
          >
            <option value="">All Branches</option>
            {branches.map((branch) => (
              <option key={branch._id} value={branch._id}>{branch.branchCode}</option>
            ))}
          </select>
          <select
            className="input max-w-[160px]"
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value);
              load(search, statusFilter, branchFilter, e.target.value);
            }}
          >
            <option value="">All Years</option>
            {ACADEMIC_YEARS.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          + Create Examination
        </button>
      </div>

      {loading ? (
        <Spinner message="Loading examinations…" />
      ) : examinations.length === 0 ? (
        <EmptyState
          title="No examinations found"
          message="Create an examination, enter marks as a Draft, then publish when results are ready."
          action={
            <button className="btn-primary mt-3" onClick={openCreate}>
              Create Examination
            </button>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr>
                <th className="table-head">Examination</th>
                <th className="table-head">Type</th>
                <th className="table-head">Branch</th>
                <th className="table-head">Academic Year</th>
                <th className="table-head">Date</th>
                <th className="table-head">Subjects</th>
                <th className="table-head">Results</th>
                <th className="table-head">Status</th>
                <th className="table-head text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {examinations.map((exam) => (
                <tr key={exam._id} className="transition hover:bg-navy-50/50">
                  <td className="table-cell font-semibold text-navy-900">{exam.examinationName}</td>
                  <td className="table-cell">{exam.examinationType}</td>
                  <td className="table-cell">{exam.branchId?.branchName || '—'}</td>
                  <td className="table-cell">
                    {exam.academicYear}
                  </td>
                  <td className="table-cell">{formatDate(exam.examinationDate)}</td>
                  <td className="table-cell">{exam.subjects.length}</td>
                  <td className="table-cell">{exam.resultCount ?? 0}</td>
                  <td className="table-cell">
                    <Badge value={exam.status} />
                  </td>
                  <td className="table-cell">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Link to={`/teacher/examinations/${exam._id}/marks`} className="btn-secondary px-3 py-1.5 text-xs">
                        Enter Marks
                      </Link>
                      <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => openEdit(exam)}>
                        Edit
                      </button>
                      <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => togglePublish(exam)}>
                        {exam.status === 'Published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => setDeleting(exam)}>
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
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Examination' : 'Create Examination'} wide>
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Examination Name <span className="text-red-500">*</span></label>
              <input className="input" value={form.examinationName} onChange={(e) => setForm({ ...form, examinationName: e.target.value })} required />
            </div>
            <div>
              <label className="label">Examination Type</label>
              <select className="input" value={form.examinationType} onChange={(e) => setForm({ ...form, examinationType: e.target.value })}>
                {EXAMINATION_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Branch <span className="text-red-500">*</span></label>
              <select className="input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} required>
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
              <select className="input" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })}>
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Examination Date <span className="text-red-500">*</span></label>
              <input type="date" className="input" value={form.examinationDate} onChange={(e) => setForm({ ...form, examinationDate: e.target.value })} required />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="label !mb-0">Subjects</label>
              <button
                type="button"
                className="text-xs font-semibold text-navy-700 hover:underline"
                onClick={() => setForm({ ...form, subjects: [...form.subjects, { subjectName: '', maximumMarks: 100 }] })}
              >
                + Add Subject
              </button>
            </div>
            <div className="space-y-2">
              {form.subjects.map((subject, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    className="input flex-1"
                    placeholder="Subject name (e.g. Mathematics)"
                    value={subject.subjectName}
                    onChange={(e) => updateSubject(index, 'subjectName', e.target.value)}
                  />
                  <input
                    type="number"
                    min="1"
                    className="input w-28"
                    placeholder="Max marks"
                    value={subject.maximumMarks}
                    onChange={(e) => updateSubject(index, 'maximumMarks', e.target.value)}
                  />
                  {form.subjects.length > 1 && (
                    <button
                      type="button"
                      className="btn-secondary px-3"
                      onClick={() => setForm({ ...form, subjects: form.subjects.filter((_, i) => i !== index) })}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Examination' : 'Create Examination'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Examination"
        message={`Delete "${deleting?.examinationName}"? All results recorded for this examination will also be deleted.`}
      />
    </div>
  );
};

export default ExaminationManagement;
