# คู่มือการอัปเดตโปรเจกต์ Smart Report

คู่มือนี้สำหรับใช้อ้างอิงตอนต้องการแก้ไข ปรับปรุง หรือลบส่วนต่างๆ ของระบบ Smart Report (ทั้ง Frontend, Backend, Database) แล้วอัปเดตขึ้น Docker และ GitHub

---

## ภาพรวม Workflow

```
แก้ไขไฟล์ในเครื่อง → Build/Restart Docker → ทดสอบ → ถ้าโอเค → Commit + Push ขึ้น Git
```

---

## ส่วนที่ 1: แก้ไขโค้ดแล้วทดสอบใน Docker

### 1.1 กรณีแก้ไข Frontend (เช่น เปลี่ยนหน้าเว็บ, เพิ่ม/ลบ component, แก้ดีไซน์)

แก้ไฟล์ใน `web/src/...` ตามปกติด้วยโปรแกรมแก้โค้ด (VS Code) จากนั้น build ใหม่เฉพาะ frontend:

```powershell
cd C:\xampp\htdocs\smart-report
docker compose up -d --build smart-web
```

แล้ว refresh หน้าเว็บ `http://localhost:8080` ดูผลลัพธ์

### 1.2 กรณีแก้ไข Backend (เช่น เพิ่ม API, แก้ logic, เพิ่ม route ใหม่)

แก้ไฟล์ใน `apps/api/src/...` จากนั้น build ใหม่เฉพาะ backend:

```powershell
docker compose up -d --build smart-api
```

### 1.3 กรณีแก้ไข Database Schema (เพิ่ม/ลบ column ผ่าน Prisma)

```powershell
# 1. แก้ apps/api/prisma/schema.prisma ตามต้องการ

# 2. สร้าง migration ใหม่ (รันบนเครื่อง Windows ต้องมี Node.js ติดตั้งไว้)
cd apps/api
npx prisma migrate dev --name your_change_description

# 3. กลับไป root แล้ว build backend ใหม่ (migration ใหม่จะถูก apply อัตโนมัติตอน container start)
cd ..
docker compose up -d --build smart-api
```

### 1.4 คำสั่งดูสถานะ/log เวลามีปัญหาตอนแก้ไข

```powershell
# เช็คว่า container ไหนรันอยู่/หยุดอยู่
docker compose ps

# ดู log backend แบบ real-time
docker compose logs -f smart-api

# ดู log frontend
docker compose logs -f smart-web

# ถ้าต้องเริ่มใหม่ทั้งหมด (ลบข้อมูล database ด้วย ใช้เมื่อจำเป็นจริงๆ)
docker compose down -v
docker compose up -d --build
```

---

## ส่วนที่ 2: อัปเดตขึ้น Git หลังแก้ไขเสร็จและทดสอบผ่านแล้ว

```powershell
cd C:\xampp\htdocs\smart-report

# 1. ดูว่าแก้ไฟล์ไหนไปบ้าง
git status

# 2. ดูเนื้อหาที่เปลี่ยนแปลงจริง (ถ้าต้องการเช็คละเอียดก่อน commit)
git diff

# 3. Add ไฟล์ที่แก้ไข
git add .

# 4. เช็คอีกรอบก่อน commit จริง - สำคัญมาก ป้องกัน .env หรือไฟล์ลับหลุดเข้าไป
git status

# 5. Commit พร้อมข้อความอธิบายว่าแก้อะไร
git commit -m "อธิบายสั้นๆว่าแก้อะไร เช่น: เพิ่มหน้า report สำหรับ ER"

# 6. Push ขึ้น GitHub
git push
```

### ⚠️ จุดที่ต้องเช็คทุกครั้งก่อน push

ใน `git status` ขั้นที่ 4 ต้อง**ไม่เห็น**ไฟล์เหล่านี้อยู่ในรายการที่จะ commit:
- `.env`
- `*.sql` (เช่น backup.sql, seed.sql)
- `node_modules/`

ถ้าเห็นไฟล์เหล่านี้ขึ้นมา **ห้าม push** ให้ตรวจสอบ `.gitignore` ก่อน

---

## ส่วนที่ 3: เทคนิคการทำงานต่อเนื่องอย่างปลอดภัย

### 3.1 Commit บ่อยๆ เป็นชิ้นเล็กๆ ดีกว่า commit ใหญ่ทีเดียว

ทำ feature เสร็จเป็นจุดๆ ก็ commit ไปเรื่อยๆ จะย้อนกลับดูหรือแก้ปัญหาง่ายกว่า

### 3.2 ดูประวัติการแก้ไข

```powershell
git log --oneline
```

### 3.3 ย้อนกลับไฟล์ที่แก้ผิดพลาด (ก่อน commit)

```powershell
git checkout -- ชื่อไฟล์
```

### 3.4 ทำงานแยก Branch สำหรับงานใหญ่หรือทดลอง (แนะนำสำหรับงานสำคัญ)

ใช้ branch แยกออกมาทดลอง ถ้าพังก็ทิ้งได้ ไม่กระทบโค้ดหลักใน `main`:

```powershell
# สร้าง branch ใหม่แล้วสลับไปทำงานที่นั่น
git checkout -b feature/new-report-page

# แก้ไข, build, ทดสอบตามปกติ...

git add .
git commit -m "เพิ่มหน้า report ใหม่"
git push -u origin feature/new-report-page
```

เมื่อมั่นใจว่าใช้งานได้ดีแล้ว ค่อย merge กลับเข้า `main`:

```powershell
git checkout main
git merge feature/new-report-page
git push
```

หรือเปิด **Pull Request** บนหน้า GitHub เพื่อรีวิวก่อน merge (แนะนำถ้าทำงานเป็นทีม)

---

## สารบัญคำสั่งที่ใช้บ่อย (Quick Reference)

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `docker compose up -d --build smart-web` | Build/restart เฉพาะ frontend หลังแก้ไข |
| `docker compose up -d --build smart-api` | Build/restart เฉพาะ backend หลังแก้ไข |
| `docker compose up -d --build` | Build/restart ทุก container |
| `docker compose ps` | เช็คสถานะ container |
| `docker compose logs -f smart-api` | ดู log backend real-time |
| `docker compose down` | หยุดทุก container (เก็บข้อมูลไว้) |
| `docker compose down -v` | หยุดและลบข้อมูลทั้งหมด (เริ่มใหม่จากศูนย์) |
| `git status` | ดูไฟล์ที่เปลี่ยนแปลง |
| `git add .` | เตรียมไฟล์สำหรับ commit |
| `git commit -m "..."` | บันทึกการเปลี่ยนแปลง |
| `git push` | อัปโหลดขึ้น GitHub |
| `git log --oneline` | ดูประวัติการแก้ไข |
| `git checkout -b ชื่อ-branch` | สร้าง branch ใหม่สำหรับทดลอง |

---

## ปัญหาที่เคยเจอและวิธีแก้ (อ้างอิงจากการตั้งระบบครั้งแรก)

| ปัญหา | สาเหตุ | วิธีแก้ |
|---|---|---|
| npm install fail (web) | apexcharts version ขัดกัน | ใช้ `npm install --legacy-peer-deps` |
| tsc build fail | ไม่มี `tsconfig.json` | ตรวจสอบว่ามีไฟล์นี้อยู่ใน `web/` |
| Cannot find module | ชื่อไฟล์ตัวพิมพ์ใหญ่/เล็กไม่ตรงกับ import | เช็คชื่อไฟล์ให้ตรงกับ import statement เป๊ะ (Linux สนใจตัวพิมพ์ใหญ่-เล็ก) |
| Prisma migrate P3009 | ชื่อตารางตัวพิมพ์ใหญ่/เล็กไม่ตรงกันใน migration SQL | ตรวจสอบว่า `docker-compose.yml` มี `command: --lower-case-table-names=1` ที่ service `smart-db` |
| 404 หลัง login | nginx proxy path ไม่ตรงกับ route ใน backend | เช็ค `web/nginx.conf` ว่า proxy_pass ตั้งถูกต้อง (ไม่ตัด `/api` prefix ถ้า backend route มี prefix นี้) |
| 401 หลัง login | Database ไม่มีข้อมูล user | Import ข้อมูลเดิม หรือสร้าง user ใหม่ผ่าน SQL |
| ภาษาไทยเพี้ยนเป็น `??????` | PowerShell redirect (`>`) ทำลาย UTF-8 encoding | ใช้ `mysqldump --result-file=...` แทน หรือ `docker cp` + `docker exec` แทนการ pipe ผ่าน PowerShell |
| Dashboard ตัวเลขเป็น 0 ทั้งหมด | ไม่ได้ตั้งค่า `HOSXP_URL` ใน `.env` | เช็คว่า `.env` มีตัวแปรที่ code เรียกใช้ตรงๆ ครบทุกตัว |
