import { useEffect, useState } from 'react';
import { branchService } from '../../services/branchService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/format';

const EMPTY_FORM = { branchName: '', branchCode: '', description: '' };

const BranchManagement = () => {
  const toast = useToast();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = async (q = search) => {
    setLoading(true);
    try {
      const data = await branchService.list(q ? { search: q } : {});
      setBranches(data.branches);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not load branches.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (branch) => {
    setEditing(branch);
    setForm({
      branchName: branch.branchName,
      branchCode: branch.branchCode,
      description: branch.description || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.branchName.trim() || !form.branchCode.trim()) {
      setFormError('Branch name and branch code are required.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await branchService.update(editing._id, form);
        toast.success('Branch updated successfully.');
      } else {
        await branchService.create(form);
        toast.success('Branch created successfully.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save the branch.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await branchService.remove(deleting._id);
      toast.success('Branch deleted successfully.');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not delete the branch.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          className="input max-w-sm"
          placeholder="Search by branch name or code…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            load(e.target.value);
          }}
        />
        <button className="btn-primary" onClick={openCreate}>
          + Add Branch
        </button>
      </div>

      {loading ? (
        <Spinner message="Loading branches…" />
      ) : branches.length === 0 ? (
        <EmptyState
          title="No branches found"
          message="Create your first academic branch to start adding students."
          action={
            <button className="btn-primary mt-3" onClick={openCreate}>
              Add Branch
            </button>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className="table-head">Branch Name</th>
                <th className="table-head">Code</th>
                <th className="table-head">Description</th>
                <th className="table-head">Students</th>
                <th className="table-head">Created</th>
                <th className="table-head text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {branches.map((branch) => (
                <tr key={branch._id} className="transition hover:bg-navy-50/50">
                  <td className="table-cell font-semibold text-navy-900">{branch.branchName}</td>
                  <td className="table-cell">
                    <span className="rounded-md bg-navy-50 px-2 py-0.5 text-xs font-bold text-navy-800">
                      {branch.branchCode}
                    </span>
                  </td>
                  <td className="table-cell max-w-[260px] truncate">{branch.description || '—'}</td>
                  <td className="table-cell">{branch.studentCount ?? 0}</td>
                  <td className="table-cell">{formatDate(branch.createdAt)}</td>
                  <td className="table-cell">
                    <div className="flex justify-end gap-2">
                      <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => openEdit(branch)}>
                        Edit
                      </button>
                      <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => setDeleting(branch)}>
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

      {/* Add / Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Branch' : 'Add Branch'}>
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="branchName">
              Branch Name <span className="text-red-500">*</span>
            </label>
            <input
              id="branchName"
              className="input"
              value={form.branchName}
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
              placeholder="Computer Science Engineering"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="branchCode">
              Branch Code <span className="text-red-500">*</span>
            </label>
            <input
              id="branchCode"
              className="input uppercase"
              value={form.branchCode}
              onChange={(e) => setForm({ ...form, branchCode: e.target.value })}
              placeholder="CSE"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              className="input"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short description of the branch…"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Branch' : 'Create Branch'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Branch"
        message={`Are you sure you want to delete "${deleting?.branchName}"? This is only allowed when no active students are assigned to it.`}
      />
    </div>
  );
};

export default BranchManagement;
