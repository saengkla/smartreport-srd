import { PrismaClient } from '@prisma/client';
import mysql from 'mysql2/promise';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

let hosxpConn: mysql.Connection | null = null;

const getHosxpConn = async (): Promise<mysql.Connection> => {
  // ถ้า connection ยังเปิดอยู่ใช้ได้เลย
  if (hosxpConn) {
    try {
      await hosxpConn.ping();
      return hosxpConn;
    } catch {
      // connection หลุด ให้สร้างใหม่
      hosxpConn = null;
    }
  }

  const url = process.env.HOSXP_URL;
  if (!url) throw new Error('HOSXP_URL ไม่ได้ตั้งค่าใน .env');

  const parsed = new URL(url);
  hosxpConn = await mysql.createConnection({
    host:               parsed.hostname,
    port:               Number(parsed.port) || 3306,
    user:               parsed.username,
    password:           parsed.password,
    database:           parsed.pathname.replace('/', ''),
    supportBigNumbers:  true,
    bigNumberStrings:   true,
    multipleStatements: false,
  });

  // บังคับ encoding ทั้ง connection ให้เป็น utf8mb4
  // ครอบคลุมทั้ง data และ column metadata (ชื่อ column)
  await hosxpConn.query('SET NAMES utf8mb4');
  await hosxpConn.query('SET CHARACTER SET utf8mb4');

  return hosxpConn;
};

export const prismaHOSxP = {
  $queryRawUnsafe: async (sql: string): Promise<any[]> => {
    const conn = await getHosxpConn();
    const [rows] = await conn.query(sql);
    return rows as any[];
  },
};
export { getHosxpConn };