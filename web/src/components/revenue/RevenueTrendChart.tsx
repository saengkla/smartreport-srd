import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList
} from 'recharts';

export default function RevenueTrendChart({
  data
}: {
  data: any[]
}) {

  const chartData = [...data];

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value.toLocaleString('th-TH');
  };

  const formatCurrencyFull = (value: number) => {
    return `${value.toLocaleString('th-TH')} บาท`;
  };

  return (
    <div className="bg-white rounded-xl shadow p-4 h-[400px]">

      <h3 className="text-lg font-bold mb-4">
        Revenue Trend
      </h3>

      <ResponsiveContainer
        width="100%"
        height="90%"
      >

        <LineChart data={chartData}>

          <CartesianGrid strokeDasharray="3 3" />

          <XAxis dataKey="month" />

          <YAxis tickFormatter={formatCurrency} />
<Tooltip
  formatter={(value: any) =>
    `${Number(value).toLocaleString('th-TH')} บาท`
  }
/>

         <Line
  type="monotone"
  dataKey="revenue"
  stroke="#10b981"
  strokeWidth={3}
  dot={{ r: 5 }}
  activeDot={{ r: 8 }}
/>

        </LineChart>

      </ResponsiveContainer>

    </div>
  );
}