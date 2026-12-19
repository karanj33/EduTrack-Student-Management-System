import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { initials } from '../utils/format';

const NAV_ITEMS = [
  { to: '/student/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/student/profile', label: 'My Profile', icon: '◐' },
  { to: '/student/attendance', label: 'My Attendance', icon: '✓' },
  { to: '/student/results', label: 'My Results', icon: '✎' },
  { to: '/student/notices', label: 'Notices', icon: '✉' },
];

const PAGE_TITLES = {
  '/student/dashboard': 'Dashboard',
  '/student/profile': 'My Profile',
  '/student/attendance': 'My Attendance',
  '/student/results': 'My Results',
  '/student/notices': 'Notices',
};

const StudentLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Stateless JWT — local logout proceeds regardless.
    }
    logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-navy-950 text-white">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-600 text-lg font-extrabold">
          E
        </div>
        <div>
          <p className="text-sm font-extrabold leading-tight">Siddhartha Institute</p>
          <p className="text-[10px] uppercase tracking-widest text-navy-300">Engineering & Technology</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-navy-700 text-white' : 'text-navy-200 hover:bg-navy-900 hover:text-white'
              }`
            }
          >
            <span className="w-5 text-center">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-navy-800 p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-navy-200 transition hover:bg-red-600/20 hover:text-red-300"
        >
          <span className="w-5 text-center">↪</span> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{sidebar}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              ☰
            </button>
            <h1 className="text-lg font-bold text-navy-900">{PAGE_TITLES[location.pathname] || 'EduTrack'}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-semibold leading-tight text-slate-800">{user?.name}</span>
              <span className="block text-xs capitalize leading-tight text-slate-500">{user?.role}</span>
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-700 text-sm font-bold text-white">
              {initials(user?.name)}
            </span>
          </div>
        </header>

        <main className="animate-fade-in flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default StudentLayout;
