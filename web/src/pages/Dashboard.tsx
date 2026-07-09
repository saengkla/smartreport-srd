import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, FileText, LogOut,
  ChevronLeft, ChevronRight, Settings,
  Users, Building2, ChevronDown, ChevronUp, Activity
} from 'lucide-react';
import api from '../api/axios';
import { PatientModal } from '../components/dashboard/PatientModal';

export const DashboardPage = ({ onLogout }: any) => {
  const location   = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [adminOpen, setAdminOpen]     = useState(false);
  const [now, setNow]                 = useState(new Date());
  const [stats, setStats] = useState({
    opVisit: 0, admit: 0, census: 0, occupancy: 0,
    cmi: 0, turnover: 0, alos: 0, topDx: '', erVisit: 0, appointments: 0
  });

  // ผู้ใช้อาจยังไม่ได้ล็อกอิน (เข้ามาดู Dashboard แบบ guest ได้เลย)
  // ค่าพวกนี้จะอัปเดตเป็นข้อมูลจริงหลังล็อกอินผ่านหน้า "ตั้งค่าระบบ" หรือ "รายงาน SQL"
  const user        = JSON.parse(localStorage.getItem('user') || '{}');
  const role        = user.role || 'USER';
  const avatar      = localStorage.getItem('avatar') || '';
  const displayName = user.fullName || user.name || user.username || 'ผู้ใช้งาน';
  const isLoggedIn  = !!localStorage.getItem('accessToken');
  const isAdminPath = ['/admin/users', '/admin/departments', '/admin/profile'].includes(location.pathname);

  const [visitStats, setVisitStats] = useState({
    opd: 0, er: 0, dent: 0, thaimed: 0, physio: 0, psych: 0, lr: 0
  });
  // เพิ่ม state ในคอมโพเนนต์
  const [visitModal, setVisitModal] = useState<{ open: boolean; spclty: string; label: string; count: number }>({
    open: false, spclty: '', label: '', count: 0
  });
  useEffect(() => {
    const fetchVisits = async () => {
      try {
        const res = await api.get('/reports/visit-by-spclty');
        setVisitStats(res.data);
      } catch (e) { console.error(e); }
    };
    fetchVisits();
    const t = setInterval(fetchVisits, 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    api.get('/reports/dashboard-summary')
      .then(res => setStats(res.data))
      .catch(err => console.error('Fetch Error:', err));
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const menuItem = (to: string, icon: React.ReactNode, label: string) => (
    <Link to={to}
      className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-base font-medium
        ${location.pathname === to
          ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
          : 'hover:bg-white/5 text-slate-400 hover:text-white'}`}>
      {icon}
      <span className={isCollapsed ? 'hidden' : 'block'}>{label}</span>
    </Link>
  );

  // เพิ่ม spclty เข้า visitCards
  const visitCards = [
    { label: 'อายุรกรรม',    value: visitStats.opd,     color: 'from-emerald-500 to-teal-600',   icon: '🏥', spclty: '01' },
    { label: 'ER Visit',    value: visitStats.er,      color: 'from-rose-500 to-red-600',       icon: '🚨', spclty: '19' },
    { label: 'LR Visit',    value: visitStats.lr,      color: 'from-cyan-500 to-sky-600',       icon: '🩺', spclty: '03' },
    { label: 'ทันตกรรม',     value: visitStats.dent,    color: 'from-violet-500 to-purple-600',  icon: '🦷', spclty: '11' },
    { label: 'แพทย์แผนไทย', value: visitStats.thaimed, color: 'from-amber-500 to-orange-500',   icon: '🌿', spclty: '17' },
    { label: 'กายภาพบำบัด',  value: visitStats.physio,  color: 'from-sky-500 to-blue-600',       icon: '🤸', spclty: '16' },
    { label: 'จิตเวช',        value: visitStats.psych,   color: 'from-pink-500 to-rose-600',      icon: '🧠', spclty: '09' }
  ];

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0f172a' }}>

      {/* Sidebar */}
      <div className={`${isCollapsed ? 'w-20' : 'w-72'}
        flex flex-col justify-between shadow-2xl transition-all duration-300 relative border-r border-white/5`}
        style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)' }}>

        <div className="p-4">
          <button onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute -right-3 top-8 bg-teal-500 rounded-full p-1.5
              text-white hover:bg-teal-400 z-10 shadow-lg shadow-teal-500/30">
            {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>

          {!isCollapsed ? (
            <div className="mb-8 px-2 pt-2">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-emerald-500
                  flex items-center justify-center text-white font-black text-sm shadow-lg">S</div>
                <h2 className="text-lg font-extrabold text-white tracking-wide">Smart Report</h2>
              </div>
              <p className="text-slate-600 text-xs ml-10">โรงพยาบาลสิรินธร</p>
            </div>
          ) : <div className="mb-8 h-12" />}

          <nav className="space-y-1">
            {/* ✅ ทุกเมนูแสดงเสมอ — เข้ามาแล้วเห็น Dashboard ได้ทันทีโดยไม่ต้อง login */}
            {/* เมนู "รายงาน SQL" และ "จัดการระบบ" จะขอ login ก็ต่อเมื่อกดเข้าไปจริง ๆ (ดูที่ RequireAuth) */}
            {menuItem('/', <LayoutDashboard size={20} />, 'Dashboard')}
            {menuItem('/report', <FileText size={20} />, 'รายงาน SQL')}

            <div>
              <button onClick={() => !isCollapsed && setAdminOpen(!adminOpen)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-base font-medium
                  ${isAdminPath ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30' : 'hover:bg-white/5 text-slate-400 hover:text-white'}`}>
                <Settings size={20} className="shrink-0" />
                {!isCollapsed && (
                  <>
                    <span className="flex-1 text-left">จัดการระบบ</span>
                    {adminOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </>
                )}
              </button>

              {(adminOpen || isAdminPath) && !isCollapsed && (
                <div className="ml-5 mt-1 space-y-0.5 border-l border-slate-700 pl-3">
                  {[
                    { to: '/admin/users',       icon: <Users size={16} />,     label: 'จัดการ User' },
                    { to: '/admin/departments', icon: <Building2 size={16} />, label: 'จัดการหน่วยงาน' },
                  ].map(item => (
                    <Link key={item.to} to={item.to}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-all text-sm font-medium
                        ${location.pathname === item.to ? 'bg-teal-500/20 text-teal-300' : 'hover:bg-white/5 text-slate-500 hover:text-slate-300'}`}>
                      {item.icon}<span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              )}

              {isCollapsed && (
                <div className="mt-1 space-y-1">
                  {[
                    { to: '/admin/users',       icon: <Users size={18} /> },
                    { to: '/admin/departments', icon: <Building2 size={18} /> },
                  ].map(item => (
                    <Link key={item.to} to={item.to}
                      className={`flex justify-center p-3 rounded-xl transition-all
                        ${location.pathname === item.to ? 'bg-teal-500/20 text-teal-300' : 'hover:bg-white/5 text-slate-500'}`}>
                      {item.icon}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="p-4 border-t border-white/5 space-y-1">
          <Link to="/admin/profile"
            className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all
              ${location.pathname === '/admin/profile' ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30' : 'hover:bg-white/5 text-slate-400 hover:text-white'}`}>
            {avatar
              ? <img src={avatar} alt="avatar" className="w-8 h-8 rounded-full object-cover border-2 border-teal-400 shrink-0" />
              : <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {displayName.charAt(0)}
                </div>
            }
            {!isCollapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-white truncate">{displayName}</p>
                <p className="text-xs text-slate-500 truncate">{isLoggedIn ? role : 'ผู้เยี่ยมชม'}</p>
              </div>
            )}
          </Link>
          {isLoggedIn && (
            <button onClick={onLogout}
              className="flex items-center gap-3 px-3 py-3 w-full rounded-xl text-rose-400 hover:bg-rose-500/10 font-semibold text-base transition-all">
              <LogOut size={20} />
              <span className={isCollapsed ? 'hidden' : 'block'}>ออกจากระบบ</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-slate-100">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-200">
              <Activity size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-800 leading-tight">Hospital Operations Insight</h1>
              <p className="text-slate-400 text-xs mt-0.5">ระบบติดตามตัวชี้วัดประสิทธิภาพโรงพยาบาลสิรินธร</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-base font-bold text-slate-700">
              {now.toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            <p className="text-2xl font-black text-teal-600 tabular-nums">
              {now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} น.
            </p>
          </div>
        </div> 

        <div className="px-6 pt-4 pb-0">
          <div className="grid grid-cols-3 lg:grid-cols-7 gap-2 mb-4">
            {visitCards.map((k, i) => (
              <div key={i}
                onClick={() => setVisitModal({ open: true, spclty: k.spclty, label: k.label, count: k.value })}
                className={`bg-gradient-to-br ${k.color} px-3 py-2.5 rounded-xl text-white
                  shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all relative overflow-hidden cursor-pointer`}>
                <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-white/10" />
                <p className="text-[9px] font-semibold uppercase tracking-wider opacity-75 mb-0.5 relative z-10 truncate">
                  {k.icon} {k.label}
                </p>
                <p className="text-lg font-bold relative z-10">
                  {k.value}
                  <span className="text-xs font-normal opacity-70 ml-1">คน</span>
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="px-8 pb-8">
          {visitModal.open && (
            <PatientModal
              type="visit"
              spclty={visitModal.spclty}
              label={visitModal.label}
              count={visitModal.count}
              onClose={() => setVisitModal({ open: false, spclty: '', label: '', count: 0 })}
            />
          )}
          <Outlet />
        </div>
      </main>
    </div>
  );
};
