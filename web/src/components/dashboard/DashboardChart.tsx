import React from 'react';
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export const DashboardChart = ({ data }: { data: any[] }) => {
  // สลับลำดับข้อมูลให้เดือนเก่าอยู่ซ้าย เดือนใหม่อยู่ขวา (Recharts ชอบแบบนี้)
  const chartData = [...data].reverse();

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-96">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">แนวโน้มผู้ป่วยและอัตราครองเตียง</h3>
      <ResponsiveContainer width="100%" height="90%">
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month_label" />
          <YAxis yAxisId="left" />
          <YAxis yAxisId="right" orientation="right" />
          <Tooltip />
          <Legend />
          <Bar yAxisId="left" dataKey="an_count" name="จำนวนผู้ป่วย" fill="#10b981" radius={[4, 4, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey="occupancy_rate" name="ครองเตียง (%)" stroke="#3b82f6" strokeWidth={3} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};