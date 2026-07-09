import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { DashboardPage } from './pages/Dashboard';
import ReportManagement from './pages/ReportManagement';
import { DashboardHome } from './pages/DashboardHome';
import { UserManagement } from './pages/admin/UserManagement';
import { DepartmentManagement } from './pages/admin/DepartmentManagement';
import { ProfilePage } from './pages/admin/ProfilePage';
import RevenueCenter from './pages/RevenueCenter';
import { RequireAuth } from './components/RequireAuth';

function App() {
  const handleLogout = () => {
    localStorage.clear();
    // กลับไปหน้า Dashboard แบบ guest (ไม่มีหน้า Login แยกอีกต่อไป)
    window.location.href = '/';
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* ✅ เข้าเว็บมาเจอ Dashboard ทันที ไม่บังคับ login */}
        <Route path="/" element={<DashboardPage onLogout={handleLogout} />}>
          <Route index element={<DashboardHome />} />
          <Route path="revenue" element={<RevenueCenter />} />

          {/* ✅ รายงาน SQL — ต้อง login (ADMIN หรือ SUPERVISOR) ก่อนถึงจะใช้งานได้ */}
          <Route path="report" element={
            <RequireAuth allowedRoles={['ADMIN', 'SUPERVISOR']} title="เข้าสู่ระบบเพื่อออกรายงาน SQL">
              <ReportManagement />
            </RequireAuth>
          } />

          {/* ✅ จัดการระบบ — ต้อง login (ADMIN เท่านั้น) ก่อนถึงจะใช้งานได้ */}
          <Route path="admin/users" element={
            <RequireAuth allowedRoles={['ADMIN']} title="เข้าสู่ระบบเพื่อจัดการ User">
              <UserManagement />
            </RequireAuth>
          } />
          <Route path="admin/departments" element={
            <RequireAuth allowedRoles={['ADMIN']} title="เข้าสู่ระบบเพื่อจัดการหน่วยงาน">
              <DepartmentManagement />
            </RequireAuth>
          } />

          {/* โปรไฟล์ผู้ใช้ — ต้อง login (role ไหนก็ได้) */}
          <Route path="admin/profile" element={
            <RequireAuth title="เข้าสู่ระบบเพื่อจัดการโปรไฟล์">
              <ProfilePage />
            </RequireAuth>
          } />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;