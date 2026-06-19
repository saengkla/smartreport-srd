import React from 'react';

export const KPICard = ({ title, value, unit, trend, status }: any) => {
  const configs = {
    good:    { bg: 'bg-gradient-to-br from-emerald-500 to-teal-600',  badge: 'bg-emerald-400/30 text-emerald-100', dot: 'bg-emerald-300', glow: 'shadow-emerald-200' },
    warning: { bg: 'bg-gradient-to-br from-amber-400 to-orange-500',  badge: 'bg-amber-300/30 text-amber-100',     dot: 'bg-amber-200',   glow: 'shadow-amber-200'   },
    danger:  { bg: 'bg-gradient-to-br from-rose-500 to-red-600',      badge: 'bg-rose-400/30 text-rose-100',       dot: 'bg-rose-300',    glow: 'shadow-rose-200'    },
  };
  const cfg = configs[status as keyof typeof configs] || configs.good;

  return (
    <div className={`${cfg.bg} ${cfg.glow} px-5 py-4 rounded-xl shadow-md
      border border-white/20 hover:shadow-lg hover:-translate-y-0.5
      transition-all duration-200 text-white relative overflow-hidden`}>

      <div className="absolute -top-5 -right-5 w-20 h-20 rounded-full bg-white/10" />
      <div className="absolute -bottom-6 -right-1 w-24 h-24 rounded-full bg-white/5" />

      {/* หัวข้อ */}
      <h3 className="text-xs font-semibold uppercase tracking-wider text-white/75 mb-2 relative z-10">
        {title}
      </h3>

      {/* ค่าหลัก */}
      <div className="flex items-baseline gap-1.5 relative z-10">
        <span className="text-2xl font-bold tracking-tight text-white"
          style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</span>
        <span className="text-xs font-medium text-white/65">{unit}</span>
      </div>

      {/* Trend badge */}
      <div className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5
        rounded-full text-xs font-medium ${cfg.badge} relative z-10`}>
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
        {trend}
      </div>
    </div>
  );
};