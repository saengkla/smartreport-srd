import React from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine 
} from 'recharts';

export const TrendChart = ({ data }: { data: any[] }) => {
  const chartData = [...data].reverse();

  // หาเดือนล่าสุดใน data
  const lastMonth = chartData.length > 0 ? chartData[chartData.length - 1].month_label : '';

  // Custom Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const cmi = payload[0].value;
      const isLast = label === lastMonth;
      return (
        <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm">
          <p className="font-bold text-gray-700 mb-1">
            {label} {isLast ? '⭐ เดือนล่าสุด' : ''}
          </p>
          <p className={`font-bold text-lg ${cmi < 0.6 ? 'text-red-500' : 'text-teal-600'}`}>
            CMI: {cmi}
          </p>
          <p className={`text-xs mt-1 ${cmi < 0.6 ? 'text-red-400' : 'text-teal-400'}`}>
            {cmi >= 0.6 ? '✓ ผ่านเกณฑ์' : '✗ ต่ำกว่าเกณฑ์'}
          </p>
        </div>
      );
    }
    return null;
  };

  // Custom dot — จุดเดือนล่าสุดใหญ่กว่าและมี ring
  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    const isLast = payload.month_label === lastMonth;
    const color = payload.cmi < 0.6 ? '#ef4444' : '#0d9488';

    if (isLast) {
      return (
        <g key={payload.month_label}>
          {/* วง ring ด้านนอก */}
          <circle cx={cx} cy={cy} r={14} fill={color} opacity={0.15} />
          <circle cx={cx} cy={cy} r={10} fill={color} opacity={0.25} />
          {/* จุดหลัก */}
          <circle cx={cx} cy={cy} r={7} fill={color} stroke="white" strokeWidth={2.5} />
        </g>
      );
    }

    return (
      <circle
        key={payload.month_label}
        cx={cx} cy={cy} r={5}
        fill={color}
        stroke="white" strokeWidth={2}
      />
    );
  };

  // Custom Label บน ReferenceLine
  const RefLabel = ({ viewBox }: any) => {
    const { x, y, width } = viewBox;
    return (
      <g>
        <rect x={x + width - 60} y={y - 18} width={58} height={16} rx={4} fill="#fef2f2" />
        <text x={x + width - 31} y={y - 6} textAnchor="middle"
          fill="#ef4444" fontSize={11} fontWeight={600}>
          มาตรฐาน
        </text>
      </g>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm h-[350px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis
            dataKey="month_label"
            tick={({ x, y, payload }: any) => (
              <text
                x={x} y={y + 12}
                textAnchor="middle"
                fill={payload.value === lastMonth ? '#0d9488' : '#6b7280'}
                fontSize={payload.value === lastMonth ? 13 : 11}
                fontWeight={payload.value === lastMonth ? 700 : 400}
              >
                {payload.value}
              </text>
            )}
          />
          <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12, fill: '#6b7280' }} />
          <Tooltip content={<CustomTooltip />} />

          <ReferenceLine
            y={0.6}
            stroke="#ef4444"
            strokeDasharray="4 4"
            strokeWidth={1.5}
            label={<RefLabel />}
          />

          <Line
            type="monotone"
            dataKey="cmi"
            stroke="#0d9488"
            strokeWidth={3}
            dot={<CustomDot />}
            activeDot={{ r: 8, fill: '#0d9488', stroke: 'white', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 pb-3 text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <span className="w-8 h-0.5 bg-teal-600 inline-block rounded" />
          <span>CMI รายเดือน</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-full bg-teal-600 inline-block border-2 border-white shadow"
            style={{ outline: '3px solid rgba(13,148,136,0.2)' }} />
          <span>เดือนล่าสุด</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-full bg-red-500 inline-block border-2 border-white shadow" />
          <span>ต่ำกว่าเกณฑ์</span>
        </div>
      </div>
    </div>
  );
};