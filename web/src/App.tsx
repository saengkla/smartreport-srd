import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';
import ReportManagement from './pages/ReportManagement';
import { DashboardHome } from './pages/DashboardHome';
import { UserManagement } from './pages/admin/UserManagement';
import { DepartmentManagement } from './pages/admin/DepartmentManagement';
import { ProfilePage } from './pages/admin/ProfilePage';
import RevenueCenter from './pages/RevenueCenter';

// Guard เฉพาะ route ที่ต้องการ role พิเศษ
const RoleGuard = ({ allowedRoles, children }: { allowedRoles: string[]; children: React.ReactNode }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if (!allowedRoles.includes(user.role || 'USER')) return <Navigate to="/" replace />;
  return <>{children}</>;
};

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('accessToken'));

  const handleLogout = () => {
    localStorage.clear();
    setIsLoggedIn(false);
  };

  return (
    <BrowserRouter>
      <Routes>
        {!isLoggedIn ? (
          <Route path="*" element={<LoginPage onLoginSuccess={() => setIsLoggedIn(true)} />} />
        ) : (
          <Route path="/" element={<DashboardPage onLogout={handleLogout} />}>
            {/* ✅ ทุก role เข้าได้ */}
            <Route index element={<DashboardHome />} />
            <Route path="revenue" element={<RevenueCenter />}/>
            <Route path="admin/profile" element={<ProfilePage />} />

            {/* ✅ รายงาน SQL — ทุก role เข้าได้ แต่ใน component จะซ่อนปุ่ม CRUD ตาม role */}
            <Route path="report" element={<ReportManagement />} />

            {/* ✅ ADMIN เท่านั้น */}
            <Route path="admin/users" element={
              <RoleGuard allowedRoles={['ADMIN']}>
                <UserManagement />
              </RoleGuard>
            } />
            <Route path="admin/departments" element={
              <RoleGuard allowedRoles={['ADMIN']}>
                <DepartmentManagement />
              </RoleGuard>
            } />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
