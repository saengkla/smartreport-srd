import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middleware/auth.middleware';

export const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, username: true, fullName: true,
        role: true, departmentId: true, isActive: true, createdAt: true,
        department: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    // ✅ map fullName → name เพื่อให้ frontend ใช้ได้
    res.json(users.map((u: any) => ({ ...u, name: u.fullName })));
  } catch (error: any) {
    res.status(500).json({ message: 'ดึงข้อมูลไม่สำเร็จ: ' + error.message });
  }
};

export const createUser = async (req: AuthRequest, res: Response) => {
  try {
    const { username, password, name, fullName, role, departmentId } = req.body;
    const displayName = fullName || name; // รับได้ทั้งสอง field
    if (!username || !password || !displayName)
      return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบ' });

    const exists = await prisma.user.findUnique({ where: { username } });
    if (exists) return res.status(400).json({ message: 'Username นี้ถูกใช้แล้ว' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        username, passwordHash,
        fullName: displayName,
        role: role ?? 'USER',
        departmentId: departmentId ? Number(departmentId) : null,
      },
      select: { id: true, username: true, fullName: true, role: true, departmentId: true, isActive: true },
    });
    res.json({ ...user, name: user.fullName });
  } catch (error: any) {
    res.status(500).json({ message: 'สร้าง user ไม่สำเร็จ: ' + error.message });
  }
};

export const updateUser = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, fullName, role, departmentId, isActive, password } = req.body;
    const displayName = fullName || name;

    const data: any = {
      role, isActive,
      departmentId: departmentId ? Number(departmentId) : null,
    };
    if (displayName) data.fullName = displayName;
    if (password) data.passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.update({
      where: { id: Number(id) },
      data,
      select: { id: true, username: true, fullName: true, role: true, departmentId: true, isActive: true },
    });
    res.json({ ...user, name: user.fullName });
  } catch (error: any) {
    res.status(500).json({ message: 'แก้ไขไม่สำเร็จ: ' + error.message });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user?.id)
      return res.status(400).json({ message: 'ไม่สามารถลบ account ของตัวเองได้' });
    await prisma.user.delete({ where: { id: targetId } });
    res.json({ message: 'ลบ user เรียบร้อย' });
  } catch (error: any) {
    res.status(500).json({ message: 'ลบไม่สำเร็จ: ' + error.message });
  }
};

// ✅ เปลี่ยนรหัสผ่าน — ใช้ได้ทุก role (เปลี่ยนของตัวเอง) หรือ ADMIN เปลี่ยนให้คนอื่น
export const changePassword = async (req: AuthRequest, res: Response) => {
  try {
    const targetId = Number(req.params.id);
    const { oldPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: targetId } });
    if (!user) return res.status(404).json({ message: 'ไม่พบ user' });

    // ตรวจสอบ oldPassword (ADMIN ที่เปลี่ยนให้คนอื่นไม่ต้องตรวจ)
    const isSelf = req.user?.id === targetId;
    if (isSelf) {
      const valid = await bcrypt.compare(oldPassword, user.passwordHash);
      if (!valid) return res.status(400).json({ message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: targetId }, data: { passwordHash } });
    res.json({ message: 'เปลี่ยนรหัสผ่านสำเร็จ' });
  } catch (error: any) {
    res.status(500).json({ message: 'เปลี่ยนรหัสผ่านไม่สำเร็จ: ' + error.message });
  }
};
