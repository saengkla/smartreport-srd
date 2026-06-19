import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Plus, Pencil, Trash2, X, Check } from 'lucide-react';

interface User {
  id: number;
  username: string;
  name: string;
  role: string;
  isActive: boolean;
  department?: { id: number; name: string };
}

interface Dept { id: number; name: string; }

interface Form {
  username: string;
  name: string;
  role: string;
  password: string;
  departmentId: number;
}

export const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Dept[]>([]);
  const [modal, setModal] = useState<{ open: boolean; mode: 'add' | 'edit'; user?: User }>({
    open: false, mode: 'add'
  });
  const [form, setForm] = useState<Form>({
    username: '', name: '', role: 'USER', password: '', departmentId: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    try { const res = await api.get('/users'); setUsers(res.data); }
    catch (e) { console.error(e); }
  };

  const fetchDepts = async () => {
    try { const res = await api.get('/departments'); setDepartments(res.data); }
    catch (e) { console.error(e); }
  };

  useEffect(() => { fetchUsers(); fetchDepts(); }, []);

  const openAdd = () => {
    setForm({ username: '', name: '', role: 'USER', password: '', departmentId: 0 });
    setError('');
    setModal({ open: true, mode: 'add' });
  };

  const openEdit = (u: User) => {
    setForm({
      username: u.username,
      name: u.name,
      role: u.role,
      password: '',
      departmentId: u.department?.id || 0
    });
    setError('');
    setModal({ open: true, mode: 'edit', user: u });
  };

  const handleSave = async () => {
    setError('');
    if (!form.name.trim()) { setError('กรุณากรอกชื่อ-นามสกุล'); return; }
    if (modal.mode === 'add' && !form.password) { setError('กรุณากรอกรหัสผ่าน'); return; }
    if (modal.mode === 'add' && !form.username.trim()) { setError('กรุณากรอก Username'); return; }

    setLoading(true);
    try {
      if (modal.mode === 'add') {
        await api.post('/users', {
          username: form.username,
          name: form.name,
          role: form.role,
          password: form.password,
          departmentId: form.departmentId || null
        });
      } else {
        const payload: any = {
          name: form.name,
          role: form.role,
          departmentId: form.departmentId || null
        };
        if (form.password) payload.password = form.password;
        await api.put(`/users/${modal.user?.id}`, payload);
      }
      setModal({ open: false, mode: 'add' });
      fetchUsers();
    } catch (e: any) {
      setError(e?.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally { setLoading(false); }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`ลบ "${name}" ใช่ไหม?`)) return;
    try { await api.delete(`/users/${id}`); fetchUsers(); }
    catch (e: any) { alert(e?.response?.data?.message || 'ลบไม่สำเร็จ'); }
  };

  const roleBadge = (role: string) => {
    const map: any = {
      ADMIN: 'bg-rose-100 text-rose-700',
      SUPERVISOR: 'bg-amber-100 text-amber-700',
      USER: 'bg-slate-100 text-slate-600'
    };
    return (
      <span className={`text-sm font-semibold px-3 py-1 rounded-full ${map[role] || map.USER}`}>
        {role}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">จัดการ User</h2>
          <p className="text-slate-500 text-base mt-1">เพิ่ม แก้ไข ลบผู้ใช้งานในระบบ</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-5 py-3 bg-teal-600 text-white rounded-xl hover:bg-teal-700 font-semibold text-base">
          <Plus size={18} /> เพิ่ม User
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-slate-500 text-sm font-semibold uppercase tracking-wider">
                <th className="px-6 py-4 text-left">#</th>
                <th className="px-6 py-4 text-left">Username</th>
                <th className="px-6 py-4 text-left">ชื่อ-นามสกุล</th>
                <th className="px-6 py-4 text-left">หน่วยงาน</th>
                <th className="px-6 py-4 text-center">Role</th>
                <th className="px-6 py-4 text-center">สถานะ</th>
                <th className="px-6 py-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-slate-400 text-base">{i + 1}</td>
                  <td className="px-6 py-4 font-mono text-slate-700 text-base">{u.username}</td>
                  <td className="px-6 py-4 font-semibold text-slate-800 text-base">{u.name}</td>
                  <td className="px-6 py-4 text-slate-600 text-base">
                    {u.department?.name || (
                      <span className="text-slate-300 italic">ไม่ระบุ</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">{roleBadge(u.role)}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`text-sm font-semibold px-3 py-1 rounded-full
                      ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {u.isActive ? 'ใช้งาน' : 'ระงับ'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => openEdit(u)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                        title="แก้ไข">
                        <Pencil size={18} />
                      </button>
                      <button onClick={() => handleDelete(u.id, u.name)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="ลบ">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400 text-base">
                    ไม่มีข้อมูลผู้ใช้งาน
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="font-bold text-slate-800 text-xl">
                {modal.mode === 'add' ? 'เพิ่ม User ใหม่' : `แก้ไข: ${modal.user?.username}`}
              </h3>
              <button onClick={() => setModal({ open: false, mode: 'add' })}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-400">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-base rounded-xl">
                  ✗ {error}
                </div>
              )}

              {/* Username */}
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">Username</label>
                <input type="text" value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  disabled={modal.mode === 'edit'}
                  placeholder="ชื่อผู้ใช้สำหรับ login"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base
                    focus:outline-none focus:ring-2 focus:ring-teal-400
                    disabled:bg-slate-50 disabled:text-slate-400" />
              </div>

              {/* ชื่อ-นามสกุล */}
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">ชื่อ-นามสกุล</label>
                <input type="text" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="ชื่อ-นามสกุลจริง"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base
                    focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>

              {/* รหัสผ่าน */}
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">
                  {modal.mode === 'edit' ? 'รหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)' : 'รหัสผ่าน'}
                </label>
                <input type="password" value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder={modal.mode === 'edit' ? 'เว้นว่างถ้าไม่เปลี่ยน' : 'อย่างน้อย 6 ตัวอักษร'}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base
                    focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </div>

              {/* หน่วยงาน */}
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">หน่วยงาน</label>
                <select value={form.departmentId}
                  onChange={e => setForm({ ...form, departmentId: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base
                    focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white">
                  <option value={0}>-- ไม่ระบุหน่วยงาน --</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {/* Role */}
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">Role</label>
                <select value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base
                    focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white">
                  <option value="USER">USER — ผู้ใช้ทั่วไป</option>
                  <option value="SUPERVISOR">SUPERVISOR — หัวหน้างาน</option>
                  <option value="ADMIN">ADMIN — ผู้ดูแลระบบ</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t bg-slate-50 rounded-b-2xl">
              <button onClick={() => setModal({ open: false, mode: 'add' })}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-base font-medium hover:bg-slate-100">
                ยกเลิก
              </button>
              <button onClick={handleSave} disabled={loading}
                className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 text-white
                  rounded-xl text-base font-semibold hover:bg-teal-700 disabled:opacity-50">
                <Check size={17} />
                {loading ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};