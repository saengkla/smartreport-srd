import { Request, Response } from 'express';
import * as authService from '../services/auth.service';

export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    console.log("กำลังเช็ค user:", username, "รหัสผ่านที่กรอก:", password);
    const result = await authService.loginUser(username, password);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ message: error.message });
  }
};