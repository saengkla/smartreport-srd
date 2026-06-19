import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { RefreshCw, TrendingUp, TrendingDown, Minus, Target, Info } from 'lucide-react';

interface KpiItem {
  id: string;
  label: string;
  value: number;
  target: number;
  unit: string;
  higherIsBetter: boolean;
  description: string;
  category: 'quality' | 'efficiency' | 'service';
}

// คำนวณสถานะ
const getStatus = (item: KpiItem) => {
  const { value, target, higherIsBetter } = item;
  const pct = target > 0 ? (value / target) * 100 : 0;
  if (higherIsBetter) {
    if (pct >= 100) return 'excellent';
    if (pct >= 80)  return 'good';
    if (pct >= 60)  return 'warning';
    return 'danger';
  } else {
    if (pct <= 100) return 'excellent';
    if (pct <= 120) return 'good';
    if (pct <= 150) return 'warning';
    return 'danger';
  }
};

const statusConfig = {
  excellent: { bg: 'bg-emerald-50', border: 'border-emerald-200', badge: 'bg-emerald-500', text: 'text-emerald-700', bar: 'bg-emerald-500', label: 'ดีเยี่ยม' },
  good:      { bg: 'bg-blue-50',    border: 'border-blue-200',    badge: 'bg-blue-500',    text: 'text-blue-700',    bar: 'bg-blue-500',    label: 'ดี' },
  warning:   { bg: 'bg-amber-50',   border: 'border-amber-200',   badge: 'bg-amber-500',   text: 'text-amber-700',   bar: 'bg-amber-500',   label: 'ควรติดตาม' },
  danger:    { bg: 'bg-rose-50',    border: 'border-rose-200',    badge: 'bg-rose-500',    text: 'text-rose-700',    bar: 'bg-rose-500',    label: 'ต้องแก้ไข' },
};

const categoryConfig = {
  quality:    { label: 'คุณภาพการรักษา', color: 'text-purple-700', bg: 'bg-purple-100' },
  efficiency: { label: 'ประสิทธิภาพ',    color: 'text-blue-700',   bg: 'bg-blue-100'   },
  service:    { label: 'การบริการ',       color: 'text-teal-700',   bg: 'bg-teal-100'   },
};

const KpiCard = ({ item }: { item: KpiItem }) => {
  const status = getStatus(item);
  const cfg    = statusConfig[status];
  const pct    = item.target > 0 ? Math.min((item.value / item.target) * 100, 150) : 0;
  const barPct = Math.min(item.higherIsBetter ? pct : (200 - pct), 100);
  const diff   = item.higherIsBetter
    ? item.value - item.target
    : item.target - item.value;
  const catCfg = categoryConfig[item.category];

  return (
    <div className={`${cfg.bg} border ${cfg.border} rounded-xl p-4 hover:shadow-md transition-all`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${catCfg.bg} ${catCfg.color}`}>
            {catCfg.label}
          </span>
          <h3 className="text-sm font-bold text-slate-800 mt-1.5">{item.label}</h3>
          <p className="text-xs text-slate-400">{item.description}</p>
        </div>
        <span className={`text-xs font-bold px-2 py-1 rounded-lg text-white ${cfg.badge}`}>
          {cfg.label}
        </span>
      </div>

      {/* ค่าหลัก */}
      <div className="flex items-end gap-2 mb-3">
        <span className={`text-3xl font-black ${cfg.text}`}>
          {item.value}
        </span>
        <span className="text-sm text-slate-500 mb-1">{item.unit}</span>
        <div className="ml-auto text-right">
          <p className="text-xs text-slate-400">เป้าหมาย</p>
          <div className="flex items-center gap-1">
            <Target size={12} className="text-slate-400" />
            <span className="text-sm font-semibold text-slate-600">{item.target} {item.unit}</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>0</span>
          <span>เป้า {item.target}{item.unit}</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
          <div
            className={`h-2.5 rounded-full transition-all duration-700 ${cfg.bar}`}
            style={{ width: `${Math.max(barPct, 3)}%` }}
          />
        </div>
        {/* เส้นเป้าหมาย */}
        <div className="relative h-0">
          <div className="absolute top-[-10px] border-l-2 border-dashed border-slate-400"
            style={{ left: '66.67%', height: '14px' }} />
        </div>
      </div>

      {/* Diff */}
      <div className={`flex items-center gap-1.5 text-xs font-semibold ${cfg.text}`}>
        {diff >= 0
          ? <TrendingUp size={13} />
          : <TrendingDown size={13} />
        }
        <span>
          {diff >= 0 ? '+' : ''}{diff.toFixed(1)}{item.unit} {diff >= 0 ? 'เกินเป้าหมาย' : 'ต่ำกว่าเป้าหมาย'}
        </span>
      </div>
    </div>
  );
};

export const KpiScorecard = () => {
  const [data, setData]       = useState<KpiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [filter, setFilter]   = useState<'all' | 'quality' | 'efficiency' | 'service'>('all');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/kpi-scorecard');
      setData(res.data.kpis || []);
      setLastUpdate(new Date());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
    const t = setInterval(fetchData, 300000); // refresh 5 นาที
    return () => clearInterval(t);
  }, []);

  const filtered = filter === 'all' ? data : data.filter(k => k.category === filter);

  // สรุปภาพรวม
  const summary = {
    excellent: data.filter(k => getStatus(k) === 'excellent').length,
    good:      data.filter(k => getStatus(k) === 'good').length,
    warning:   data.filter(k => getStatus(k) === 'warning').length,
    danger:    data.filter(k => getStatus(k) === 'danger').length,
  };
  const scorePercent = data.length > 0
    ? Math.round(((summary.excellent * 100 + summary.good * 75 + summary.warning * 40) / (data.length * 100)) * 100)
    : 0;

  const scoreColor = scorePercent >= 80 ? 'text-emerald-600' : scorePercent >= 60 ? 'text-amber-500' : 'text-rose-600';
  const scoreLabel = scorePercent >= 80 ? 'ดีเยี่ยม' : scorePercent >= 60 ? 'พอใช้' : 'ต้องปรับปรุง';

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-800">KPI Scorecard</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            ตัวชี้วัดประสิทธิภาพทั้งหมดในหน้าเดียว
            {lastUpdate && ` • อัปเดต ${lastUpdate.toLocaleTimeString('th-TH')}`}
          </p>
        </div>
        <button onClick={fetchData} disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-600
            text-xs font-medium rounded-lg hover:bg-slate-200 disabled:opacity-50">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          รีเฟรช
        </button>
      </div>

      {/* Overall Score Card */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs opacity-60 uppercase tracking-wider mb-1">Overall Performance Score</p>
            <div className="flex items-end gap-2">
              <span className={`text-5xl font-black ${scoreColor}`}>{scorePercent}</span>
              <span className="text-xl opacity-60 mb-1">/ 100</span>
            </div>
            <span className={`text-sm font-semibold ${scoreColor}`}>{scoreLabel}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            {[
              { label: 'ดีเยี่ยม', count: summary.excellent, color: 'text-emerald-400' },
              { label: 'ดี',       count: summary.good,      color: 'text-blue-400'    },
              { label: 'ติดตาม',  count: summary.warning,   color: 'text-amber-400'   },
              { label: 'แก้ไข',   count: summary.danger,    color: 'text-rose-400'    },
            ].map(s => (
              <div key={s.label} className="bg-white/10 rounded-lg px-3 py-2">
                <p className={`text-xl font-black ${s.color}`}>{s.count}</p>
                <p className="text-xs opacity-60">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Overall progress bar */}
        <div className="mt-4">
          <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
            <div
              className={`h-2 rounded-full transition-all duration-1000
                ${scorePercent >= 80 ? 'bg-emerald-400' : scorePercent >= 60 ? 'bg-amber-400' : 'bg-rose-400'}`}
              style={{ width: `${scorePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'all',        label: 'ทั้งหมด',           count: data.length },
          { key: 'quality',    label: 'คุณภาพการรักษา',   count: data.filter(k => k.category === 'quality').length },
          { key: 'efficiency', label: 'ประสิทธิภาพ',       count: data.filter(k => k.category === 'efficiency').length },
          { key: 'service',    label: 'การบริการ',          count: data.filter(k => k.category === 'service').length },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key as any)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
              ${filter === f.key
                ? 'bg-teal-600 text-white shadow'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            {f.label}
            <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold
              ${filter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
              {f.count}
            </span>
          </button>
        ))}
      </div>

      {/* KPI Grid */}
      {loading ? (
        <div className="flex justify-center items-center h-40 gap-2 text-slate-400">
          <RefreshCw size={18} className="animate-spin" /> กำลังโหลด...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map(item => (
            <KpiCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> ดีเยี่ยม (≥100% เป้า)</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" /> ดี (80-99%)</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" /> ควรติดตาม (60-79%)</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" /> ต้องแก้ไข (&lt;60%)</span>
      </div>
    </div>
  );
};
