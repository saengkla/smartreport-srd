// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 กำลังสร้าง users...');

  const users = [
    {
      username: 'admin',
      password: 'Admin@1234',
      fullName: 'ผู้ดูแลระบบ',
      role: 'ADMIN',
    },
    {
      username: 'supervisor',
      password: 'Super@1234',
      fullName: 'หัวหน้างาน',
      role: 'SUPERVISOR',
    },
    {
      username: 'user',
      password: 'User@1234',
      fullName: 'เจ้าหน้าที่ทั่วไป',
      role: 'USER',
    },
  ];

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    const created = await prisma.user.upsert({
      where:  { username: u.username },
      update: { passwordHash, fullName: u.fullName, role: u.role },
      create: { username: u.username, passwordHash, fullName: u.fullName, role: u.role },
    });
    console.log(`✅ ${created.role.padEnd(12)} | ${created.username.padEnd(12)} | ${created.fullName}`);
  }

  console.log('\n📋 Username / Password สำหรับทดสอบ:');
  console.log('─────────────────────────────────────');
  users.forEach(u => {
    console.log(`  ${u.role.padEnd(12)} | ${u.username.padEnd(12)} | ${u.password}`);
  });
  console.log('─────────────────────────────────────');
}

main()
  .catch(e => { console.error('❌ Seed ล้มเหลว:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
