# Smart Report - Hospital Operations Insight

ระบบติดตามตัวชี้วัดประสิทธิภาพโรงพยาบาล สำหรับออกรายงานและแสดง Dashboard ข้อมูล OPD/IPD, Revenue, CMI และตัวชี้วัดอื่นๆ

## โครงสร้างโปรเจกต์

```
smart-report/
├── apps/api/        # Backend: Node.js + Express + TypeScript + Prisma
├── web/             # Frontend: React + Vite + TypeScript + Tailwind
├── docker-compose.yml
└── .env.example     # เทมเพลตค่า config (คัดลอกเป็น .env แล้วใส่ค่าจริง)
```

## ความต้องการของระบบ (Prerequisites)

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (รองรับ Windows/Mac/Linux)
- เครื่องที่รัน Docker ต้องสามารถเข้าถึงฐานข้อมูล HOSxP ของโรงพยาบาล (`10.1.0.3`) ได้ผ่าน network เดียวกัน

## วิธี Clone และ Setup

### 1. Clone โปรเจกต์

```bash
git clone https://github.com/saengkla/smartreport-srd.git
cd smartreport-srd
```

### 2. สร้างไฟล์ `.env`

```bash
cp .env.example .env
```

จากนั้นเปิดไฟล์ `.env` แล้วกรอกค่าจริงให้ครบ:

```env
DATABASE_URL="mysql://root:<รหัสผ่าน>@localhost:3307/smart_report_db"
HOSXP_URL="mysql://<user>:<password>@<host>:3306/<database>"
REPORT_DB_HOST="..."
REPORT_DB_PORT=3306
REPORT_DB_USER="..."
REPORT_DB_PASS="..."
REPORT_DB_NAME="..."
JWT_SECRET="..."   # สุ่มค่าใหม่ด้วยคำสั่งด้านล่าง
PORT=4000
```

สุ่มค่า `JWT_SECRET` ใหม่ด้วยคำสั่ง:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

⚠️ **ห้าม commit ไฟล์ `.env` ขึ้น Git เด็ดขาด** (ถูกกันไว้แล้วใน `.gitignore`)

### 3. Build และรัน

```bash
docker compose up -d --build
```

ครั้งแรกจะใช้เวลา build ประมาณ 3-5 นาที หลังจากนั้นระบบจะ:
- สร้าง MariaDB container (`smart-db`)
- รัน Prisma migration อัตโนมัติ
- Build และรัน backend (`smart-api`) ที่พอร์ต `4000`
- Build และรัน frontend (`smart-web`) ที่พอร์ต `8080`

### 4. สร้าง user แรกเข้าระบบ

ถ้าเป็นการ setup ครั้งแรก (database ยังไม่มี user) ให้สร้าง user ผ่าน SQL ตรงๆ:

```bash
docker exec -it smart-db mysql -uroot -p<รหัสผ่านDB> -D smart_report_db
```

```sql
INSERT INTO department (name) VALUES ('IT');
INSERT INTO user (username, passwordHash, role, fullName, isActive)
VALUES ('admin', '<bcrypt_hash>', 'ADMIN', 'Administrator', 1);
```

สร้าง bcrypt hash ของรหัสผ่านด้วยคำสั่ง:

```bash
docker exec -it smart-api node -e "const bcrypt=require('bcrypt'); bcrypt.hash('รหัสผ่านที่ต้องการ', 10).then(h => console.log(h));"
```

### 5. เข้าใช้งาน

เปิดเบราว์เซอร์ไปที่:

```
http://localhost:8080
```

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `docker compose up -d --build` | Build และรันทุก container |
| `docker compose ps` | เช็คสถานะ container |
| `docker compose logs -f smart-api` | ดู log backend แบบ real-time |
| `docker compose logs -f smart-web` | ดู log frontend |
| `docker compose down` | หยุดทุก container (เก็บข้อมูลไว้) |
| `docker compose down -v` | หยุดและ**ลบข้อมูลทั้งหมด** (ใช้ตอนต้องการเริ่มใหม่จากศูนย์) |
| `docker compose restart smart-api` | รีสตาร์ทเฉพาะ backend (เช่น หลังแก้ `.env`) |

## หมายเหตุสำคัญ

- **HOSxP Database** (`10.1.0.3`) เป็นฐานข้อมูลภายนอกของโรงพยาบาล ไม่ได้รวมอยู่ใน Docker — เครื่องที่รัน Docker ต้องอยู่ใน network เดียวกันหรือเข้าถึง IP นี้ได้
- **MariaDB ใน container** ตั้งค่า `lower-case-table-names=1` เพื่อให้ตรงกับพฤติกรรมของ MySQL บน Windows (ป้องกันปัญหา migration พังเพราะตัวพิมพ์ใหญ่-เล็กของชื่อตาราง)
- หากแก้ไขโค้ดใน `apps/api` หรือ `web` ต้อง build container ใหม่:
  ```bash
  docker compose up -d --build smart-api   # หรือ smart-web
  ```

## โครงสร้างฐานข้อมูล (Schema)

ดูรายละเอียดเต็มได้ที่ `apps/api/prisma/schema.prisma`

ตารางหลัก: `department`, `user`, `reporttemplate`, `ipt`
