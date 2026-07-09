import React, { useState } from 'react';
import { Lock, User, ArrowRight, Loader2 } from 'lucide-react';
import api from '../api/axios';

interface RequireAuthProps {
  children: React.ReactNode;
  /** ถ้าไม่ระบุ = แค่ต้องล็อกอิน ไม่จำกัดว่า role ไหน */
  allowedRoles?: string[];
  /** ข้อความบอกว่ากำลังจะเข้าเมนูไหน แสดงใต้โลโก้ */
  title?: string;
}

// ✅ คอมโพเนนต์นี้ครอบเฉพาะเมนูที่ต้องมีสิทธิ์ (เช่น "รายงาน SQL", "จัดการระบบ")
// ถ้ายังไม่ได้ login หรือ role ไม่พอ จะแสดงฟอร์ม login ฝังอยู่ในพื้นที่เนื้อหา
// หน้าตาให้เหมือนหน้า Login.tsx เดิมทุกอย่าง
export const RequireAuth = ({ children, allowedRoles, title }: RequireAuthProps) => {
  const getUser = () => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  };

  const hasToken    = !!localStorage.getItem('accessToken');
  const currentUser = getUser();
  const roleOk       = !allowedRoles || allowedRoles.includes(currentUser.role || 'USER');
  const authorized   = hasToken && roleOk;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  if (authorized) return <>{children}</>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { username, password });
      const { accessToken, refreshToken, user } = res.data;

      if (allowedRoles && !allowedRoles.includes(user?.role || 'USER')) {
        setError('บัญชีนี้ไม่มีสิทธิ์เข้าถึงเมนูนี้');
        return;
      }

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));

      // รีโหลดหน้า เพื่อให้ทั้งแอป (รวม sidebar/avatar/role) รับรู้สถานะล็อกอินใหม่ทันที
      window.location.reload();
    } catch (err: any) {
      setError(err.response?.data?.message || 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center py-10 px-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-smart-border overflow-hidden">
        {/* Header Section — หน้าตาเดียวกับ Login.tsx */}
        <div className="bg-smart-green p-10 text-white text-center">
          <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-4 border-white/30 shadow-lg">
            <img src="/logo-changAI.png" alt="โรงพยาบาลสิรินธร" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Hospital Data Analytics System</h1>
          <p className="text-green-100 text-sm opacity-80">{title || 'ระบบวิเคราะห์ข้อมูลโรงพยาบาล'}</p>
        </div>

        {/* Form Section */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="bg-red-50 text-red-500 p-3 rounded-xl text-sm border border-red-100 text-center">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                autoFocus
                required
                type="text"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-smart-green outline-none transition-all"
                placeholder="ชื่อผู้ใช้งาน"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                required
                type="password"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-smart-green outline-none transition-all"
                placeholder="รหัสผ่าน"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-smart-green hover:bg-smart-green-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 mt-4"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : <>เข้าสู่ระบบ <ArrowRight size={18} /></>}
          </button>
        </form>

        <div className="pb-6 text-center space-y-1">
          <p className="text-gray-400 text-[10px]">Internal Use Only • Version 1.0.0</p>
          <p className="text-gray-400 text-[10px]">
            © โรงพยาบาลสิรินธร
          </p>
          <p className="text-gray-400 text-[10px]">
            Dev By{' '}
            <a
              href="mailto:varawut-sirin@moph.go.th"
              className="text-teal-500 hover:text-teal-600 hover:underline transition-colors"
            >
              Varawut Saengkla
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};