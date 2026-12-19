import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { branchService } from '../../services/branchService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import Badge from '../../components/common/Badge';
import { ACADEMIC_YEARS, SECTIONS, GENDERS } from '../../utils/constants';

const EMPTY_FORM = {
  fullName: '',
  rollNumber: '',
  email: '',
  phone: '',
  branchId: '',
  academicYear: 'First Year',
  section: 'A',
  dateOfBirth: '',
  gender: 'Male',
  address: '',
};

const StudentManagement = () => {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    branchId: '',
    academicYear: '',
    section: '',
    status: 'active',
    page: 1,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(null);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [credentials, setCredentials] = useState(null);

  const load = async (f = filters) => {
    setLoading(true);
    try {
      const params = { page: f.page, limit: 10 };
      if (f.search) params.search = f.search;
      if (f.branchId) params.branchId = f.branchId;
      if (f.academicYear) params.academicYear = f.academicYear;
      if (f.section) params.section = f.section;
      if (f.status) params.status = f.status;
      const data = await studentService.list(params);
      setStudents(data.students);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not load students.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    branchService
      .list()
      .then((data) => setBranches(data.branches))
      .catch(() => {});
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value, page: 1 };
    setFilters(next);
    load(next);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      fullName: student.fullName,
      rollNumber: student.rollNumber,
      email: student.email,
      phone: student.phone,
      branchId: student.branchId?._id || '',
      academicYear: student.academicYear,
      section: student.section,
      dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().slice(0, 10) : '',
      gender: student.gender,
      address: student.address || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    const required = ['fullName', 'rollNumber', 'email', 'phone', 'branchId', 'academicYear', 'section', 'dateOfBirth', 'gender'];
    const missing = required.filter((f) => !form[f]);
    if (missing.length > 0) {
      setFormError(`Please fill all required fields: ${missing.join(', ')}.`);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await studentService.update(editing._id, form);
        toast.success('Student updated successfully.');
        setModalOpen(false);
        load();
      } else {
        const data = await studentService.create(form);
        setModalOpen(false);
        // Show the one-time login credentials for the new student account.
        setCredentials(data.credentials);
        toast.success('Student created successfully.');
        load();
      }
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save the student.'));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    setArchiveLoading(true);
    try {
      await studentService.archive(archiving._id);
      toast.success(`Student "${archiving.fullName}" archived.`);
      setArchiving(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not archive the student.'));
    } finally {
      setArchiveLoading(false);
    }
  };

  const copyCredentials = () => {
    if (!credentials) return;
    const text = `EduTrack student login\nEmail: ${credentials.email}\nTemporary password: ${credentials.temporaryPassword}\n(Change the password on first login)`;
    navigator.clipboard?.writeText(text);
    toast.info('Credentials copied to clipboard.');
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6">
        <input
          className="input"
          placeholder="Search name, roll or email…"
          value={filters.search}
          onChange={(e) => updateFilter('search', e.target.value)}
        />
        <select className="input" value={filters.branchId} onChange={(e) => updateFilter('branchId', e.target.value)}>
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b._id} value={b._id}>
              {b.branchName} ({b.branchCode})
            </option>
          ))}
        </select>
        <select className="input" value={filters.academicYear} onChange={(e) => updateFilter('academicYear', e.target.value)}>
          <option value="">All Years</option>
          {ACADEMIC_YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select className="input" value={filters.section} onChange={(e) => updateFilter('section', e.target.value)}>
          <option value="">All Sections</option>
          {SECTIONS.map((s) => (
            <option key={s} value={s}>
              Section {s}
            </option>
          ))}
        </select>
        <select className="input" value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">All</option>
        </select>
        <button className="btn-primary" onClick={openCreate}>
          + Add Student
        </button>
      </div>

      {loading ? (
        <Spinner message="Loading students…" />
      ) : students.length === 0 ? (
        <EmptyState
          title="No students found"
          message="No students match the current filters. Add a student to get started."
          action={
            <button className="btn-primary mt-3" onClick={openCreate}>
              Add Student
            </button>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead>
              <tr>
                <th className="table-head">Student Name</th>
                <th className="table-head">Roll Number</th>
                <th className="table-head">Email</th>
                <th className="table-head">Branch</th>
                <th className="table-head">Year</th>
                <th className="table-head">Section</th>
                <th className="table-head">Phone</th>
                <th className="table-head">Status</th>
                <th className="table-head text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => (
                <tr key={student._id} className="transition hover:bg-navy-50/50">
                  <td className="table-cell font-semibold text-navy-900">{student.fullName}</td>
                  <td className="table-cell">{student.rollNumber}</td>
                  <td className="table-cell">{student.email}</td>
                  <td className="table-cell">{student.branchId?.branchName || '—'}</td>
                  <td className="table-cell">{student.academicYear}</td>
                  <td className="table-cell">{student.section}</td>
                  <td className="table-cell">{student.phone}</td>
                  <td className="table-cell">
                    <Badge value={student.isArchived ? 'Archived' : 'Active'} />
                  </td>
                  <td className="table-cell">
                    <div className="flex justify-end gap-2">
                      <Link to={`/teacher/students/${student._id}`} className="btn-secondary px-3 py-1.5 text-xs">
                        View
                      </Link>
                      <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => openEdit(student)}>
                        Edit
                      </button>
                      {!student.isArchived && (
                        <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => setArchiving(student)}>
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(page) => {
              const next = { ...filters, page };
              setFilters(next);
              load(next);
            }}
          />
        </div>
      )}

      {/* Add / Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Student' : 'Add Student'} wide>
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
          <div>
            <label className="label">Full Name <span className="text-red-500">*</span></label>
            <input className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </div>
          <div>
            <label className="label">Roll Number <span className="text-red-500">*</span></label>
            <input className="input uppercase" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} required />
          </div>
          <div>
            <label className="label">Email <span className="text-red-500">*</span></label>
            <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div>
            <label className="label">Phone Number <span className="text-red-500">*</span></label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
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
            <label className="label">Academic Year <span className="text-red-500">*</span></label>
            <select className="input" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} required>
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Section <span className="text-red-500">*</span></label>
            <select className="input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} required>
              {SECTIONS.map((s) => (
                <option key={s} value={s}>Section {s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Date of Birth <span className="text-red-500">*</span></label>
            <input type="date" className="input" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} required />
          </div>
          <div>
            <label className="label">Gender <span className="text-red-500">*</span></label>
            <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} required>
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Address</label>
            <textarea className="input" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Student' : 'Create Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* One-time credentials modal */}
      <Modal open={Boolean(credentials)} onClose={() => setCredentials(null)} title="Student Account Created">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Share these login credentials with the student <strong>once</strong>. The student must change the
          temporary password on first login.
        </div>
        <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
          <p><span className="font-semibold text-slate-600">Email:</span> {credentials?.email}</p>
          <p><span className="font-semibold text-slate-600">Temporary password:</span> <code className="rounded bg-white px-2 py-0.5 font-bold text-navy-800">{credentials?.temporaryPassword}</code></p>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button className="btn-secondary" onClick={copyCredentials}>Copy Credentials</button>
          <button className="btn-primary" onClick={() => setCredentials(null)}>Done</button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiving)}
        onClose={() => setArchiving(null)}
        onConfirm={handleArchive}
        loading={archiveLoading}
        title="Archive Student"
        confirmLabel="Archive"
        message={`Archive "${archiving?.fullName}"? The student will no longer be able to log in or appear in active lists, but historical attendance and results are preserved.`}
      />
    </div>
  );
};

export default StudentManagement;
