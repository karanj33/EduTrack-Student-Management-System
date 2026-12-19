import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AuthLayout from './layouts/AuthLayout';
import TeacherLayout from './layouts/TeacherLayout';
import StudentLayout from './layouts/StudentLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Spinner from './components/common/Spinner';

import Login from './pages/Login';
import ChangePassword from './pages/ChangePassword';

import TeacherDashboard from './pages/teacher/TeacherDashboard';
import StudentManagement from './pages/teacher/StudentManagement';
import StudentDetails from './pages/teacher/StudentDetails';
import BranchManagement from './pages/teacher/BranchManagement';
import AttendanceManagement from './pages/teacher/AttendanceManagement';
import ExaminationManagement from './pages/teacher/ExaminationManagement';
import MarksEntry from './pages/teacher/MarksEntry';
import ResultsManagement from './pages/teacher/ResultsManagement';
import NoticeManagement from './pages/teacher/NoticeManagement';
import TeacherProfile from './pages/teacher/TeacherProfile';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfile from './pages/student/StudentProfile';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentResults from './pages/student/StudentResults';
import StudentNotices from './pages/student/StudentNotices';

/** Root route: send the user to the right place based on auth state. */
const RootRedirect = () => {
  const { user, token, loading } = useAuth();
  if (loading) return <Spinner message="Loading EduTrack…" />;
  if (!user || !token) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  return <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />;
};

const App = () => (
  <Routes>
    <Route path="/" element={<RootRedirect />} />

    {/* Auth routes */}
    <Route element={<AuthLayout />}>
      <Route path="/login" element={<Login />} />
      <Route path="/change-password" element={<ChangePassword />} />
    </Route>

    {/* Teacher routes */}
    <Route
      element={
        <ProtectedRoute roles={['teacher']}>
          <TeacherLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
      <Route path="/teacher/students" element={<StudentManagement />} />
      <Route path="/teacher/students/:id" element={<StudentDetails />} />
      <Route path="/teacher/branches" element={<BranchManagement />} />
      <Route path="/teacher/attendance" element={<AttendanceManagement />} />
      <Route path="/teacher/examinations" element={<ExaminationManagement />} />
      <Route path="/teacher/examinations/:id/marks" element={<MarksEntry />} />
      <Route path="/teacher/results" element={<ResultsManagement />} />
      <Route path="/teacher/notices" element={<NoticeManagement />} />
      <Route path="/teacher/profile" element={<TeacherProfile />} />
    </Route>

    {/* Student routes */}
    <Route
      element={
        <ProtectedRoute roles={['student']}>
          <StudentLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/student/dashboard" element={<StudentDashboard />} />
      <Route path="/student/profile" element={<StudentProfile />} />
      <Route path="/student/attendance" element={<StudentAttendance />} />
      <Route path="/student/results" element={<StudentResults />} />
      <Route path="/student/notices" element={<StudentNotices />} />
    </Route>

    <Route path="*" element={<RootRedirect />} />
  </Routes>
);

export default App;
