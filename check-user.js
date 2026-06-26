const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const user = await prisma.user.findUnique({ where: { username: 'admin' } });
    console.log(user ? '✅ พบผู้ใช้' : '❌ ไม่พบผู้ใช้');
  } catch (error) {
    console.error('❌ เกิดข้อผิดพลาด:', error);
  } finally {
    await prisma.$disconnect();
  }
}
check();