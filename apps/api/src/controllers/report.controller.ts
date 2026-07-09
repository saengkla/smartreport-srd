import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import * as libPrisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import * as hospitalService from '../services/hospital.service';


const safeJson = (data: any) => {
  return JSON.parse(JSON.stringify(data, (key, value) =>
    typeof value === 'bigint' ? value.toString() : value
  ));
};
const stripSqlComments = (sql: string): string => {
  return sql
    .replace(/--[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();
};
const validateSql = (sql: string): void => {
  const dangerousPattern = /;\s*(DROP|DELETE|TRUNCATE|UPDATE|INSERT|ALTER|CREATE|GRANT|REVOKE)/i;
  if (dangerousPattern.test(sql)) throw new Error('ตรวจพบ SQL statement อันตราย');
};

const sanitizeParam = (value: string): string =>
  value.replace(/'/g, "''").replace(/\\/g, '');

export const getReportsByDepartment = async (req: AuthRequest, res: Response) => {
  try {
    const userRole = req.user?.role ?? 'USER';
    const ROLE_LEVEL: Record<string, number> = { USER: 1, SUPERVISOR: 2, ADMIN: 3 };
    const userLevel = ROLE_LEVEL[userRole] ?? 1;

    const reports = await prisma.reporttemplate.findMany({
      where: { departmentId: Number(req.params.deptId) },
      orderBy: { createdAt: 'desc' },
    });

  const accessible = reports.filter((r: any) => (ROLE_LEVEL[r.minRole] ?? 1) <= userLevel);
const result = accessible.map((r: any) => ({
      id:           r.id,
      title:        r.title,
      minRole:      r.minRole,
      comment:      r.comment,
      departmentId: r.departmentId,
      createdAt:    r.createdAt,
      ...(userRole === 'ADMIN' ? { sqlQuery: r.sqlQuery } : {}),
    }));

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ message: 'ดึงข้อมูลไม่สำเร็จ: ' + error.message });
  }
};

export const createReport = async (req: AuthRequest, res: Response) => {
  try {
    const { title, sqlQuery, minRole, departmentId, comment } = req.body;
    const newReport = await prisma.reporttemplate.create({
      data: { title, sqlQuery, minRole, departmentId: Number(departmentId), comment }
    });
    res.json(newReport);
  } catch (error: any) {
    res.status(500).json({ message: 'สร้างไม่สำเร็จ: ' + error.message });
  }
};

export const updateReport = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, sqlQuery, minRole, comment } = req.body;
    const updated = await prisma.reporttemplate.update({
      where: { id: Number(id) },
      data: { title, sqlQuery, minRole, comment }
    });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ message: 'แก้ไขไม่สำเร็จ: ' + error.message });
  }
};

export const deleteReport = async (req: AuthRequest, res: Response) => {
  try {
    await prisma.reporttemplate.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: 'ลบเรียบร้อย' });
  } catch (error: any) {
    res.status(500).json({ message: 'ลบไม่สำเร็จ: ' + error.message });
  }
};

export const getDashboardSummary = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getDailyStats();
    const cmiData = await hospitalService.getMonthlyCMI();
    const kpi = await hospitalService.getKpiMetrics();
    const clinicalData = await hospitalService.getReferAndErStats();
    const dcData       = await hospitalService.getDcPatientList();

    res.json({
      opVisit: data.opd,
      admit: data.ipd,
      cmi: cmiData.cmi,
      cmiMonth: cmiData.label,
      census: data.census,
      turnover: kpi.turnover,
      alos: kpi.alos,
      topDx: kpi.topDx,
      occupancy: data.occupancy,
      dcCount: dcData.length,
      erVisit: clinicalData.er.reduce((sum: number, e: { cnt: number }) => sum + Number(e.cnt), 0),
      refer: clinicalData.refer,
      er: clinicalData.er,
      appointments: 0
    });
  } catch (error) {
    console.error("Error fetching dashboard summary:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูลได้" });
  }
};

export const executeReport = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { dateStart, dateEnd } = req.body;

    const report = await prisma.reporttemplate.findUnique({ where: { id: Number(id) } });
    if (!report) return res.status(404).json({ message: 'ไม่พบรายงาน' });

    let finalSql = report.sqlQuery
      .replace(/{dateStart}/g, `'${sanitizeParam(dateStart)}'`)
      .replace(/{dateEnd}/g, `'${sanitizeParam(dateEnd)}'`);

    const cleanSql = stripSqlComments(finalSql);
    validateSql(cleanSql);

    const result = await (libPrisma.prismaHOSxP as any).$queryRawUnsafe(cleanSql);

    res.json(safeJson(result));
  } catch (error: any) {
    console.error("Execute Error:", error);
    res.status(500).json({ message: `รันรายงานไม่สำเร็จ: ${error.message}` });
  }
};

export const getCmiTrend = async (req: Request, res: Response) => {
  try {
    const trendData = await hospitalService.getCmiTrendData();
    res.json(trendData);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูลไม่ได้' });
  }
};

export const getMonthlyReport = async (req: Request, res: Response) => {
  try {
    const { dateStart, dateEnd } = req.query;
    const data = await hospitalService.getMonthlyReportData(
      dateStart as string, dateEnd as string
    );
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูลรายงานรายเดือนไม่ได้' });
  }
};

export const getDrgBreakdown = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getDrgBreakdown();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล DRG ไม่ได้' });
  }
};

export const getRevenueReport = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getRevenueData();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูลรายได้ไม่ได้' });
  }
};

export const getOpdList = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getOpdPatientList();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล OPD ไม่ได้' });
  }
};

export const getIpdList = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getIpdPatientList();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล IPD ไม่ได้' });
  }
};

export const getChartSummary = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getChartSummaryLastMonth();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล Chart Summary ไม่ได้' });
  }
};

export const getChartSummaryDetail = async (req: Request, res: Response) => {
  try {
    const { dateStart, dateEnd } = req.query;
    const data = await hospitalService.getChartSummaryDetail(
      String(dateStart), String(dateEnd)
    );
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูลรายละเอียด Chart ไม่ได้' });
  }
};

export const getKpiScorecard = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getKpiScorecard();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล KPI Scorecard ไม่ได้' });
  }
};

// ✅ ใหม่ — Readmission Dashboard

export const getReadmissionRate = async (req: Request, res: Response) => {
  try {
    const { dateStart, dateEnd } = req.query;
    const data = await hospitalService.getReadmissionRate(
      dateStart as string, dateEnd as string
    );
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล Readmission ไม่ได้' });
  }
};
 
export const getReadmissionDetail = async (req: Request, res: Response) => {
  try {
    const { dateStart, dateEnd } = req.query;
    const data = await hospitalService.getReadmissionDetail(
      dateStart as string, dateEnd as string
    );
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูลรายละเอียด Readmission ไม่ได้' });
  }
};
 
 export const getWardCensus = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getWardCensus();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล Ward Census ไม่ได้' });
  }
};
 
export const getWardCensusDetail = async (req: Request, res: Response) => {
  try {
    const { ward } = req.params;
    const data = await hospitalService.getWardCensusDetail(ward);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูลรายชื่อผู้ป่วยไม่ได้' });
  }
};
 
export const getVisitBySpclty = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getVisitBySpclty();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล Visit ไม่ได้' });
  }
};

 
export const getDcList = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getDcPatientList();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล D/C ไม่ได้' });
  }
};

export const getReferOutList = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getReferOutList();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'ดึงข้อมูล Refer Out ไม่ได้' });
  }
};
 
// เพิ่มใน report.controller.ts (อย่าลืม import getVisitListBySpclty จาก hospital.service ด้านบนไฟล์ด้วย)
export const getVisitList = async (req: Request, res: Response) => {
  try {
    const { spclty } = req.query;
    if (!spclty) {
      return res.status(400).json({ error: 'spclty is required' });
    }
    const data = await hospitalService.getVisitListBySpclty(spclty as string);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ message: 'ดึงข้อมูลไม่สำเร็จ: ' + error.message });
  }
};
