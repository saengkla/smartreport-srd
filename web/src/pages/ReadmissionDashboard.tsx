import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Cell } from 'recharts';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { AlertTriangle, RefreshCw, Calendar } from 'lucide-react';
import { ReadmissionModal } from '../components/dashboard/ReadmissionModal';

interface WardReadmit {
  ward: string;
  readmit_count: number;
  total_admit: number;
  rate: number;
}
// ฟังก์ชันแปลงค่า rate เป็นสี gradient
// ไล่เฉดสีพาสเทลจากม่วง → ฟ้า → ชมพู
const getPastelGradientColor = (rate: number) => {
  // จำกัดค่า rate ระหว่าง 0–20%
  const clamped = Math.min(rate, 20);
  // คำนวณเปอร์เซ็นต์ (0 = ม่วง, 10 = ฟ้า, 20 = ชมพู)
  const pct = clamped / 20;

  // ไล่ hue จาก 280° (ม่วง) → 200° (ฟ้า) → 330° (ชมพู)
  const hue = pct < 0.5
    ? 280 - (pct * 2 * 80)   // ม่วง → ฟ้า
    : 200 + ((pct - 0.5) * 2 * 130); // ฟ้า → ชมพู

  return `hsl(${hue}, 70%, 85%)`; // saturation 70%, lightness 85% = พาสเทล
};

const getDefaultRange = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    start: first.toISOString().split('T')[0],
    end: now.toISOString().split('T')[0],
  };
};

const RATE_TARGET = 5; // เป้าหมาย readmission rate <= 5%

export const ReadmissionDashboard = () => {
  const [data, setData] = useState<WardReadmit[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [dateRange, setDateRange] = useState(getDefaultRange());

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/readmission', {
        params: { dateStart: dateRange.start, dateEnd: dateRange.end }
      });
      setData(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [dateRange]);

  const totalReadmit = data.reduce((s, d) => s + d.readmit_count, 0);
  const totalAdmit   = data.reduce((s, d) => s + d.total_admit, 0);
  const overallRate  = totalAdmit > 0
    ? parseFloat(((totalReadmit / totalAdmit) * 100).toFixed(1))
    : 0;

  const RateTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-sm">
        <p className="font-bold text-slate-800 mb-1">Ward {d.ward}</p>
        <p className="text-rose-600 font-bold">Readmit: {d.readmit_count} ราย</p>
        <p className="text-slate-500 text-xs mt-1">จาก Admit ทั้งหมด {d.total_admit} ราย</p>
        <p className={`text-xs font-semibold mt-1 ${d.rate <= RATE_TARGET ? 'text-emerald-600' : 'text-rose-600'}`}>
          อัตรา {d.rate}% {d.rate <= RATE_TARGET ? '✓ ผ่านเกณฑ์' : '✗ เกินเกณฑ์'}
        </p>
      </div>
    );
  };

  const sortedByRate = [...data].sort((a, b) => b.rate - a.rate);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle size={18} className="text-rose-500" />
            Readmission Rate Dashboard
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            อัตราผู้ป่วยกลับมา Admit ซ้ำภายใน 28 วัน แยกตาม Ward
          </p>
        </div>
        <button onClick={fetchData} disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-600
            text-xs font-medium rounded-lg hover:bg-slate-200 disabled:opacity-50">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          รีเฟรช
        </button>
      </div>

      {/* Date Filter */}
      <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-sm">
        <Calendar size={16} className="text-rose-500 shrink-0" />
        <span className="text-xs font-semibold text-slate-600">ช่วงข้อมูล:</span>
        <input type="date" value={dateRange.start}
          onChange={e => setDateRange(p => ({ ...p, start: e.target.value }))}
          className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs
            focus:outline-none focus:ring-2 focus:ring-rose-400" />
        <span className="text-slate-400 text-xs">ถึง</span>
        <input type="date" value={dateRange.end}
          onChange={e => setDateRange(p => ({ ...p, end: e.target.value }))}
          className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs
            focus:outline-none focus:ring-2 focus:ring-rose-400" />
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-rose-500 to-red-600 px-5 py-4 rounded-xl text-white shadow-md relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-1">Readmission ทั้งหมด</p>
          <p className="text-3xl font-bold">{totalReadmit} <span className="text-xs font-normal opacity-70">ราย</span></p>
        </div>
        <div className="bg-gradient-to-br from-slate-600 to-slate-700 px-5 py-4 rounded-xl text-white shadow-md relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-1">Admit ทั้งหมด</p>
          <p className="text-3xl font-bold">{totalAdmit} <span className="text-xs font-normal opacity-70">ราย</span></p>
        </div>
        <div className={`bg-gradient-to-br ${overallRate <= RATE_TARGET ? 'from-emerald-500 to-teal-600' : 'from-amber-500 to-orange-600'}
          px-5 py-4 rounded-xl text-white shadow-md relative overflow-hidden`}>
          <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-1">อัตรา Readmission</p>
          <p className="text-3xl font-bold">{overallRate}% <span className="text-xs font-normal opacity-70">เป้า ≤{RATE_TARGET}%</span></p>
        </div>
      </div>

      {/* Bar Chart by Ward */}
      <div className="bg-white p-5 rounded-xl shadow-sm border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-700">อัตรา Readmission แยกตาม Ward</h3>
          <button onClick={() => setShowDetail(true)}
            className="text-xs text-rose-600 font-medium hover:underline">
            ดูรายชื่อผู้ป่วย →
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-40 gap-2 text-slate-400">
            <RefreshCw size={18} className="animate-spin" /> กำลังโหลด...
          </div>
        ) : (
          <div style={{ height: Math.max(300, sortedByRate.length * 45) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sortedByRate} layout="vertical"
                margin={{ left: 10, right: 40, top: 5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 10 }} unit="%" />
                <YAxis dataKey="ward" type="category" width={80}
                  tick={{ fontSize: 11, fill: '#374151' }}
                  tickFormatter={(v: string) => `Ward ${v}`} />
                <Tooltip content={<RateTooltip />} />
                <ReferenceLine x={RATE_TARGET} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1.5}
                  label={{ value: `เป้า ${RATE_TARGET}%`, position: 'top', fontSize: 10, fill: '#ef4444' }} />
                <Bar dataKey="rate" radius={[0, 4, 4, 0]}
                  label={{ position: 'right', formatter: (v: number) => `${v}%`, fontSize: 10, fill: '#64748b' }}>
                  {sortedByRate.map((entry, i) => (
                    <Cell key={`cell-${i}`} fill={getPastelGradientColor(entry.rate)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {!loading && data.length === 0 && (
          <p className="text-center text-slate-400 text-sm py-10">
            ไม่พบข้อมูล Readmission ในช่วงเวลาที่เลือก
          </p>
        )}
      </div>

      {/* Detail table */}
      <div className="bg-white p-5 rounded-xl shadow-sm border overflow-hidden">
        <h3 className="text-sm font-bold text-slate-700 mb-3">ตารางสรุปแยก Ward</h3>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-slate-500 text-xs uppercase tracking-wider">
              <th className="px-4 py-2.5 text-left">Ward</th>
              <th className="px-4 py-2.5 text-center">Readmit</th>
              <th className="px-4 py-2.5 text-center">Admit ทั้งหมด</th>
              <th className="px-4 py-2.5 text-center">อัตรา</th>
              <th className="px-4 py-2.5 text-center">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {sortedByRate.map((d, i) => (
              <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-4 py-2.5 font-medium text-slate-800">Ward {d.ward}</td>
                <td className="px-4 py-2.5 text-center text-rose-600 font-bold">{d.readmit_count}</td>
                <td className="px-4 py-2.5 text-center text-slate-600">{d.total_admit}</td>
                <td className="px-4 py-2.5 text-center font-bold">{d.rate}%</td>
                <td className="px-4 py-2.5 text-center">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
                    ${d.rate <= RATE_TARGET ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {d.rate <= RATE_TARGET ? 'ผ่านเกณฑ์' : 'เกินเกณฑ์'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showDetail && (
        <ReadmissionModal dateRange={dateRange} onClose={() => setShowDetail(false)} />
      )}
    </div>
  );
};
