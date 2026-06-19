import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Plus, Edit2, Play, Database, Trash2, Table as TableIcon, Download, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function ReportManagement() {
  const [reports, setReports] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '', sqlQuery: '', minRole: 'General Personnel', departmentId: 0
  });
  const [reportDates, setReportDates] = useState<Record<number, { dateStart: string; dateEnd: string }>>({});
  const [queryResult, setQueryResult] = useState<any[] | null>(null);
  const [loadingExecute, setLoadingExecute] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeReportTitle, setActiveReportTitle] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredReports = reports.filter(report => 
  report.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
  (report.department?.name && report.department.name.toLowerCase().includes(searchTerm.toLowerCase()))
);
  // ✅ ดึง role จาก localStorage
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const role = user.role || 'USER';
  const isAdmin = role === 'ADMIN';
  const isSupervisor = role === 'SUPERVISOR';
  const canEdit = isAdmin; // เฉพาะ ADMIN เพิ่ม/แก้ไข/ลบ รายงานได้

  useEffect(() => { loadDepartments(); }, []);

  const loadDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data);
    } catch (err) { console.error('Error loading depts', err); }
  };

  const loadReportsByDept = async (dept: any) => {
    setSelectedDept(dept);
    setQueryResult(null);
    setErrorMessage(null);
    try {
      const res = await api.get(`/reports/department/${dept.id}`);
      setReports(res.data);
    } catch (err) { console.error('Error loading reports', err); }
  };

  const getDates = (reportId: number) => reportDates[reportId] ?? { dateStart: '', dateEnd: '' };

  const setDate = (reportId: number, field: 'dateStart' | 'dateEnd', value: string) => {
    setReportDates(prev => ({
      ...prev,
      [reportId]: { ...getDates(reportId), [field]: value }
    }));
  };

  const handleExportExcel = () => {
    if (!queryResult) return;
    const worksheet = XLSX.utils.json_to_sheet(queryResult);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    XLSX.writeFile(workbook, `Report_${activeReportTitle || 'export'}.xlsx`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingReport) {
        await api.put(`/reports/${editingReport.id}`, formData);
        alert('แก้ไขรายงานสำเร็จ');
      } else {
        await api.post('/reports', formData);
        alert('สร้างรายงานสำเร็จ');
      }
      setIsModalOpen(false);
      loadReportsByDept(selectedDept);
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการบันทึก');
    }
  };

  const handleDelete = async (reportId: number) => {
    if (!confirm('ยืนยันการลบรายงานนี้?')) return;
    try {
      await api.delete(`/reports/${reportId}`);
      alert('ลบรายงานสำเร็จ');
      loadReportsByDept(selectedDept);
    } catch (err) { alert('ไม่สามารถลบรายงานได้'); }
  };

  const handleExecute = async (report: any) => {
    const { dateStart, dateEnd } = getDates(report.id);
    if (!dateStart || !dateEnd) {
      setErrorMessage('กรุณาเลือกวันที่เริ่มต้นและวันที่สิ้นสุดก่อนออกรายงาน');
      return;
    }
    setLoadingExecute(true);
    setErrorMessage(null);
    setQueryResult(null);
    setActiveReportTitle(report.title);
    try {
      const res = await api.post(`/reports/${report.id}/execute`, { dateStart, dateEnd });
      setQueryResult(res.data);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'รัน SQL ผิดพลาด');
    } finally {
      setLoadingExecute(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4 p-4 overflow-hidden bg-slate-50">
      <div className="flex flex-1 gap-4 overflow-hidden">
       {/* Sidebar หน่วยงาน */}
        <div className="w-64 bg-white p-4 rounded-xl shadow-sm border flex flex-col">
          <h2 className="font-bold mb-4 flex items-center gap-2 border-b pb-2 text-slate-700">
            <Database size={18} /> หน่วยงาน
          </h2>
          <div className="overflow-y-auto flex-1 space-y-1">
            {departments.map(d => (
              <button key={d.id} onClick={() => loadReportsByDept(d)}
                className={`w-full text-left p-2 rounded text-sm transition
                  ${selectedDept?.id === d.id ? 'bg-teal-700 text-white' : 'hover:bg-slate-100 text-slate-600'}`}>
                {d.name}
              </button>
            ))}
          </div>
        </div>

        {/* รายการรายงาน */}
        <div className="flex-1 bg-white p-4 rounded-xl shadow-sm border flex flex-col overflow-hidden">
          <div className="flex justify-between items-center mb-4 border-b pb-2">
            <div className="mb-6">
                <div className="relative"> {/*ปุ่มค้นหา*/}
                  <input
                    type="text"
                    placeholder="ค้นหาชื่อรายงาน หรือชื่อหน่วยงาน"
                    className="w-full pl-10 pr-4 py-2 border rounded-lg shadow-sm focus:ring-2 focus:ring-teal-500 outline-none"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <span className="absolute left-3 top-2.5 text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </span>
                </div>
              </div>
            <h3 className="font-semibold text-slate-700 text-sm">
              {selectedDept ? `รายงาน: ${selectedDept.name}` : 'เลือกหน่วยงาน'}
            </h3>

            {/* ✅ เฉพาะ ADMIN เห็นปุ่มเพิ่มรายงาน */}
            {canEdit && selectedDept && (
              <button onClick={() => {
                setEditingReport(null);
                setFormData({ title: '', sqlQuery: '', minRole: 'General Personnel', departmentId: selectedDept.id });
                setIsModalOpen(true);
              }} className="bg-teal-600 text-white px-3 py-1 rounded text-xs flex items-center gap-1 hover:bg-teal-700">
                <Plus size={16} /> เพิ่มรายงาน
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1 space-y-2">
            {filteredReports.map(r => (
                <div key={r.id} className="flex flex-wrap items-center justify-between p-5 border-2 rounded-xl hover:border-teal-400 bg-white shadow-sm gap-4">
                  {/* ชื่อรายงาน: เพิ่มขนาดตัวอักษรและทำเป็นตัวหนา */}
                  <span className="font-medium text-sm text-slate-800 flex-1 min-w-[200px]">
                    {r.title}
                  </span>

                  <div className="flex items-center gap-3">
                    {/* ปุ่มแก้ไข/ลบ: ขยายขนาดไอคอนด้วย text-xl หรือ p-2 */}
                    <button onClick={() => { setEditingReport(r); setFormData(r); setIsModalOpen(true); }} className="p-2.5 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg">
                      <Edit2 size={20}/>
                    </button>
                    <button onClick={() => handleDelete(r.id)} className="p-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 size={20}/>
                    </button>

                    {/* ปฏิทิน: เพิ่มขนาด input และเพิ่ม padding ให้กดง่ายขึ้น */}
                    <input type="date" value={getDates(r.id).dateStart} onChange={e => setDate(r.id, 'dateStart', e.target.value)} className="border p-2.5 rounded-lg text-sm w-36" />
                    <input type="date" value={getDates(r.id).dateEnd} onChange={e => setDate(r.id, 'dateEnd', e.target.value)} className="border p-2.5 rounded-lg text-sm w-36" />
                    
                    {/* ปุ่มออกรายงาน: ขยายขนาดปุ่มและตัวอักษร */}
                    <button onClick={() => handleExecute(r)} className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-blue-700 shadow-md">
                      <Play size={18}/> ออกรายงาน
                    </button>
                  </div>
                </div>
              ))}
                {filteredReports.length === 0 && (
                  <div className="text-center py-10 text-red-500">
                    ไม่พบรายการรายงานที่ค้นหา
                  </div>
                )}

            {reports.length === 0 && selectedDept && (
              <p className="text-slate-400 text-sm text-center mt-10">ไม่มีรายงานในหน่วยงานนี้</p>
            )}
          </div>
        </div>
      </div>

    {/* ผลลัพธ์ - ปรับตารางเป็น text-sm */}
      <div className="bg-white p-4 rounded-xl shadow-sm border h-72 flex flex-col">
        <div className="flex justify-between items-center mb-2">
          <h3 className="font-bold text-base text-slate-700 flex items-center gap-2">
            <TableIcon size={20} /> ผลลัพธ์
          </h3>
          {queryResult && (
            <button onClick={handleExportExcel} className="bg-green-600 text-white px-4 py-2 rounded text-sm font-bold flex items-center gap-2">
              <Download size={18} /> Excel
            </button>
          )}
        </div>
        <div className="flex-1 overflow-auto bg-slate-50 border rounded-lg p-2">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-200 sticky top-0">
                <tr>
                  {Object.keys(queryResult?.[0] || {}).map(k => (
                    <th key={k} className="p-3 border border-slate-300 font-bold text-slate-700">{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {queryResult?.map((r, i) => (
                  <tr key={i} className="odd:bg-white even:bg-slate-50 hover:bg-teal-50">
                    {Object.values(r).map((v: any, j) => (
                      <td key={j} className="p-3 border border-slate-200 text-slate-700">{String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
        </div>
      </div>

      {/* ✅ Modal เพิ่ม/แก้ไข — เฉพาะ ADMIN เท่านั้น */}
      {isModalOpen && canEdit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-xl w-full max-w-lg">
            <h2 className="text-lg font-bold mb-4">
              {editingReport ? 'แก้ไขรายงาน' : 'สร้างรายงานใหม่'}
            </h2>

            <input className="w-full border p-2 mb-3 rounded text-sm" placeholder="ชื่อรายงาน"
              value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />

            <select className="w-full border p-2 mb-3 rounded text-sm"
              value={formData.departmentId}
              onChange={e => setFormData({ ...formData, departmentId: Number(e.target.value) })} required>
              <option value={0}>-- เลือกแผนก --</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>

            <textarea className="w-full border p-2 mb-3 rounded font-mono text-sm"
              placeholder="SQL Query (ใช้ {dateStart} และ {dateEnd} สำหรับวันที่)"
              value={formData.sqlQuery}
              onChange={e => setFormData({ ...formData, sqlQuery: e.target.value })}
              rows={6} required />

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">ระดับสิทธิ์ขั้นต่ำ</label>
              <select className="w-full border p-2 rounded text-sm"
                value={formData.minRole}
                onChange={e => setFormData({ ...formData, minRole: e.target.value })}>
                <option value="USER">ทั่วไป (USER)</option>
                <option value="SUPERVISOR">หัวหน้า (SUPERVISOR)</option>
                <option value="ADMIN">ผู้ดูแลระบบ (ADMIN)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded hover:bg-slate-200 text-sm">
                ยกเลิก
              </button>
              <button type="submit"
                className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700 text-sm">
                บันทึก
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
