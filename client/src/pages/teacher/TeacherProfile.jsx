import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { teacherService } from '../../services/teacherService';
import { apiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Spinner from '../../components/common/Spinner';
import { formatDate, initials } from '../../utils/format';

/** Teacher profile, password change and teacher account management. */
const TeacherProfile = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [teachers, setTeachers] = useState([]);
  const [loadingTeachers, setLoadingTeachers] = useState(true);

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const [teacherForm, setTeacherForm] = useState({ name: '', email: '', password: '' });
  const [teacherError, setTeacherError] = useState('');
  const [creatingTeacher, setCreatingTeacher] = useState(false);

  const loadTeachers = async () => {
    setLoadingTeachers(true);
    try {
      const data = await teacherService.list();
      setTeachers(data.teachers);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not load teachers.'));
    } finally {
      setLoadingTeachers(false);
    }
  };

  useEffect(() => {
    loadTeachers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      await authService.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      await refreshUser();
      toast.success('Password changed successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPasswordError(apiErrorMessage(err, 'Could not change your password.'));
    } finally {
      setChangingPassword(false);
    }
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    setTeacherError('');

    if (!teacherForm.name.trim() || !teacherForm.email.trim() || !teacherForm.password) {
      setTeacherError('Name, email and password are required.');
      return;
    }
    if (teacherForm.password.length < 6) {
      setTeacherError('Password must be at least 6 characters long.');
      return;
    }

    setCreatingTeacher(true);
    try {
      await teacherService.create(teacherForm);
      toast.success('Teacher account created successfully.');
      setTeacherForm({ name: '', email: '', password: '' });
      loadTeachers();
    } catch (err) {
      setTeacherError(apiErrorMessage(err, 'Could not create the teacher account.'));
    } finally {
      setCreatingTeacher(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {/* Profile + password */}
      <div className="space-y-4">
        <div className="card flex items-center gap-4 p-6">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-700 text-2xl font-extrabold text-white">
            {initials(user?.name)}
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-navy-900">{user?.name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-navy-600">{user?.role}</p>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="mb-4 text-base font-bold text-navy-900">Change Password</h3>
          {passwordError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {passwordError}
            </div>
          )}
          <form onSubmit={handleChangePassword} className="space-y-4" noValidate>
            <div>
              <label className="label">Current Password</label>
              <input
                type="password"
                className="input"
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">New Password</label>
              <input
                type="password"
                className="input"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input
                type="password"
                className="input"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn-primary" disabled={changingPassword}>
              {changingPassword ? 'Saving…' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Teacher accounts */}
      <div className="space-y-4">
        <div className="card p-6">
          <h3 className="mb-4 text-base font-bold text-navy-900">Create Teacher Account</h3>
          <p className="mb-4 text-xs text-slate-500">
            Only authenticated teachers can create teacher accounts. There is no public registration.
          </p>
          {teacherError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {teacherError}
            </div>
          )}
          <form onSubmit={handleCreateTeacher} className="space-y-4" noValidate>
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                value={teacherForm.name}
                onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                value={teacherForm.password}
                onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn-primary" disabled={creatingTeacher}>
              {creatingTeacher ? 'Creating…' : 'Create Teacher'}
            </button>
          </form>
        </div>

        <div className="card p-6">
          <h3 className="mb-4 text-base font-bold text-navy-900">Teacher Accounts</h3>
          {loadingTeachers ? (
            <Spinner message="Loading teachers…" />
          ) : teachers.length === 0 ? (
            <p className="text-sm text-slate-500">No teacher accounts found.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {teachers.map((teacher) => (
                <li key={teacher._id} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-100 text-xs font-bold text-navy-800">
                    {initials(teacher.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{teacher.name}</p>
                    <p className="truncate text-xs text-slate-500">{teacher.email}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{formatDate(teacher.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherProfile;
