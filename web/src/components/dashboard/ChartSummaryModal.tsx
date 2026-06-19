import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { X, ArrowLeft, RefreshCw, FileText } from 'lucide-react';

interface ChartDetail {
  doctor_name: string;
  completed: number;
  pending: number;
  total_cases: number;
  percentage: number;
}

interface Props {
  onClose: () => void;
}

// หาช่วงเดือนที่แล้วอัตโนมัติ
const getLastMonthRange = () => {
  const now = new Date();
  // ✅ วันแรกและวันสุดท้ายของเดือนที่แล้ว (ตรงกับ getChartSummaryLastMonth)
  const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastDay  = new Date(now.getFullYear(), now.getMonth(), 0);
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  return { dateStart: fmt(firstDay), dateEnd: fmt(lastDay) };
};

const getThaiMonthYear = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
};

export const ChartSummaryModal = ({ onClose }: Props) => {
  const [data, setData] = useState<ChartDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const def = getLastMonthRange();
  const [dateStart, setDateStart] = useState(def.dateStart);
  const [dateEnd, setDateEnd] = useState(def.dateEnd);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/chart-summary-detail', {
        params: { dateStart, dateEnd }
      });
      setData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = data.filter(d =>
    d.doctor_name?.toLowerCase().includes(search.toLowerCase())
  );

  // สรุปรวม
  const totalCompleted  = filtered.reduce((s, d) => s + Number(d.completed),   0);
  const totalPending    = filtered.reduce((s, d) => s + Number(d.pending),     0);
  const totalCases      = filtered.reduce((s, d) => s + Number(d.total_cases), 0);
  const totalPct        = totalCases > 0
    ? ((totalCompleted / totalCases) * 100).toFixed(1) : '0.0';

  const pctColor = (pct: number) => {
    if (pct >= 90) return 'text-emerald-600 font-bold';
    if (pct >= 70) return 'text-amber-500 font-bold';
    return 'text-rose-600 font-bold';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b bg-emerald-50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <button onClick={onClose}
              className="flex items-center gap-1.5 text-sm font-medium text-emerald-700
                bg-white px-3 py-1.5 rounded-lg border border-emerald-200 hover:bg-emerald-50">
              <ArrowLeft size={15} /> ย้อนกลับ
            </button>
            <div className="flex items-center gap-2 text-emerald-800">
              <FileText size={18} />
              <h2 className="text-lg font-bold">รายละเอียดการสรุป Chart</h2>
            </div>
          </div>
          <button onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={20} />
          </button>
        </div>

        {/* Filter bar */}
        <div className="px-5 py-3 border-b flex flex-wrap gap-3 items-end bg-white">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">วันที่เริ่มต้น</label>
            <input type="date" value={dateStart}
              onChange={e => setDateStart(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm
                focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">วันที่สิ้นสุด</label>
            <input type="date" value={dateEnd}
              onChange={e => setDateEnd(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm
                focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
          <button onClick={fetchData}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 text-white
              text-sm font-medium rounded-lg hover:bg-emerald-700">
            <RefreshCw size={14} /> ค้นหา
          </button>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-slate-500 mb-1">ค้นหาแพทย์</label>
            <input type="text" placeholder="พิมพ์ชื่อแพทย์..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm
                focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
        </div>

        {/* Summary bar */}
        <div className="grid grid-cols-4 gap-0 border-b">
          {[
            { label: 'สรุปแล้ว',     value: totalCompleted, color: 'bg-emerald-50 text-emerald-700' },
            { label: 'ยังไม่สรุป',   value: totalPending,   color: 'bg-amber-50 text-amber-700' },
            { label: 'เคสทั้งหมด',   value: totalCases,     color: 'bg-slate-50 text-slate-700' },
            { label: '% รวม',        value: `${totalPct}%`,  color: 'bg-teal-50 text-teal-700' },
          ].map(item => (
            <div key={item.label}
              className={`${item.color} px-5 py-3 text-center border-r last:border-r-0`}>
              <p className="text-xs font-medium opacity-70">{item.label}</p>
              <p className="text-2xl font-extrabold mt-0.5">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40 gap-3 text-slate-400">
              <RefreshCw size={20} className="animate-spin" />
              <span>กำลังโหลด...</span>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-500 text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">ชื่อแพทย์</th>
                  <th className="px-4 py-3 text-center">สรุปแล้ว</th>
                  <th className="px-4 py-3 text-center">ยังไม่สรุป</th>
                  <th className="px-4 py-3 text-center">เคสทั้งหมด</th>
                  <th className="px-4 py-3 text-center">% การสรุป</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, i) => (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{row.doctor_name}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="bg-emerald-100 text-emerald-700 font-bold px-2.5 py-0.5 rounded-full">
                        {row.completed}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-bold px-2.5 py-0.5 rounded-full
                        ${Number(row.pending) > 0
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-400'}`}>
                        {row.pending}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600 font-medium">
                      {row.total_cases}
                    </td>
                    <td className={`px-4 py-3 text-center text-base ${pctColor(Number(row.percentage))}`}>
                      {row.percentage}%
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t bg-slate-50 rounded-b-2xl flex justify-between items-center">
          <span className="text-xs text-slate-400">
            ข้อมูล: {getThaiMonthYear(dateStart)} — {getThaiMonthYear(dateEnd)}
          </span>
          <button onClick={onClose}
            className="px-4 py-2 bg-slate-700 text-white text-sm font-medium
              rounded-xl hover:bg-slate-800">
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};