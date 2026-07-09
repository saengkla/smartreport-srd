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

// ─── สถิติ ───────────────────────────────────────────────────────
app.get('/api/hospital/stats',        authenticate, getStats);
app.get('/api/hospital/weekly-stats', authenticate, getWeeklyStats);

// ─── Reports ─────────────────────────────────────────────────────
app.get('/api/reports/monthly-report',    authenticate, reportController.getMonthlyReport);
app.get('/api/reports/dashboard-summary', authenticate, reportController.getDashboardSummary);
app.get('/api/reports/cmi-trend',         authenticate, reportController.getCmiTrend);
app.get('/api/reports/revenue',           authenticate, reportController.getRevenueReport);
app.get('/api/reports/drg-breakdown',     authenticate, reportController.getDrgBreakdown);
app.get('/api/reports/opd-list',          authenticate, reportController.getOpdList);
app.get('/api/reports/ipd-list',          authenticate, reportController.getIpdList);
app.get('/api/reports/department/:deptId',authenticate, reportController.getReportsByDepartment);
app.post('/api/reports/:id/execute',      authenticate, reportController.executeReport);
app.post('/api/reports',                  authenticate, requireRole('ADMIN'), reportController.createReport);
app.put('/api/reports/:id',               authenticate, requireRole('ADMIN'), reportController.updateReport);
app.delete('/api/reports/:id',            authenticate, requireRole('ADMIN'), reportController.deleteReport);
app.get('/api/reports/chart-summary', authenticate, reportController.getChartSummary);
app.get('/api/reports/chart-summary-detail', authenticate, reportController.getChartSummaryDetail);
app.get('/api/reports/readmission',        authenticate, reportController.getReadmissionRate);
app.get('/api/reports/readmission-detail', authenticate, reportController.getReadmissionDetail);
// ─── หน่วยงาน ────────────────────────────────────────────────────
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

// ─── จัดการ User ─────────────────────────────────────────────────
app.get('/api/users',            authenticate, requireRole('ADMIN'), userController.getAllUsers);
app.post('/api/users',           authenticate, requireRole('ADMIN'), userController.createUser);
app.put('/api/users/:id',        authenticate, requireRole('ADMIN'), userController.updateUser);
app.delete('/api/users/:id',     authenticate, requireRole('ADMIN'), userController.deleteUser);
app.put('/api/users/:id/password', authenticate, userController.changePassword);

app.get('/api/revenue/summary', authenticate, revenueController.getRevenueSummary);
app.get('/api/revenue/trend', authenticate, revenueController.getRevenueTrend);
app.get('/api/revenue/pttype', authenticate, revenueController.getRevenueByPttype);
app.get('/api/revenue/ytd', authenticate, revenueController.getRevenueYTD);

app.get('/api/revenue/by-department', authenticate, revenueByDepartment);

app.get('/api/reports/kpi-scorecard', authenticate, reportController.getKpiScorecard);


app.get('/api/reports/readmission',        authenticate, reportController.getReadmissionRate);
app.get('/api/reports/readmission-detail', authenticate, reportController.getReadmissionDetail);
 
app.get('/api/reports/ward-census',          authenticate, reportController.getWardCensus);
app.get('/api/reports/ward-census/:ward',     authenticate, reportController.getWardCensusDetail);

app.get('/api/reports/visit-by-spclty', authenticate, reportController.getVisitBySpclty);

app.get('/api/reports/dc-list', authenticate, reportController.getDcList);

app.get('/api/reports/referout-list', authenticate, reportController.getReferOutList);

app.get('/api/reports/visit-list', authenticate, reportController.getVisitList);

app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));


