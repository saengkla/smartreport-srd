import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { KPICard } from '../components/dashboard/KPICard';
import { TrendChart } from '../components/dashboard/TrendChart';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PatientModal } from '../components/dashboard/PatientModal';
import { ChartSummaryModal } from '../components/dashboard/ChartSummaryModal';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
//import { Calendar, Bell } from 'lucide-react';
import { Bell } from 'lucide-react';
import { KpiScorecard } from '../components/dashboard/KpiScorecard';
import RevenueCenter from './RevenueCenter';
import { ReadmissionDashboard } from './ReadmissionDashboard';
import { WardCensusDashboard } from './WardCensusDashboard';
import { ReferOutModal } from '../components/dashboard/ReferOutModal';
interface ChartSummary {
  completed: number;
  pending: number;
  total: number;
  percentage: number;
}

interface DashboardStats {
  opVisit: number;
  admit: number;
  cmi: number;
  cmiMonth: string;
  census: number;
  occupancy: number;
  erVisit: number;
  alos: number;
  turnover: number;
  appointments: number;
  dcCount: number;
 refer: { ref_opd: number; ref_ipd: number; ref_lr: number; ref_dent: number; ref_er: number };
  er: { er_emergency_level: number; cnt: number; type: string }[];
  chartSummary: ChartSummary;
  monthName?: string;
}

// ---- Date Range Picker ----
const formatLocalDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const getDefaultRange = () => {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth() - 6, 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    start: formatLocalDate(firstDay),
    end: formatLocalDate(lastDay),
  };
};

export const DashboardHome = () => {
  const [admitTrend, setAdmitTrend] = useState<any[]>([]);
  const [monthlyTable, setMonthlyTable] = useState<any[]>([]);
  const [overdueCount, setOverdueCount] = useState(0);
  const [stats, setStats] = useState<DashboardStats>({
    opVisit: 0, admit: 0, cmi: 0, cmiMonth: '',
    census: 0, occupancy: 0, erVisit: 0,
    alos: 0, turnover: 0, appointments: 0, dcCount: 0,
    refer: { ref_opd: 0, ref_ipd: 0, ref_lr: 0, ref_dent: 0, ref_er: 0 },
    er: [],
    chartSummary: { completed: 0, pending: 0, total: 0, percentage: 0 }
  });

  const [modal, setModal] = useState<{ open: boolean; type: 'opd' | 'ipd' }>({ open: false, type: 'opd' });
  const [showChartModal, setShowChartModal] = useState(false);
  const [showReferModal, setShowReferModal] = useState(false);
  const [dateRange, setDateRange] = useState(getDefaultRange());
  const [activeView, setActiveView] = useState<'dashboard' | 'scorecard' | 'revenue' | 'readmission' | 'ward'>('dashboard');

  // ---- Fetch ----
  const fetchData = async () => {
    try {
      const [summary, trend, monthly, chartSummary] = await Promise.all([
        api.get('/reports/dashboard-summary'),
        api.get('/reports/cmi-trend'),
        api.get('/reports/monthly-report', {
          params: { dateStart: dateRange.start, dateEnd: dateRange.end }
        }),
        api.get('/reports/chart-summary'),
      ]);
      setStats({ ...summary.data, chartSummary: chartSummary.data });
      setMonthlyTable(monthly.data);
      const admitData = (monthly.data as any[]) 
        .slice().reverse() 
        .map((r: any) => ({ month: r.month_label, admit: Number(r.an_count) }));
      setAdmitTrend(admitData);
    } catch (error) {
      console.error('ดึงข้อมูลไม่สำเร็จ:', error);
    }
  };
 
  useEffect(() => {
    fetchData();
  }, [dateRange.start, dateRange.end]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  // ---- Alerts ----
  const alerts: { type: 'danger' | 'warning'; msg: string }[] = [];
  if (Number(stats.cmi) < 0.6)
    alerts.push({ type: 'danger', msg: `ค่า CMI ต่ำกว่าเกณฑ์ (${stats.cmi})` });
  if (Number(stats.occupancy) > 100)
    alerts.push({ type: 'danger', msg: `ครองเตียงเกิน 100% (${stats.occupancy}%)` });
  if (Number(stats.alos) > 5)
    alerts.push({ type: 'warning', msg: `ALOS สูงกว่าปกติ (${stats.alos} วัน)` });

  // ---- Export ----
  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(monthlyTable);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'รายงานรายเดือน');
    XLSX.writeFile(wb, `hospital_report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Hospital Monthly Report', 14, 16);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString('th-TH')}`, 14, 24);
    autoTable(doc, {
      head: [['Month', 'AN', 'Days', 'Occupancy%', 'CMI', 'RW']],
      body: monthlyTable.map((r: any) => [
        r.month_label, r.an_count, r.total_days, r.occupancy_rate + '%', r.cmi, r.total_rw
      ]),
      startY: 30,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [5, 150, 105] },
      alternateRowStyles: { fillColor: [240, 253, 244] },
    });
    doc.save(`hospital_report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // ---- Chart Goal ----
  const CHART_GOAL = 95;
  const chartPct = Number(stats.chartSummary?.percentage || 0);

  // ---- Admit Tooltip Component ----
  const AdmitTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const admit = payload[0].value;
    const total = admitTrend.reduce((s: number, d: any) => s + d.admit, 0);
    const pct = total > 0 ? ((admit / total) * 100).toFixed(1) : '0';
    const max = Math.max(...admitTrend.map((d: any) => d.admit));
    const isPeak = admit === max;
    const vsGoal = admit - 365;
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-sm min-w-[190px]">
        <p className="font-bold text-slate-700 mb-2">{label}</p>
        <p className="text-blue-600 font-bold text-lg">Admit: {admit} ราย</p>
        <p className="text-slate-500 text-xs mt-1">สัดส่วน: {pct}% ของทั้งหมด</p>
        <div className={`text-xs font-semibold mt-1.5 px-2 py-1 rounded-lg
          ${vsGoal >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
          {vsGoal >= 0
            ? `✓ เกินเกณฑ์ +${vsGoal} ราย`
            : `✗ ต่ำกว่าเกณฑ์ ${vsGoal} ราย`}
        </div>
        {isPeak && <p className="text-rose-500 text-xs font-semibold mt-1">🔴 เดือน Peak สูงสุด</p>}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-4">
      {/* ===== 1. Notification Bar — Chart ค้างเกิน 7 วัน ===== */} 
      {overdueCount > 0 && (
        <div className="flex items-center gap-3 px-5 py-3 rounded-xl border
          bg-amber-50 border-amber-300 text-amber-800 text-sm font-medium shadow-sm">
          <Bell size={18} className="shrink-0 text-amber-500" />
          <span> 
            ⚠️ มี <strong>{overdueCount} เคส</strong> ที่ยังไม่สรุป Chart เดือนที่ผ่านมา
            — กรุณาตรวจสอบและดำเนินการ
          </span> 
          <button onClick={() => setShowChartModal(true)}
            className="ml-auto px-3 py-1 bg-amber-500 text-white text-xs
              font-semibold rounded-lg hover:bg-amber-600 whitespace-nowrap">
            ดูรายละเอียด
          </button>
        </div>
      )}  
      {/* ===== Toggle View Buttons (แสดงเสมอ) ===== */}
      <div className="flex flex-wrap gap-2 bg-white rounded-xl border border-slate-200 p-1 shadow-sm"> 
        {[
          { key: 'dashboard', label: '📊 Dashboard' },
          { key: 'scorecard', label: '🎯 KPI Scorecard' },
          { key: 'revenue', label: '💰 Revenue Center' },
          { key: 'readmission', label: '⚠️ Readmission' },
          { key: 'ward', label: '🛏️ Ward Census' }, 
        ].map(t => (
          <button key={t.key} onClick={() => setActiveView(t.key as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${activeView === t.key
                ? 'bg-teal-600 text-white shadow'
                : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ===== Conditional Rendering ตาม activeView ===== */}
   {activeView === 'ward' ? (
  <WardCensusDashboard />
) : activeView === 'readmission' ? (
  <ReadmissionDashboard />
) : activeView === 'revenue' ? (   
  <RevenueCenter />
) : activeView === 'scorecard' ? (
  <KpiScorecard />
) : (
  <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div onClick={() => setModal({ open: true, type: 'opd' })} className="cursor-pointer">
              <KPICard title="OP Visit (Real-time)" value={stats.opVisit}
                unit="คน" status="good" trend="คลิกเพื่อดูรายชื่อ" />
            </div>
            <div onClick={() => setModal({ open: true, type: 'ipd' })} className="cursor-pointer">
              <KPICard title="รับ Admit ตึกผู้ป่วยใน วันนี้" value={stats.admit}
                unit="คน" status="good" trend="คลิกเพื่อดูรายชื่อ" />
            </div>
            <KPICard 
              title="CMI เดือนที่แล้ว" value={stats.cmi}
              unit="มาตรฐาน >= 0.6"
              status={Number(stats.cmi) >= 0.6 ? 'good' : 'danger'}
              trend={`ข้อมูล ${stats.cmiMonth}`} />
            <KPICard title="อัตราครองเตียง" value={`${stats.occupancy}%`}
              unit="%" status={Number(stats.occupancy) > 80 ? 'warning' : 'good'}
              trend="ความหนาแน่น" />
          </div>

          {/* Alerts */}
          {alerts.length > 0 && (
            <div className="space-y-2">
              {alerts.map((a, i) => (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border text-sm font-medium
                  ${a.type === 'danger'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-amber-50 border-amber-200 text-amber-700'}`}>
                  <span>{a.type === 'danger' ? '🔴' : '🟡'}</span>
                  {a.msg}
                </div>
              ))}
            </div>
          )}

          {/* กราฟ Admit Trend + CMI Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
            {/* Admit Line Chart */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl shadow-sm border">
              <h2 className="font-bold text-lg mb-1 text-slate-700">แนวโน้ม Admit รายเดือน</h2>
              <p className="text-xs text-slate-400 mb-4">เส้นสีแดงคือเกณฑ์มาตรฐาน 365 AN</p>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={admitTrend} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                    <Tooltip content={<AdmitTooltip />} />
                    <ReferenceLine
                      y={365}
                      stroke="#ef4444"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                      label={({ viewBox }: any) => {
                        const { x, y, width } = viewBox;
                        return (
                          <g>
                            <rect x={x + width - 65} y={y - 18} width={63} height={16} rx={4} fill="#fef2f2" />
                            <text x={x + width - 33} y={y - 6}
                              textAnchor="middle" fill="#ef4444" fontSize={11} fontWeight={600}>
                              มาตรฐาน
                            </text>
                          </g>
                        );
                      }}
                    />
                    <Line
                      type="monotone" dataKey="admit"
                      stroke="#3b82f6" strokeWidth={3}
                      dot={(props: any) => {
                        const { cx, cy, payload } = props;
                        const max = Math.max(...admitTrend.map((d: any) => d.admit));
                        const isPeak = payload.admit === max;
                        return (
                          <g key={payload.month}>
                            {isPeak && <circle cx={cx} cy={cy} r={14} fill="#ef4444" opacity={0.15} />}
                            <circle cx={cx} cy={cy} r={isPeak ? 7 : 5}
                              fill={isPeak ? '#ef4444' : '#3b82f6'}
                              stroke="white" strokeWidth={2} />
                          </g>
                        );
                      }}
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-6 h-0.5 bg-blue-500 inline-block rounded" /> Admit รายเดือน
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-6 h-0.5 bg-red-500 inline-block rounded" style={{ borderTop: '2px dashed #ef4444', background: 'none' }} />
                  มาตรฐาน 365 AN
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Peak สูงสุด
                </span>
              </div>
            </div>

            {/* CMI Trend */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl shadow-sm border">
              <h2 className="font-bold text-lg mb-1 text-slate-700">แนวโน้ม CMI รายเดือน</h2>
              <p className="text-xs text-slate-400 mb-4">เส้นสีแดงคือเกณฑ์มาตรฐาน 0.6</p>
              <TrendChart data={monthlyTable} />
            </div>
          </div>
 
          {/* ตารางข้อมูลรายเดือน */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg text-emerald-700">ข้อมูลผู้ป่วยรายเดือน</h2>
              <div className="flex gap-2">
                <button onClick={exportExcel}
                  className="px-3 py-1.5 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">
                  Excel
                </button>
                <button onClick={exportPDF}
                  className="px-3 py-1.5 bg-rose-600 text-white text-sm rounded-lg hover:bg-rose-700">
                  PDF
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-emerald-50">
                  <tr className="text-emerald-900">
                    <th className="p-4 text-center">เดือน</th>
                    <th className="p-4 text-center">AN</th>
                    <th className="p-4 text-center">วันนอน</th>
                    <th className="p-4 text-center">ครองเตียง%</th>
                    <th className="p-4 text-center">CMI</th>
                    <th className="p-4 text-center">RW</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyTable.map((row: any, index: number) => {
                    // เช็คว่าแถวนี้คือเดือนปัจจุบัน (index 0 คือเดือนล่าสุด)
                    const isCurrentMonth = index === 0;
                    return (
                      <tr 
                        key={index} 
                        className={`border-b hover:bg-gray-50 ${isCurrentMonth ? "bg-blue-50" : ""}`}
                      >
                        <td className="p-4 text-center font-medium">{row.month_label}</td>
                        {/* คอลัมน์ AN */}
                        <td className="p-4 text-center">
                          <div className="font-bold">{row.an_count}</div>
                          {isCurrentMonth && stats.census > 0 && (
                            <div className="text-[10px] text-blue-600 font-semibold">
                              (+{stats.census} กำลังรักษา)
                            </div>
                          )}
                        </td>
                        {/* คอลัมน์ วันนอน: ปรับให้โชว์ข้อมูลกำลังสะสมถ้าเป็นเดือนปัจจุบัน */}
                        <td className="p-4 text-center">
                          <div className="font-bold">{row.total_days}</div>
                          {isCurrentMonth && (
                            <div className="text-[10px] text-gray-500 italic">
                              (สะสมรวมปัจจุบัน)
                            </div>
                          )}
                        </td> 
                        <td className={`p-4 text-center font-bold ${row.occupancy_rate >= 100 ? 'text-red-600' : 'text-blue-600'}`}>
                          {row.occupancy_rate}%
                        </td>
                         <td className={`p-4 text-center font-bold ${row.cmi <= 0.60 ? 'text-red-600' : 'text-blue-600'}`}>
                          {(() => {
                            // 1. แปลงค่าเป็นตัวเลข (เผื่อกรณีเป็น String มาจาก DB)
                            const rawCmi = typeof row.cmi === 'string' ? parseFloat(row.cmi) : row.cmi;
                            // 2. ถ้าต้องการ 0.685 ให้คูณ 1000 แล้วปัดเศษทิ้งด้วย floor แล้วหาร 1000 กลับ
                            // วิธีนี้จะบังคับให้มันโชว์ทศนิยม 3 ตำแหน่งตามต้องการ
                            const displayValue = Math.floor(rawCmi * 1000) / 1000;
                             // 3. ใช้ .toFixed(3) เพื่อให้มันแสดงเลข 0 ต่อท้ายให้ครบ 3 ตำแหน่งเสมอ
                            return displayValue.toFixed(3); 
                          })()}
                        </td>
                        
                        <td className="p-4 text-center">{row.total_rw}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* สถิติล่าง — ปรับขนาดเล็กลง สีกลมกลืนกับ Dashboard (teal/emerald tone) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* กล่องที่ 1 — สถิติผู้ป่วยใน */}
            <div onClick={() => setModal({ open: true, type: 'ipd' })}
              className="bg-gradient-to-br from-rose-500 to-rose-600 p-4 rounded-xl text-white shadow-md
                flex flex-col justify-between min-h-[170px]
                cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
              <h3 className="text-xs font-semibold mb-2 uppercase tracking-wider opacity-80 relative z-10">
                สถิติผู้ป่วยใน ทุกตึก วันนี้
              </h3>
              <div className="space-y-1.5 relative z-10">
                {[
                  { label: 'รับใหม่วันนี้',        value: stats.admit,                              unit: 'คน' },
                  { label: 'D/C วันนี้',            value: stats.dcCount,                            unit: 'คน' },
                  { label: 'Admit อยู่ (Census)',    value: stats.census,                             unit: 'คน' },
                  { label: 'เตียงว่าง',             value: Math.max(0, 30 - Number(stats.census)),   unit: 'เตียง' },
                ].map(item => (
                  <div key={item.label} className="flex justify-between items-center">
                    <span className="text-xs opacity-75">{item.label}</span>
                    <span className="text-base font-bold">
                      {item.value} <span className="text-xs font-normal ml-0.5">{item.unit}</span>
                    </span>
                  </div>
                ))} 
              </div>
              <div className="mt-2.5 pt-2 border-t border-white/20 flex justify-between items-center relative z-10">
                <span className="text-xs opacity-75">ครองเตียง%</span>
                <span className="text-xl font-bold">{stats.occupancy}%</span>
              </div>
              <p className="text-[10px] opacity-50 mt-1.5 text-right relative z-10">คลิกเพื่อดูรายชื่อ →</p>
            </div>

            {/* กล่องที่ 2 — Refer Out Summary */}
            <div className="bg-gradient-to-br from-teal-500 to-cyan-600 p-4 rounded-xl text-white shadow-md
              flex flex-col justify-between min-h-[170px] relative overflow-hidden
              cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all"
              onClick={() => setShowReferModal(true)}>
              <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
              <h3 className="text-xs font-semibold mb-2 uppercase tracking-wider opacity-80 relative z-10">
                Refer Out Summary
              </h3>
              <div className="grid grid-cols-2 gap-2 flex-1 relative z-10">
                {[
                  { label: 'OPD', value: stats.refer?.ref_opd || 0 },
                  { label: 'IPD', value: stats.refer?.ref_ipd || 0 },
                   { label: 'ER',   value: stats.refer?.ref_er   || 0 },
                  { label: 'LR', value: stats.refer?.ref_lr || 0 },
                  { label: 'Dent', value: stats.refer?.ref_dent || 0 },
                ].map(item => (
                  <div key={item.label} className="bg-white/15 rounded-lg p-2 text-center">
                    <p className="text-[10px] opacity-75 uppercase tracking-wider mb-0.5">{item.label}</p>
                    <p className="text-xl font-bold">{item.value}</p>
                  </div>
                ))} 
              </div>
              <p className="text-[10px] opacity-50 mt-1.5 text-right relative z-10">คลิกเพื่อดูรายละเอียด →</p>
            </div>

            {/* กล่องที่ 3 — สรุป Chart Goal Progress */}
            <div onClick={() => setShowChartModal(true)}
              className="bg-gradient-to-br from-emerald-500 to-teal-600 p-4 rounded-xl text-white shadow-md
                flex flex-col justify-between min-h-[170px]
                cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
              <h3 className="text-xs font-semibold mb-2 uppercase tracking-wider opacity-80 relative z-10">
                สรุป Chart เดือนที่ผ่านมา
              </h3>
              <div className="space-y-1 relative z-10">
                {[
                  { label: 'Chart สรุปเสร็จ', value: stats.chartSummary?.completed || 0, color: 'text-white' },
                  { label: 'Chart ยังไม่เสร็จ', value: stats.chartSummary?.pending || 0, color: 'text-yellow-300' },
                  { label: 'รวม Chart ทั้งหมด', value: stats.chartSummary?.total || 0, color: 'text-white' },
                ].map(item => (
                  <div key={item.label} className="flex justify-between items-center border-b border-white/15 pb-1">
                    <span className="text-xs opacity-75">{item.label}</span>
                    <span className={`text-base font-bold ${item.color}`}>{item.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-2 bg-black/15 rounded-lg p-2.5 relative z-10">
                <div className="flex justify-between items-center mb-1">
                  <p className="text-[10px] uppercase tracking-wider opacity-70">% การสรุป Chart</p>
                  <p className="text-[10px] opacity-70">เป้าหมาย {CHART_GOAL}%</p>
                </div>
                <p className="text-2xl font-bold text-center mb-1.5">{chartPct}%</p>
                <div className="w-full bg-black/20 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full transition-all duration-700
                      ${chartPct >= CHART_GOAL ? 'bg-white' : chartPct >= 70 ? 'bg-yellow-300' : 'bg-rose-400'}`}
                    style={{ width: `${Math.min(chartPct, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] opacity-60 mt-1">
                  <span>0%</span>
                  <span>🎯 {CHART_GOAL}%</span>
                  <span>100%</span>
                </div>
                <div className="text-center mt-1.5">
                  {chartPct >= CHART_GOAL ? (
                    <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-semibold">
                      ✓ บรรลุเป้าหมาย
                    </span>
                  ) : (
                    <span className="text-[10px] bg-yellow-400/25 px-2 py-0.5 rounded-full font-semibold text-yellow-200">
                      ⚠ ต่ำกว่าเป้าหมาย {(CHART_GOAL - chartPct).toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>
              <p className="text-[10px] opacity-50 mt-1.5 text-right relative z-10">คลิกเพื่อดูรายละเอียด →</p>
            </div>
          </div>

          {/* Modals */}
          {modal.open && (
            <PatientModal
              type={modal.type}
              count={modal.type === 'opd' ? stats.opVisit : stats.admit}
              onClose={() => setModal({ open: false, type: 'opd' })} />
          )}
          {showChartModal && (
            <ChartSummaryModal onClose={() => setShowChartModal(false)} />
          )}
        </>
      )}
      {showReferModal && (
        <ReferOutModal onClose={() => setShowReferModal(false)} />
      )}
    </div>
  );
};
