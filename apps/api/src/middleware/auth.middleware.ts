// middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const ROLE_LEVEL: Record<string, number> = {
  USER:       1,
  SUPERVISOR: 2,
  ADMIN:      3,
};

export interface AuthRequest extends Request {
  user?: { id: number; username: string; role: string; departmentId?: number };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'ไม่ได้ login หรือ token หมดอายุ' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    // normalize role เป็นตัวใหญ่เสมอ ป้องกัน case mismatch
    decoded.role = (decoded.role as string).toUpperCase();
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Token ไม่ถูกต้อง' });
  }
};

export const requireRole = (minRole: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const userLevel = ROLE_LEVEL[req.user?.role?.toUpperCase() ?? ''] ?? 0;
    const required  = ROLE_LEVEL[minRole.toUpperCase()] ?? 99;
    if (userLevel < required) {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึงส่วนนี้' });
    }
    next();
  };
};

export const hasRole = (userRole: string, minRole: string): boolean => {
  return (ROLE_LEVEL[userRole.toUpperCase()] ?? 0) >= (ROLE_LEVEL[minRole.toUpperCase()] ?? 99);
};