import { Outlet } from 'react-router-dom';

/** Centered layout for the login and forced password-change screens. */
const AuthLayout = () => (
  <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-navy-950 via-navy-900 to-navy-700 p-4">
    <div className="w-full max-w-md">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl font-extrabold text-navy-800 shadow-lg">
          E
        </div>
        <h1 className="text-xl font-extrabold text-white">Siddhartha Institute</h1>
        <p className="text-sm text-navy-200">Engineering and Technology · EduTrack</p>
      </div>
      <div className="rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <Outlet />
      </div>
    </div>
  </div>
);

export default AuthLayout;
