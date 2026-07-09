// src/index.ts
import express from 'express';
import cors from 'cors';
import * as authController from './controllers/auth.controller';
import { getStats, getWeeklyStats } from './controllers/hospital.controller';
import * as reportController from './controllers/report.controller';
import * as userController from './controllers/user.controller';
import { prisma } from './lib/prisma';
import { authenticate, requireRole } from './middleware/auth.middleware';
import * as revenueController from './controllers/revenue.controller';
import { revenueByDepartment } from './controllers/revenue.controller';

const app  = express();
const PORT = process.env.PORT || 4000;
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://10.1.0.195:5173'], credentials: true }));
app.use(express.json());

// ─── Auth ────────────────────────────────────────────────────────
app.post('/api/auth/login', authController.login);

// ─── สถิติ / Dashboard (Public) ─────────────────────────────────
// ✅ เปิดให้ดูได้โดยไม่ต้อง login เพื่อให้หน้า Dashboard แสดงข้อมูลจริงตั้งแต่เข้าเว็บ
app.get('/api/hospital/stats',        getStats);
app.get('/api/hospital/weekly-stats', getWeeklyStats);

app.get('/api/reports/monthly-report',       reportController.getMonthlyReport);
app.get('/api/reports/dashboard-summary',    reportController.getDashboardSummary);
app.get('/api/reports/cmi-trend',            reportController.getCmiTrend);
app.get('/api/reports/revenue',              reportController.getRevenueReport);
app.get('/api/reports/drg-breakdown',        reportController.getDrgBreakdown);
app.get('/api/reports/opd-list',             reportController.getOpdList);
app.get('/api/reports/ipd-list',             reportController.getIpdList);
app.get('/api/reports/chart-summary',        reportController.getChartSummary);
app.get('/api/reports/chart-summary-detail', reportController.getChartSummaryDetail);
app.get('/api/reports/readmission',          reportController.getReadmissionRate);
app.get('/api/reports/readmission-detail',   reportController.getReadmissionDetail);
app.get('/api/reports/kpi-scorecard',        reportController.getKpiScorecard);
app.get('/api/reports/ward-census',          reportController.getWardCensus);
app.get('/api/reports/ward-census/:ward',    reportController.getWardCensusDetail);
app.get('/api/reports/visit-by-spclty',      reportController.getVisitBySpclty);
app.get('/api/reports/dc-list',              reportController.getDcList);
app.get('/api/reports/referout-list',        reportController.getReferOutList);
app.get('/api/reports/visit-list',           reportController.getVisitList);

app.get('/api/revenue/summary',       revenueController.getRevenueSummary);
app.get('/api/revenue/trend',         revenueController.getRevenueTrend);
app.get('/api/revenue/pttype',        revenueController.getRevenueByPttype);
app.get('/api/revenue/ytd',           revenueController.getRevenueYTD);
app.get('/api/revenue/by-department', revenueByDepartment);

// ─── รายงาน SQL (Protected) ──────────────────────────────────────
// ✅ ส่วนนี้ยังคงต้อง login ก่อนเสมอ — ตรงกับเมนู "รายงาน SQL" ที่ต้องยืนยันตัวตน
app.get('/api/reports/department/:deptId', authenticate, reportController.getReportsByDepartment);
app.post('/api/reports/:id/execute',       authenticate, reportController.executeReport);
app.post('/api/reports',                   authenticate, requireRole('ADMIN'), reportController.createReport);
app.put('/api/reports/:id',                authenticate, requireRole('ADMIN'), reportController.updateReport);
app.delete('/api/reports/:id',             authenticate, requireRole('ADMIN'), reportController.deleteReport);

// ─── หน่วยงาน (Protected) ────────────────────────────────────────
app.get('/api/departments', authenticate, async (req, res) => {
  try {
    const departments = await prisma.department.findMany({ orderBy: { id: 'asc' } });
    res.json(departments);
  } catch (error: any) {
    res.status(500).json({ message: 'ดึงข้อมูลหน่วยงานไม่สำเร็จ: ' + error.message });
  }
});

app.post('/api/departments', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'กรุณากรอกชื่อหน่วยงาน' });
    const dept = await prisma.department.create({ data: { name } });
    res.json(dept);
  } catch (error: any) {
    res.status(500).json({ message: 'เพิ่มหน่วยงานไม่สำเร็จ: ' + error.message });
  }
});

app.put('/api/departments/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const { name } = req.body;
    const dept = await prisma.department.update({
      where: { id: Number(req.params.id) },
      data: { name }
    });
    res.json(dept);
  } catch (error: any) {
    res.status(500).json({ message: 'แก้ไขหน่วยงานไม่สำเร็จ: ' + error.message });
  }
});

app.delete('/api/departments/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    await prisma.department.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: 'ลบหน่วยงานเรียบร้อย' });
  } catch (error: any) {
    res.status(500).json({ message: 'ลบหน่วยงานไม่สำเร็จ: ' + error.message });
  }
});

// ─── จัดการ User (Protected) ─────────────────────────────────────
app.get('/api/users',              authenticate, requireRole('ADMIN'), userController.getAllUsers);
app.post('/api/users',             authenticate, requireRole('ADMIN'), userController.createUser);
app.put('/api/users/:id',          authenticate, requireRole('ADMIN'), userController.updateUser);
app.delete('/api/users/:id',       authenticate, requireRole('ADMIN'), userController.deleteUser);
app.put('/api/users/:id/password', authenticate, userController.changePassword);

app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
