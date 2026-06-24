import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { X, ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react';

interface ReadmitDetail {
  hn: string;
  fullname: string;
  ward: string;
  previous_an: string;
  readmit_an: string;
  discharge_date: string;
  readmit_date: string;
  days_between: number;
  icd10: string;
}

interface Props {
  dateRange: { start: string; end: string };
  onClose: () => void;
}

export const ReadmissionModal = ({ dateRange, onClose }: Props) => {
  const [data, setData] = useState<ReadmitDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/reports/readmission-detail', {
      params: { dateStart: dateRange.start, dateEnd: dateRange.end }
    }).then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, [dateRange]);

  const filtered = data.filter(d =>
    d.hn.includes(search) ||
    d.fullname.toLowerCase().includes(search.toLowerCase()) ||
    (d.ward || '').toLowerCase().includes(search.toLowerCase())
  );

  const daysBadge = (days: number) => {
    if (days <= 7)  return 'bg-rose-100 text-rose-700';
    if (days <= 14) return 'bg-amber-100 text-amber-700';
    return 'bg-blue-100 text-blue-700';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col">

        <div className="flex items-center justify-between p-4 border-b bg-rose-50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <button onClick={onClose}
              className="flex items-center gap-1 text-sm text-rose-700 bg-white
                px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50">
              <ArrowLeft size={14} /> ย้อนกลับ
            </button>
            <div className="flex items-center gap-2 text-rose-800">
              <AlertTriangle size={18} />
              <h2 className="text-base font-bold">รายชื่อผู้ป่วย Readmission ภายใน 28 วัน</h2>
              <span className="bg-rose-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                {data.length} ราย
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="px-4 py-3 border-b">
          <input type="text" placeholder="ค้นหา HN, ชื่อ, Ward..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full px-4 py-2 text-sm border border-slate-200 rounded-xl
              focus:outline-none focus:ring-2 focus:ring-rose-400" />
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center items-center h-40 gap-2 text-slate-400">
              <RefreshCw size={18} className="animate-spin" /> กำลังโหลด...
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-500 text-xs uppercase tracking-wider">
                  <th className="px-3 py-3 text-left">#</th>
                  <th className="px-3 py-3 text-left">HN</th>
                  <th className="px-3 py-3 text-left">ชื่อ-นามสกุล</th>
                  <th className="px-3 py-3 text-center">Ward</th>
                  <th className="px-3 py-3 text-center">วันจำหน่าย</th>
                  <th className="px-3 py-3 text-center">วัน Readmit</th>
                  <th className="px-3 py-3 text-center">ห่างกัน</th>
                  <th className="px-3 py-3 text-center">ICD10</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-slate-400 text-xs">{i + 1}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{r.hn}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{r.fullname}</td>
                    <td className="px-3 py-2.5 text-center text-slate-600">{r.ward}</td>
                    <td className="px-3 py-2.5 text-center text-slate-500 text-xs">{r.discharge_date}</td>
                    <td className="px-3 py-2.5 text-center text-slate-500 text-xs">{r.readmit_date}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${daysBadge(r.days_between)}`}>
                        {r.days_between} วัน
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {r.icd10 || '-'}
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-12 text-slate-400">ไม่พบข้อมูล</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="px-4 py-3 border-t bg-slate-50 rounded-b-2xl flex justify-between items-center">
          <span className="text-xs text-slate-400">ข้อมูลปกปิดบางส่วนเพื่อคุ้มครองความเป็นส่วนตัว</span>
          <button onClick={onClose}
            className="px-4 py-2 bg-slate-700 text-white text-sm font-medium rounded-xl hover:bg-slate-800">
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};
