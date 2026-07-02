import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';
import { BedDouble, RefreshCw, X, ArrowLeft } from 'lucide-react';

interface WardData {
  ward: string;
  census: number;
  beds: number;
  occupancy: number;
  long_stay: number;
}

const occColor = (occ: number) => {
  if (occ > 100) return '#ef4444';
  if (occ > 80)  return '#f59e0b';
  return '#10b981';
};

const WardDetailModal = ({ ward, onClose }: { ward: string; onClose: () => void }) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/reports/ward-census/${ward}`)
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [ward]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b bg-blue-50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <button onClick={onClose}
              className="flex items-center gap-1 text-sm text-blue-700 bg-white
                px-3 py-1.5 rounded-lg border border-blue-200 hover:bg-blue-50">
              <ArrowLeft size={14} /> ย้อนกลับ
            </button>
            <h2 className="text-base font-bold text-blue-800">ผู้ป่วยใน Ward {ward}</h2>
            <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
              {data.length} ราย
            </span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={18} />
          </button>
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
                  <th className="px-3 py-3 text-center">อายุ</th>
                  <th className="px-3 py-3 text-center">ICD10</th>
                  <th className="px-3 py-3 text-center">วันที่รับ</th>
                  <th className="px-3 py-3 text-center">นอนมาแล้ว</th>
                </tr>
              </thead>
              <tbody>
                {data.map((p, i) => (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-slate-400 text-xs">{i + 1}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{p.hn}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{p.fullname}</td>
                    <td className="px-3 py-2.5 text-center text-slate-600">{p.age} ปี</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {p.icd10 || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-500 text-xs">{p.regdate}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                        ${p.days_admitted > 7 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                        {p.days_admitted} วัน
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export const WardCensusDashboard = () => {
  const [data, setData] = useState<WardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedWard, setSelectedWard] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/ward-census');
      setData(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const totalCensus = data.reduce((s, d) => s + d.census, 0);
  const totalBeds    = data.reduce((s, d) => s + d.beds, 0);
  const overallOcc   = totalBeds > 0 ? parseFloat(((totalCensus / totalBeds) * 100).toFixed(1)) : 0;
  const totalLongStay = data.reduce((s, d) => s + d.long_stay, 0);

  const WardTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-sm">
        <p className="font-bold text-slate-800 mb-1">Ward {d.ward}</p>
        <p className="text-slate-600">Census: {d.census} / {d.beds} เตียง</p>
        <p className="font-bold mt-1" style={{ color: occColor(d.occupancy) }}>
          ครองเตียง {d.occupancy}%
        </p>
        {d.long_stay > 0 && (
          <p className="text-xs text-amber-600 mt-1">⚠ นอนเกิน 7 วัน {d.long_stay} ราย</p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <BedDouble size={18} className="text-blue-500" />
            Ward Census Dashboard
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">สถานะเตียงและผู้ป่วยแยกตาม Ward</p>
        </div>
        <button onClick={fetchData} disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-600
            text-xs font-medium rounded-lg hover:bg-slate-200 disabled:opacity-50">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          รีเฟรช
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-indigo-600 px-5 py-4 rounded-xl text-white shadow-md relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-1">Census รวม</p>
          <p className="text-2xl font-bold">{totalCensus} <span className="text-xs font-normal opacity-70">ราย</span></p>
        </div>
        <div className="bg-gradient-to-br from-slate-600 to-slate-700 px-5 py-4 rounded-xl text-white shadow-md relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-1">เตียงทั้งหมด</p>
          <p className="text-2xl font-bold">{totalBeds} <span className="text-xs font-normal opacity-70">เตียง</span></p>
        </div>
        <div className={`bg-gradient-to-br ${overallOcc > 100 ? 'from-rose-500 to-red-600' : overallOcc > 80 ? 'from-amber-500 to-orange-600' : 'from-emerald-500 to-teal-600'}
          px-5 py-4 rounded-xl text-white shadow-md relative overflow-hidden`}>
          <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-1">ครองเตียงรวม</p>
          <p className="text-2xl font-bold">{overallOcc}%</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 px-5 py-4 rounded-xl text-white shadow-md relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80 mb-1">นอนเกิน 7 วัน</p>
          <p className="text-2xl font-bold">{totalLongStay} <span className="text-xs font-normal opacity-70">ราย</span></p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-700">ครองเตียงแยกตาม Ward</h3>
          <p className="text-xs text-slate-400">คลิกแถบเพื่อดูรายชื่อผู้ป่วย</p>
        </div>
        {loading ? (
          <div className="flex justify-center items-center h-40 gap-2 text-slate-400">
            <RefreshCw size={18} className="animate-spin" /> กำลังโหลด...
          </div>
        ) : (
          <div style={{ height: Math.max(280, data.length * 50) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical"
                margin={{ left: 10, right: 40, top: 5, bottom: 5 }}
                onClick={e => e?.activePayload && setSelectedWard(e.activePayload[0]?.payload?.ward)}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 10 }} unit="%" />
                <YAxis dataKey="ward" type="category" width={80}
                  tick={{ fontSize: 11, fill: '#374151' }}
                  tickFormatter={(v: string) => `Ward ${v}`} />
                <Tooltip content={<WardTooltip />} />
                <ReferenceLine x={100} stroke="#ef4444" strokeDasharray="4 4" />
                <Bar dataKey="occupancy" radius={[0, 4, 4, 0]} cursor="pointer"
                  label={{ position: 'right', formatter: (v: number) => `${v}%`, fontSize: 10, fill: '#64748b' }}>
                  {data.map((entry, i) => (
                    <Cell key={i} fill={occColor(entry.occupancy)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm border overflow-hidden">
        <h3 className="text-sm font-bold text-slate-700 mb-3">ตารางสรุปแยก Ward</h3>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-slate-500 text-xs uppercase tracking-wider">
              <th className="px-4 py-2.5 text-left">Ward</th>
              <th className="px-4 py-2.5 text-center">Census</th>
              <th className="px-4 py-2.5 text-center">เตียงทั้งหมด</th>
              <th className="px-4 py-2.5 text-center">ครองเตียง</th>
              <th className="px-4 py-2.5 text-center">นอนเกิน 7 วัน</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i} className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer"
                onClick={() => setSelectedWard(d.ward)}>
                <td className="px-4 py-2.5 font-medium text-slate-800">Ward {d.ward}</td>
                <td className="px-4 py-2.5 text-center text-slate-600">{d.census}</td>
                <td className="px-4 py-2.5 text-center text-slate-600">{d.beds}</td>
                <td className="px-4 py-2.5 text-center font-bold" style={{ color: occColor(d.occupancy) }}>
                  {d.occupancy}%
                </td>
                <td className="px-4 py-2.5 text-center">
                  {d.long_stay > 0 ? (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                      {d.long_stay} ราย
                    </span>
                  ) : <span className="text-slate-300">-</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedWard && (
        <WardDetailModal ward={selectedWard} onClose={() => setSelectedWard(null)} />
      )}
    </div>
  );
};
