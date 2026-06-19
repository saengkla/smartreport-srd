import React from 'react';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { Legend } from 'recharts';

const COLORS = [
  '#10b981',
  '#3b82f6',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4'
];

export default function RevenuePttypeChart({
  data
}: any) {

  const formatCurrency = (value: number) => {
    return `${value.toLocaleString('th-TH')} บาท`;
  };

  const renderLabel = ({
    name,
    revenue
  }: any) => {

    if (revenue >= 1000000) {
      return `${name} (${(revenue / 1000000).toFixed(1)}M)`;
    }

    if (revenue >= 1000) {
      return `${name} (${(revenue / 1000).toFixed(0)}K)`;
    }

    return `${name} (${revenue})`;
  };
  

  return (

    <div className="bg-white rounded-xl shadow p-4">

      <h3 className="font-bold mb-4">
        Revenue By PTTYPE
      </h3>

      <div className="h-[320px]">

        <ResponsiveContainer>

          <PieChart>

            <Pie
              data={data}
              dataKey="revenue"
              nameKey="name"
              outerRadius={110}
              label={renderLabel}
            >

              {data.map(
                (_: any, index: number) => (
                  <Cell
                    key={index}
                    fill={
                      COLORS[
                        index %
                        COLORS.length
                      ]
                    }
                  />
                )
              )}

            </Pie>

            <Tooltip
                formatter={(value: any, _: any, props: any) => [
                `${Number(value).toLocaleString('th-TH')} บาท`,
                props.payload.name
                ]}
            />

          </PieChart>

        </ResponsiveContainer>

      </div>

    </div>

  );

}