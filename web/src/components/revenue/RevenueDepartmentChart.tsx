import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell
} from 'recharts';

const fmtShort = (n: number) => {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return (n / 1_000).toFixed(0) + 'K';
  return String(n);
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const rev = payload[0].value;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-sm">
      <p className="font-bold text-slate-800 mb-1">{payload[0].payload.department}</p>
      <p className="text-emerald-600 font-bold">
        {Number(rev).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท
      </p>
    </div>
  );
};

export default function RevenueDepartmentChart({ data }: { data: any[] }) {
  const chartHeight = Math.max(350, data.length * 48);

const maxRevenue = Math.max(
  ...data.map(item => item.revenue)
);

const getBarColor = (value: number) => {
  const ratio = value / maxRevenue;

  if (ratio > 0.85) return '#065f46'; // เขียวเข้มมาก
  if (ratio > 0.65) return '#047857';
  if (ratio > 0.45) return '#059669';
  if (ratio > 0.25) return '#10b981';
  if (ratio > 0.10) return '#34d399';
  return '#a7f3d0'; // เขียวอ่อน
};

  return (
    <div className="bg-white rounded-xl shadow-sm border p-5">
      <h3 className="text-sm font-bold text-slate-700 mb-4">Revenue By Department</h3>

      <div style={{ height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 10, right: 70, top: 5, bottom: 5 }}>

            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />

            <XAxis
              type="number"
              tick={{ fontSize: 10, fill: '#6b7280' }}
              tickFormatter={fmtShort}
            />

            <YAxis
              dataKey="department"
              type="category"
              width={230}
              tick={{ fontSize: 11, fill: '#374151' }}
              tickFormatter={(value: string) =>
                value.length > 22 ? value.substring(0, 22) + '...' : value
              }
            />

            <Tooltip content={<CustomTooltip />} />

            <Bar
              dataKey="revenue"
              radius={[0, 4, 4, 0]}
              label={{
                position: 'right',
                formatter: (v: number) => fmtShort(v),
                fontSize: 10,
                fill: '#64748b'
              }}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={getBarColor(entry.revenue)}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}