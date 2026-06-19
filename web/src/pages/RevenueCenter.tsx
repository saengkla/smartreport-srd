import React, {
  useEffect,
  useState
} from 'react';

import { KPICard }
from '../components/dashboard/KPICard';

import RevenueTrendChart
from '../components/revenue/RevenueTrendChart';

import RevenuePttypeChart
from '../components/revenue/RevenuePttypeChart';

import RevenueDepartmentChart
from '../components/revenue/RevenueDepartmentChart';

import {
  getRevenueSummary,
  getRevenueTrend,
  getRevenueByPttype,
  getRevenueYTD,
  getRevenueByDepartment
}
from '../api/revenueApi';

export default function RevenueCenter() {

  const [summary, setSummary] = useState<any>({});
  const [ytd, setYtd] = useState<any>({});
  const [trend, setTrend] = useState<any[]>([]);
  const [pttype, setPttype] = useState<any[]>([]);
  const [departmentRevenue, setDepartmentRevenue] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {

    try {

      const [
        summaryData,
        ytdData,
        trendData,
        pttypeData,
        deptData
      ] = await Promise.all([

        getRevenueSummary(),
        getRevenueYTD(),
        getRevenueTrend(),
        getRevenueByPttype(),
        getRevenueByDepartment()

      ]);

      setSummary(summaryData);
      setYtd(ytdData);
      setTrend(trendData);
      setPttype(pttypeData);
      setDepartmentRevenue(deptData);

    } catch (error) {

      console.error(
        'Revenue Center Error:',
        error
      );

    }

  };

  return (

    <div className="space-y-6">

      <h1 className="text-3xl font-bold">
        Revenue Center
      </h1>

      {/* KPI */}

      <div
        className="
          grid
          grid-cols-1
          md:grid-cols-2
          gap-4
        "
      >

        <KPICard
          title="Revenue Month"
          value={
            Number(
              summary?.totalRevenue || 0
            ).toLocaleString()
          }
          unit="บาท"
          trend="เดือนปัจจุบัน"
          status="good"
        />

        <KPICard
          title="Revenue YTD"
          value={
            Number(
              ytd?.totalRevenueYTD || 0
            ).toLocaleString()
          }
          unit="บาท"
          trend="สะสมทั้งปี"
          status="good"
        />

      </div>

      {/* Department */}

      <RevenueDepartmentChart
        data={departmentRevenue}
      />

      {/* Trend + PTTYPE */}

      <div
        className="
          grid
          grid-cols-1
          xl:grid-cols-2
          gap-6
        "
      >

        <RevenueTrendChart
          data={trend}
        />

        <RevenuePttypeChart
          data={pttype}
        />

      </div>

    </div>

  );

}