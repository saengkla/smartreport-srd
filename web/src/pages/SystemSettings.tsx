// pages/SystemSettings.tsx
import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  Users, Shield, ChevronDown, Plus, Pencil, Trash2,
  Check, X, Eye, EyeOff, RefreshCw, Building2, Lock
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────
type Role = 'ADMIN' | 'SUPERVISOR' | 'USER';

interface UserRow {
  id: number; username: string; fullName: string;
  role: Role; isActive: boolean;
  departmentId: number | null;
  department?: { id: number; name: string };
}

interface Department { id: number; name: string; }

const ROLE_CONFIG: Record<Role, { label: string; color: string; bg: string; icon: string }> = {
  ADMIN:      { label: 'Admin',      color: 'text-red-700',    bg: 'bg-red-50 border-red-200',      icon: '👑' },
  SUPERVISOR: { label: 'Supervisor', color: 'text-amber-700',  bg: 'bg-amber-50 border-amber-200',  icon: '🔐' },
  USER:       { label: 'User',       color: 'text-teal-700',   bg: 'bg-teal-50 border-teal-200',    icon: '👤' },
};

const REPORT_ROLE_CONFIG: Record<string, { label: string; desc: string; color: string }> = {
  USER:       { label: 'รายงานพื้นฐาน',      desc: 'User ทั่วไปเข้าถึงได้',         color: 'text-teal-600' },
  SUPERVISOR: { label: 'รายงานชั้นความลับ', desc: 'เฉพาะ Supervisor ขึ้นไป',        color: 'text-amber-600' },
  ADMIN:      { label: 'รายงาน Admin',       desc: 'เฉพาะ Admin เท่านั้น',          color: 'text-red-600' },
};

// ─── Component ────────────────────────────────────────────────────
export default function SystemSettings() {
  const [tab, setTab] = useState<'users' | 'reports'>('users');

  // user state
  const [users, setUsers]             = useState<UserRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // modal state
  const [modalOpen, setModalOpen]   = useState(false);
  const [editUser, setEditUser]     = useState<UserRow | null>(null);
  const [showPass, setShowPass]     = useState(false);
  const [saving, setSaving]         = useState(false);
  const [form, setForm] = useState({
    username: '', password: '', fullName: '',
    role: 'USER' as Role, departmentId: '', isActive: true,
  });

  // report permission state
  const [reports, setReports]               = useState<any[]>([]);
  const [allDepts, setAllDepts]             = useState<Department[]>([]);
  const [selectedDept, setSelectedDept]     = useState<Department | null>(null);
  const [editingReport, setEditingReport]   = useState<any | null>(null);
  const [savingReport, setSavingReport]     = useState(false);

  useEffect(() => {
    loadUsers();
    loadDepartments();
  }, []);

  // ─── User functions ──────────────────────────────────────────────
  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch { /* handled */ }
    finally { setLoadingUsers(false); }
  };

  const loadDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data);
      setAllDepts(res.data);
    } catch { /* handled */ }
  };

  const openCreate = () => {
    setEditUser(null);
    setForm({ username: '', password: '', fullName: '', role: 'USER', departmentId: '', isActive: true });
    setShowPass(false);
    setModalOpen(true);
  };

  const openEdit = (u: UserRow) => {
    setEditUser(u);
    setForm({
      username: u.username, password: '',
      fullName: u.fullName, role: u.role,
      departmentId: u.departmentId?.toString() ?? '',
      isActive: u.isActive,
    });
    setShowPass(false);
    setModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: any = {
        fullName: form.fullName, role: form.role, isActive: form.isActive,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
      };
      if (!editUser) {
        payload.username = form.username;
        payload.password = form.password;
        await api.post('/users', payload);
      } else {
        if (form.password) payload.password = form.password;
        await api.put(`/users/${editUser.id}`, payload);
      }
      setModalOpen(false);
      loadUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'บันทึกไม่สำเร็จ');
    } finally { setSaving(false); }
  };

  const handleDelete = async (u: UserRow) => {
    if (!confirm(`ยืนยันการลบ "${u.fullName}" ?`)) return;
    try {
      await api.delete(`/users/${u.id}`);
      loadUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'ลบไม่สำเร็จ');
    }
  };

  // ─── Report permission functions ────────────────────────────────
  const loadReportsByDept = async (dept: Department) => {
    setSelectedDept(dept);
    setEditingReport(null);
    try {
      const res = await api.get(`/reports/department/${dept.id}`);
      setReports(res.data);
    } catch { /* handled */ }
  };

  const handleSaveReportRole = async (report: any, newMinRole: string) => {
    setSavingReport(true);
    try {
      await api.put(`/reports/${report.id}`, {
        title:    report.title,
        sqlQuery: report.sqlQuery ?? '',
        minRole:  newMinRole,
      });
      if (selectedDept) loadReportsByDept(selectedDept);
      setEditingReport(null);
    } catch { alert('บันทึกไม่สำเร็จ'); }
    finally { setSavingReport(false); }
  };

  // ─── Render ──────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4 flex items-center gap-3">
        <Shield size={22} className="text-teal-600" />
        <h1 className="text-lg font-bold text-slate-800">ตั้งค่าระบบ</h1>

        {/* Tabs */}
        <div className="ml-6 flex gap-1 bg-slate-100 rounded-lg p-1">
          {([['users','จัดการผู้ใช้งาน', Users], ['reports','สิทธิ์รายงาน', Lock]] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition
                ${tab === key ? 'bg-white shadow text-teal-700' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── TAB: จัดการ User ──────────────────────────────────── */}
      {tab === 'users' && (
        <div className="flex-1 overflow-auto p-6">
          <div className="bg-white rounded-xl shadow-sm border">
            <div className="flex justify-between items-center px-5 py-4 border-b">
              <div>
                <h2 className="font-semibold text-slate-800">ผู้ใช้งานในระบบ</h2>
                <p className="text-xs text-slate-400 mt-0.5">{users.length} บัญชี</p>
              </div>
              <div className="flex gap-2">
                <button onClick={loadUsers} className="p-2 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition">
                  <RefreshCw size={16} />
                </button>
                <button onClick={openCreate} className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-teal-700 transition">
                  <Plus size={16} /> เพิ่มผู้ใช้
                </button>
              </div>
            </div>

            {/* Role legend */}
            <div className="px-5 py-3 border-b bg-slate-50 flex gap-4 flex-wrap">
              {(Object.entries(ROLE_CONFIG) as [Role, any][]).map(([role, cfg]) => (
                <div key={role} className="flex items-center gap-2 text-xs">
                  <span className={`px-2 py-0.5 rounded-full border font-medium ${cfg.bg} ${cfg.color}`}>
                    {cfg.icon} {cfg.label}
                  </span>
                  <span className="text-slate-400">
                    {role === 'ADMIN' ? 'ทำได้ทุกอย่าง' : role === 'SUPERVISOR' ? 'ดูรายงานความลับ' : 'ดูรายงานพื้นฐาน'}
                  </span>
                </div>
              ))}
            </div>

            {/* Table */}
            {loadingUsers ? (
              <div className="flex items-center justify-center py-16 text-slate-400">
                <RefreshCw className="animate-spin mr-2" size={18} /> กำลังโหลด...
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b">
                    {['ชื่อ-นามสกุล','Username','Role','หน่วยงาน','สถานะ',''].map(h => (
                      <th key={h} className="px-5 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map(u => {
                    const cfg = ROLE_CONFIG[u.role] ?? ROLE_CONFIG.USER;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50 transition">
                        <td className="px-5 py-3 font-medium text-slate-800">{u.fullName}</td>
                        <td className="px-5 py-3 text-slate-500 font-mono text-xs">{u.username}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.bg} ${cfg.color}`}>
                            {cfg.icon} {cfg.label}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-slate-500 text-xs">
                          <span className="flex items-center gap-1">
                            <Building2 size={12} /> {u.department?.name ?? '—'}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          {u.isActive
                            ? <span className="text-xs text-green-600 flex items-center gap-1"><Check size={12}/>ใช้งาน</span>
                            : <span className="text-xs text-red-400 flex items-center gap-1"><X size={12}/>ระงับ</span>}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex gap-1 justify-end">
                            <button onClick={() => openEdit(u)} className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition"><Pencil size={14}/></button>
                            <button onClick={() => handleDelete(u)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"><Trash2 size={14}/></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB: สิทธิ์รายงาน ─────────────────────────────────── */}
      {tab === 'reports' && (
        <div className="flex flex-1 overflow-hidden p-6 gap-4">
          {/* Sidebar หน่วยงาน */}
          <div className="w-56 bg-white rounded-xl shadow-sm border flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Building2 size={16} className="text-teal-600" /> หน่วยงาน
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {allDepts.map(d => (
                <button key={d.id} onClick={() => loadReportsByDept(d)}
                  className={`w-full text-left px-4 py-2 text-sm transition
                    ${selectedDept?.id === d.id ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
                  {d.name}
                </button>
              ))}
            </div>
          </div>

          {/* รายการรายงาน */}
          <div className="flex-1 bg-white rounded-xl shadow-sm border flex flex-col overflow-hidden">
            <div className="px-5 py-3 border-b flex items-center gap-2">
              <Lock size={16} className="text-teal-600" />
              <h2 className="font-semibold text-slate-700 text-sm">
                {selectedDept ? `สิทธิ์รายงาน — ${selectedDept.name}` : 'เลือกหน่วยงานเพื่อดูรายงาน'}
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {!selectedDept && (
                <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                  ← เลือกหน่วยงานทางซ้าย
                </div>
              )}
              {reports.map(r => {
                const roleCfg = REPORT_ROLE_CONFIG[r.minRole] ?? REPORT_ROLE_CONFIG.USER;
                const isEditing = editingReport?.id === r.id;
                return (
                  <div key={r.id} className={`border rounded-lg p-4 transition ${isEditing ? 'border-teal-300 bg-teal-50' : 'hover:border-slate-300'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm text-slate-800">{r.title}</p>
                        {!isEditing && (
                          <p className={`text-xs mt-0.5 ${roleCfg.color}`}>
                            🔒 {roleCfg.label} — {roleCfg.desc}
                          </p>
                        )}
                      </div>
                      {!isEditing && (
                        <button onClick={() => setEditingReport(r)}
                          className="flex items-center gap-1 text-xs text-teal-600 hover:text-teal-800 px-3 py-1.5 border border-teal-200 rounded-lg hover:bg-teal-50 transition">
                          <Pencil size={12} /> แก้ไขสิทธิ์
                        </button>
                      )}
                    </div>

                    {/* Inline editor */}
                    {isEditing && (
                      <div className="mt-3 pt-3 border-t border-teal-200">
                        <p className="text-xs font-medium text-slate-600 mb-2">กำหนด Role ขั้นต่ำที่เข้าถึงได้:</p>
                        <div className="grid grid-cols-3 gap-2 mb-3">
                          {(Object.entries(REPORT_ROLE_CONFIG) as [string, any][]).map(([role, cfg]) => (
                            <button key={role}
                              onClick={() => setEditingReport({ ...editingReport, minRole: role })}
                              className={`p-3 rounded-lg border text-left transition
                                ${editingReport.minRole === role
                                  ? 'border-teal-500 bg-teal-50'
                                  : 'border-slate-200 hover:border-teal-200'}`}>
                              <p className={`text-xs font-semibold ${cfg.color}`}>{cfg.label}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{cfg.desc}</p>
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button onClick={() => setEditingReport(null)}
                            className="px-3 py-1.5 text-xs bg-slate-100 rounded-lg hover:bg-slate-200 transition">
                            ยกเลิก
                          </button>
                          <button onClick={() => handleSaveReportRole(r, editingReport.minRole)}
                            disabled={savingReport}
                            className="px-3 py-1.5 text-xs bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 transition">
                            {savingReport ? 'กำลังบันทึก...' : 'บันทึก'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── Modal สร้าง/แก้ไข User ─────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="font-bold text-slate-800">
                {editUser ? `แก้ไข — ${editUser.fullName}` : 'เพิ่มผู้ใช้ใหม่'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              {/* ชื่อ */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อ-นามสกุล *</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} required />
              </div>

              {/* Username */}
              {!editUser && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Username *</label>
                  <input className="w-full border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                    value={form.username} onChange={e => setForm({...form, username: e.target.value})} required />
                </div>
              )}

              {/* Password */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Password {editUser && <span className="text-slate-400 font-normal">(เว้นว่างไว้ถ้าไม่ต้องการเปลี่ยน)</span>}
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                    required={!editUser} />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-2.5 text-slate-400">
                    {showPass ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Role *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.entries(ROLE_CONFIG) as [Role, any][]).map(([role, cfg]) => (
                    <button key={role} type="button"
                      onClick={() => setForm({...form, role})}
                      className={`p-2.5 rounded-lg border text-center transition
                        ${form.role === role ? `${cfg.bg} border-current ${cfg.color}` : 'border-slate-200 hover:border-slate-300'}`}>
                      <div className="text-base">{cfg.icon}</div>
                      <div className={`text-xs font-medium mt-0.5 ${form.role === role ? cfg.color : 'text-slate-600'}`}>{cfg.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* หน่วยงาน */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">หน่วยงาน</label>
                <select className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  value={form.departmentId} onChange={e => setForm({...form, departmentId: e.target.value})}>
                  <option value="">— ไม่ระบุ —</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              {/* สถานะ */}
              {editUser && (
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-slate-600">สถานะ:</label>
                  <button type="button" onClick={() => setForm({...form, isActive: !form.isActive})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition
                      ${form.isActive ? 'bg-teal-500' : 'bg-slate-300'}`}>
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition
                      ${form.isActive ? 'translate-x-6' : 'translate-x-1'}`}/>
                  </button>
                  <span className="text-xs text-slate-500">{form.isActive ? 'ใช้งาน' : 'ระงับการใช้งาน'}</span>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)}
                  className="flex-1 py-2 border rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition">
                  ยกเลิก
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 py-2 bg-teal-600 text-white rounded-lg text-sm hover:bg-teal-700 disabled:opacity-50 transition">
                  {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
