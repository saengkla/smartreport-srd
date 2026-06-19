import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Plus, Pencil, Trash2, X, Check } from 'lucide-react';

interface Dept { id: number; name: string; }

export const DepartmentManagement = () => {
  const [depts, setDepts] = useState<Dept[]>([]);
  const [modal, setModal] = useState<{ open: boolean; mode: 'add' | 'edit'; dept?: Dept }>({ open: false, mode: 'add' });
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchDepts = async () => {
    try { const res = await api.get('/departments'); setDepts(res.data); }
    catch (e) { console.error(e); }
  };

  useEffect(() => { fetchDepts(); }, []);

  const handleSave = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      if (modal.mode === 'add') {
        await api.post('/departments', { name });
      } else {
        await api.put(`/departments/${modal.dept?.id}`, { name });
      }
      setModal({ open: false, mode: 'add' });
      setName('');
      fetchDepts();
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`ลบหน่วยงาน "${name}" ใช่ไหม?`)) return;
    try { await api.delete(`/departments/${id}`); fetchDepts(); }
    catch (e) { console.error(e); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">จัดการหน่วยงาน</h2>
          <p className="text-slate-500 text-sm mt-1">เพิ่ม แก้ไข ลบหน่วยงานในระบบ</p>
        </div>
        <button onClick={() => { setName(''); setModal({ open: true, mode: 'add' }); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white rounded-xl hover:bg-teal-700 font-medium text-sm">
          <Plus size={16} /> เพิ่มหน่วยงาน
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-slate-500 text-xs uppercase tracking-wider">
              <th className="px-6 py-4 text-left">#</th>
              <th className="px-6 py-4 text-left">ชื่อหน่วยงาน</th>
              <th className="px-6 py-4 text-center">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {depts.map((d, i) => (
              <tr key={d.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-6 py-4 text-slate-400">{i + 1}</td>
                <td className="px-6 py-4 font-medium text-slate-800">{d.name}</td>
                <td className="px-6 py-4 text-center">
                  <div className="flex justify-center gap-2">
                    <button onClick={() => { setName(d.name); setModal({ open: true, mode: 'edit', dept: d }); }}
                      className="p-2 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(d.id, d.name)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-slate-800 text-lg">
                {modal.mode === 'add' ? 'เพิ่มหน่วยงาน' : 'แก้ไขหน่วยงาน'}
              </h3>
              <button onClick={() => setModal({ open: false, mode: 'add' })}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <X size={18} />
              </button>
            </div>
            <div className="p-5">
              <label className="block text-sm font-medium text-slate-700 mb-1">ชื่อหน่วยงาน</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                placeholder="เช่น งานผู้ป่วยนอก (OPD)"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
            </div>
            <div className="flex justify-end gap-3 p-5 border-t">
              <button onClick={() => setModal({ open: false, mode: 'add' })}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm hover:bg-slate-50">
                ยกเลิก
              </button>
              <button onClick={handleSave} disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-xl text-sm hover:bg-teal-700 disabled:opacity-50">
                <Check size={15} /> {loading ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};