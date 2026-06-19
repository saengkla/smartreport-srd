import { prisma } from '../lib/prisma';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

/**
 * ตรวจสอบความถูกต้องของการ Login และออก Token แก่ผู้ใช้
 * @param username ชื่อผู้ใช้งานที่ป้อนเข้ามา
 * @param password รหัสผ่านที่รับมาจาก Controller
 */
export const loginUser = async (username: string, password: string) => {
  // 1. ตรวจสอบชื่อผู้ใช้งานในฐานข้อมูลเว็บ (smart_report_db)
  const user = await prisma.user.findUnique({
    where: { username }
  });

  if (!user) {
    throw new Error('ไม่พบชื่อผู้ใช้งานนี้ในระบบ');
  }
  console.log("พบ User ใน DB:", user.username);
  console.log("ค่า Hash ใน DB คือ:", user.passwordHash);

  // 2. ตรวจสอบความถูกต้องของรหัสผ่าน (เทียบค่ากรอกจริงกับค่า Hash)
  const isMatch = await bcrypt.compare(password, user.passwordHash); 
  console.log("ผลการเช็ค bcrypt.compare:", isMatch); // <-- บรรทัดนี้สำคัญที่สุด
  if (!isMatch) {
    throw new Error('รหัสผ่านที่คุณระบุไม่ถูกต้อง');
  }

  // 3. สร้าง Token และส่งค่ากลับเป็น Object ที่มี accessToken และ refreshToken ตรงกับที่ Login.tsx ดึงไปใช้
  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET || 'SmartReport_Super_Secret_Key_2026',
    { expiresIn: '1d' }
  );

  return { 
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName || user.username,
      role: user.role
    }, 
    accessToken: token,
    refreshToken: token
  };
};
