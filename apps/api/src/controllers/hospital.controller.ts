import { Request, Response } from 'express';
import * as hospitalService from '../services/hospital.service';

/**
 * Controller สำหรับสถิติรายวัน (Stat Cards)
 */
export const getStats = async (req: Request, res: Response) => {
  try {
    const stats = await hospitalService.getDailyStats();
    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ 
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลสถิติรายวันจาก HOSxP', 
      error: error.message 
    });
  }
};

/**
 * Controller สำหรับกราฟแนวโน้มย้อนหลัง 7 วัน
 */
export const getWeeklyStats = async (req: Request, res: Response) => {
  try {
    const data = await hospitalService.getWeeklyStatsData();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ 
      message: 'เกิดข้อผิดพลาดในการประมวลผลข้อมูลกราฟย้อนหลัง 7 วัน',
      error: error.message 
    });
  }
};