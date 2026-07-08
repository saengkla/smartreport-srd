import { prismaHOSxP } from '../lib/prisma'; // สำคัญ: ต้องเรียกใช้ prismaHOSxP
import { getHosxpConn } from '../lib/prisma'; // ตรวจสอบ Path ให้ถูกต้อง

// 1. ดึงสถิติรายวัน
// แก้ไขไฟล์ hospital.service.ts
// hospital.service.ts

// ใน hospital.service.ts แก้ไขฟังก์ชัน getDailyStats เป็นดังนี้ครับ
export const getDailyStats = async () => {
  try {
    const conn = await getHosxpConn();
    const TOTAL_BEDS = 30;

    // ดึงข้อมูลทีละตัวแบบป้องกัน Error
    const [opdRows]: any = await conn.query('SELECT COUNT(vn) as cnt FROM ovst WHERE vstdate = CURDATE()');
    const [ipdRows]: any = await conn.query('SELECT COUNT(an) as cnt FROM ipt WHERE regdate = CURDATE()');
    const [censusRows]: any = await conn.query('SELECT COUNT(an) as cnt FROM ipt WHERE dchdate IS NULL');

    // ตรวจสอบว่ามีข้อมูลจริงไหมก่อนดึงค่า .cnt
    const opd = opdRows && opdRows.length > 0 ? opdRows[0].cnt : 0;
    const ipd = ipdRows && ipdRows.length > 0 ? ipdRows[0].cnt : 0;
    const census = censusRows && censusRows.length > 0 ? censusRows[0].cnt : 0;

    const occupancy = census > 0 ? ((census / TOTAL_BEDS) * 100).toFixed(1) : 0;

    // ไม่ต้องดึง cmi ตรงนี้ ให้ไปดึงแยกใน Controller เพื่อความชัวร์
    return { opd, ipd, census, occupancy, turnover: 0, alos: 0 };
  } catch (error) {
    console.error("Database Error:", error);
    return { opd: 0, ipd: 0, census: 0, occupancy: 0, turnover: 0, alos: 0 };
  }
};
// เก็บ getMonthlyCMI ไว้ตามเดิมที่เขียนไว้ (ตรวจสอบให้แน่ใจว่า import มาถูกต้อง)
export const getMonthlyCMI = async () => {
  try {
    const result: any = await prismaHOSxP.$queryRawUnsafe(`
      SELECT 
        ROUND(SUM(adjrw) / COUNT(an), 2) as cmi,
        DATE_FORMAT(datedsc, '%b %Y') as data_month
      FROM ipt_drg_result
      WHERE DATE_FORMAT(datedsc, '%Y-%m') = 
        DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m')
    `);
    return {
      cmi: Number(result[0]?.cmi || 0).toFixed(2),
      label: result[0]?.data_month || ''
    };
  } catch (error) {
    console.error("Error fetching CMI:", error);
    return { cmi: "0.00", label: "" };
  }
};
// ใน hospital.service.ts แนวโน้ม CMI
export const getCmiTrendData = async () => {
  try {
    const result: any[] = await prismaHOSxP.$queryRawUnsafe(`
      SELECT 
        DATE_FORMAT(datedsc, '%b') as month, 
        SUM(adjrw) / COUNT(an) as cmi 
      FROM ipt_drg_result
      WHERE datedsc >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
      GROUP BY DATE_FORMAT(datedsc, '%Y-%m')
      ORDER BY datedsc ASC
    `);
    // แปลงให้เป็นตัวเลขเสมอ
    return result.map(r => ({ month: r.month, cmi: Number(Number(r.cmi).toFixed(2)) }));
  } catch (error) {
    return [];
  }
};
// ใน hospital.service.ts
export const getMonthlyReportData = async (dateStart?: string, dateEnd?: string) => {
  const whereClause = dateStart && dateEnd
  ? `WHERE r.datedsc BETWEEN '${dateStart}' AND '${dateEnd}'`
  : `WHERE r.datedsc >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 6 MONTH)`;

  const result: any[] = await prismaHOSxP.$queryRawUnsafe(`
    SELECT 
      DATE_FORMAT(r.datedsc, '%b %Y') as month_label,
      COUNT(r.an) as an_count,
      SUM(DATEDIFF(r.datedsc, a.regdate)) as total_days,
      ROUND((SUM(DATEDIFF(r.datedsc, a.regdate)) / (DAY(LAST_DAY(r.datedsc)) * 30)) * 100, 2) as occupancy_rate,
      ROUND(SUM(r.adjrw) / COUNT(r.an), 3) as cmi,
      ROUND(SUM(r.adjrw), 2) as total_rw
    FROM ipt_drg_result r
    INNER JOIN an_stat a ON r.an = a.an
    ${whereClause}
    GROUP BY YEAR(r.datedsc), MONTH(r.datedsc)
    ORDER BY YEAR(r.datedsc) DESC, MONTH(r.datedsc) DESC
  `);
  
  return result;
};

// เพิ่มใน hospital.service.ts
export const getKpiMetrics = async () => {
  try {
    const conn = await getHosxpConn();
    
    // คำนวณ Turnover และ ALOS
    const [rows]: any = await conn.query(`
      SELECT 
        COUNT(an)/30 AS turnover, 
        AVG(DATEDIFF(IFNULL(dchdate, CURDATE()), regdate)) AS alos
      FROM ipt 
      WHERE MONTH(regdate) = MONTH(NOW()) AND YEAR(regdate) = YEAR(NOW())
    `);

    // ดึง Top Diagnosis
    const [topDx]: any = await conn.query(`
      SELECT icd10, COUNT(*) as cnt 
      FROM ovstdiag 
      GROUP BY icd10 ORDER BY cnt DESC LIMIT 5
    `);

    return {
      turnover: Number(rows[0]?.turnover || 0).toFixed(1),
      alos: Number(rows[0]?.alos || 0).toFixed(1),
      topDx: topDx || []
    };
  } catch (error) {
    console.error("KPI Error:", error);
    return { turnover: 0, alos: 0, topDx: [] };
  }
};

// ใน hospital.service.ts
export const getReferAndErStats = async () => {
  try {
    const conn = await getHosxpConn();

    const [refer]: any = await conn.query(`
  SELECT 
    SUM(CASE WHEN refer_point = 'OPD'  THEN 1 ELSE 0 END) as ref_opd,
    SUM(CASE WHEN refer_point = 'IPD'  THEN 1 ELSE 0 END) as ref_ipd,
    SUM(CASE WHEN refer_point = 'LR'   THEN 1 ELSE 0 END) as ref_lr,
    SUM(CASE WHEN refer_point = 'DENT' THEN 1 ELSE 0 END) as ref_dent,
    SUM(CASE WHEN refer_point = 'ER'   THEN 1 ELSE 0 END) as ref_er
  FROM referout WHERE refer_date = CURDATE()
`);

    const [er]: any = await conn.query(`
      SELECT 
        er_pt_type as type,
        COUNT(*) as cnt
      FROM er_regist 
      WHERE vstdate = CURDATE()
      GROUP BY er_pt_type
    `);

    return { refer: refer[0], er };

  } catch (error) {
    console.error("getReferAndErStats Error:", error);
    return {
      refer: { ref_opd: 0, ref_ipd: 0, ref_lr: 0, ref_dent: 0 },
      er: []
    };
  }
};

//Revenue Tracker (RW vs เป้าหมาย)
export const getRevenueData = async () => {
  try {
    const result: any[] = await prismaHOSxP.$queryRawUnsafe(`
      SELECT 
        DATE_FORMAT(datedsc, '%b %Y') as month_label,
        DATE_FORMAT(datedsc, '%Y-%m') as month_key,
        ROUND(SUM(adjrw), 2) as total_rw,
        COUNT(an) as total_an
      FROM ipt_drg_result
      WHERE datedsc >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(datedsc, '%Y-%m')
      ORDER BY month_key ASC
    `);
    return result.map(r => ({
      ...r,
      total_rw: Number(r.total_rw),
      estimated_income: Number(r.total_rw) * 8000,  // ราคา RW ต่อหน่วย ปรับตามจริง
      target: 2500000  // เป้าหมายต่อเดือน ปรับตามจริง
    }));
  } catch (error) {
    console.error("Revenue Error:", error);
    return [];
  }
};

//DRG Breakdown (Top 10 กลุ่มโรค RW สูง)
export const getDrgBreakdown = async () => {
  try {
    const result: any[] = await prismaHOSxP.$queryRawUnsafe(`
     SELECT 
        r.drg,
        d.description as drg_name,
        COUNT(r.an) as case_count,
        ROUND(SUM(r.adjrw), 2) as total_rw,
        ROUND(AVG(r.adjrw), 2) as avg_rw
      FROM ipt_drg_result r
      LEFT JOIN drgmdc d ON r.drg = d.dg
      WHERE r.datedsc >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)
      GROUP BY r.drg,  d.description
      ORDER BY total_rw DESC
      LIMIT 10
    `);
    return result.map(r => ({ ...r, total_rw: Number(r.total_rw), avg_rw: Number(r.avg_rw) }));
  } catch (error) {
    console.error("DRG Error:", error);
    return [];
  }
};

// Readmission Monitor
export const getReadmissionRate = async (dateStart?: string, dateEnd?: string) => {
  try {
    const conn = await getHosxpConn();
    const where = dateStart && dateEnd
      ? `i2.regdate BETWEEN '${dateStart}' AND '${dateEnd}'`
      : `MONTH(i2.regdate) = MONTH(CURDATE()) AND YEAR(i2.regdate) = YEAR(CURDATE())`;
 
    const [rows]: any = await conn.query(`
      SELECT 
        w.name,
        COUNT(DISTINCT i2.an) as readmit_count,
        (SELECT COUNT(DISTINCT an) FROM ipt i3 
         WHERE i3.ward = i2.ward 
         AND ${dateStart && dateEnd 
            ? `i3.regdate BETWEEN '${dateStart}' AND '${dateEnd}'`
            : `MONTH(i3.regdate) = MONTH(CURDATE()) AND YEAR(i3.regdate) = YEAR(CURDATE())`}
        ) as total_admit
      FROM ipt i1
      JOIN ipt i2 ON i1.hn = i2.hn
        AND i2.regdate > i1.dchdate 
        AND DATEDIFF(i2.regdate, i1.dchdate) BETWEEN 1 AND 28
        AND i2.an <> i1.an
      LEFT JOIN ward w on i2.ward = w.ward
      WHERE ${where}
      GROUP BY i2.ward
      ORDER BY readmit_count DESC
    `);
 
    return rows.map((r: any) => ({
      ward: r.ward || 'ไม่ระบุ',
      readmit_count: Number(r.readmit_count),
      total_admit: Number(r.total_admit),
      rate: r.total_admit > 0 
        ? parseFloat(((r.readmit_count / r.total_admit) * 100).toFixed(1))
        : 0
    }));
  } catch (error) {
    console.error("Readmission Error:", error);
    return [];
  }
};
 
// เพิ่มฟังก์ชันใหม่ — รายชื่อผู้ป่วยที่ readmit (สำหรับ drill-down)
export const getReadmissionDetail = async (dateStart?: string, dateEnd?: string) => {
  try {
    const conn = await getHosxpConn();
    const where = dateStart && dateEnd
      ? `i2.regdate BETWEEN '${dateStart}' AND '${dateEnd}'`
      : `MONTH(i2.regdate) = MONTH(CURDATE()) AND YEAR(i2.regdate) = YEAR(CURDATE())`;
 
    const [rows]: any = await conn.query(`
      SELECT 
        CONCAT(LEFT(i2.hn, 2), '***', RIGHT(i2.hn, 2)) as hn,
        CONCAT(p.pname, SUBSTRING(p.fname, 1, 2), '***', ' ', SUBSTRING(p.lname, 1, 2), '***') as fullname,
        i2.ward,w.name,
        i1.an as previous_an,
        i2.an as readmit_an,
        DATE_FORMAT(DATE_ADD(i1.dchdate, INTERVAL 543 YEAR), '%d/%m/%Y') as discharge_date,
        DATE_FORMAT(DATE_ADD(i2.regdate, INTERVAL 543 YEAR), '%d/%m/%Y') as readmit_date,
        DATEDIFF(i2.regdate, i1.dchdate) as days_between,
        d.icd10
      FROM ipt i1
      JOIN ipt i2 ON i1.hn = i2.hn 
        AND i2.regdate > i1.dchdate 
        AND DATEDIFF(i2.regdate, i1.dchdate) BETWEEN 1 AND 28
        AND i2.an <> i1.an
      LEFT JOIN ward w on i2.ward = w.ward 
      LEFT JOIN patient p ON i2.hn = p.hn
      LEFT JOIN iptdiag d ON i2.an = d.an AND d.diagtype = '1'
      WHERE ${where}
      ORDER BY i2.regdate DESC
    `);
    return rows;
  } catch (error) {
    console.error("Readmission Detail Error:", error);
    return [];
  }
};

//Year-over-Year Comparison
export const getYoyComparison = async () => {
  try {
    const result: any[] = await prismaHOSxP.$queryRawUnsafe(`
      SELECT 
        MONTH(datedsc) as month_num,
        DATE_FORMAT(datedsc, '%b') as month_label,
        YEAR(datedsc) as year,
        COUNT(an) as total_an,
        ROUND(SUM(adjrw), 2) as total_rw,
        ROUND(SUM(adjrw)/COUNT(an), 2) as cmi
      FROM ipt_drg_result
      WHERE YEAR(datedsc) IN (YEAR(CURDATE()), YEAR(CURDATE())-1)
      GROUP BY YEAR(datedsc), MONTH(datedsc)
      ORDER BY year ASC, month_num ASC
    `);
    return result;
  } catch (error) {
    return [];
  }
};

export const getOpdPatientList = async () => {
  try {
    console.error("getOpdPatientList");
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT 
        CONCAT(LEFT(o.hn, 2), '***', RIGHT(o.hn, 2)) as hn,
        CONCAT(p.pname, 
          SUBSTRING(p.fname, 1, 2), '***',
          ' ',
          SUBSTRING(p.lname, 1, 2), '***'
        ) as fullname,
        p.sex,
        TIMESTAMPDIFF(YEAR, p.birthday, CURDATE()) as age,
        d.icd10,
        o.pttype
      FROM ovst o
      LEFT JOIN patient p ON o.hn = p.hn
      LEFT JOIN ovstdiag d ON o.vn = d.vn AND d.diagtype = '1'
      WHERE o.vstdate = CURDATE()
      ORDER BY o.vn DESC
    `);
    return rows;
  } catch (error) {
    console.error("OPD List Error:", error);
    return [];
  }
};

export const getIpdPatientList = async () => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT 
        CONCAT(LEFT(i.hn, 2), '***', RIGHT(i.hn, 2)) as hn,
        CONCAT(p.pname,
          SUBSTRING(p.fname, 1, 2), '***',
          ' ',
          SUBSTRING(p.lname, 1, 2), '***'
        ) as fullname,
        p.sex,
        TIMESTAMPDIFF(YEAR, p.birthday, CURDATE()) as age,
        d.icd10,
        i.pttype,
        i.ward,
        DATE_FORMAT(DATE_ADD(i.regdate, INTERVAL 543 YEAR), '%d/%m/%Y') as regdate
      FROM ipt i
      LEFT JOIN patient p ON i.hn = p.hn
      LEFT JOIN iptdiag d ON i.an = d.an AND d.diagtype = '1'
      WHERE i.dchdate IS NULL
      ORDER BY i.regdate DESC
    `);
    return rows;
  } catch (error) {
    console.error("IPD List Error:", error);
    return [];
  }
};

// เพิ่มต่อจาก getIpdPatientList
export const getVisitListBySpclty = async (spclty: string) => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT 
        CONCAT(LEFT(o.hn, 2), '***', RIGHT(o.hn, 2)) as hn,
        CONCAT(p.pname,
          SUBSTRING(p.fname, 1, 2), '***',
          ' ',
          SUBSTRING(p.lname, 1, 2), '***'
        ) as fullname,
        p.sex,
        TIMESTAMPDIFF(YEAR, p.birthday, CURDATE()) as age,
        d.icd10,
        o.pttype,
        doc.name as doctor_name,
        DATE_FORMAT(DATE_ADD(o.vstdate, INTERVAL 543 YEAR), '%d/%m/%Y') as visit_date
      FROM ovst o
      LEFT JOIN patient p ON o.hn = p.hn
      LEFT JOIN ovstdiag d ON o.vn = d.vn AND d.diagtype = '1'
      LEFT JOIN doctor doc ON o.doctor = doc.code
      WHERE o.vstdate = CURDATE() AND o.spclty = ?
      ORDER BY o.vn DESC
    `, [spclty]);
    return rows;
  } catch (error) {
    console.error("Visit List Error:", error);
    return [];
  }
};

// SQL สรุป Chart
export const getChartSummaryLastMonth = async () => {
    const conn = await getHosxpConn();
    const query = `
  SELECT 
   SUM(CASE WHEN ipt_summary_status_id = 3 THEN 1 ELSE 0 END) as completed,
   SUM(CASE WHEN ipt_summary_status_id != 3 OR ipt_summary_status_id IS NULL THEN 1 ELSE 0 END) as pending,
    COUNT(an) as total
  FROM ipt 
  WHERE MONTH(dchdate) = MONTH(CURRENT_DATE - INTERVAL 1 MONTH)
  AND YEAR(dchdate) = YEAR(CURRENT_DATE - INTERVAL 1 MONTH)
    `;
    const [rows]: any = await conn.query(query);
    const data = rows[0];
    const completed = parseInt(data.completed || 0);
    const total = parseInt(data.total || 0);
    const percentage = total > 0 ? ((completed / total) * 100).toFixed(1) : 0;
    //console.log(data)    
    return { completed, pending: parseInt(data.pending || 0), total, percentage };
};

export const getChartSummaryDetail = async (dateStart: string, dateEnd: string) => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT 
        d.name AS doctor_name,
        COUNT(DISTINCT CASE WHEN ipt.ipt_summary_status_id = 3 THEN ipt.an END) AS completed,
        COUNT(DISTINCT CASE 
          WHEN ipt.dchdate IS NOT NULL 
            AND ipt.dchdate <> '0000-00-00'
            AND (ipt.ipt_summary_status_id <> 3 OR ipt.ipt_summary_status_id IS NULL)
            AND ipt.dchtype NOT IN ('8', '9')
          THEN ipt.an END) AS pending,
        COUNT(DISTINCT CASE 
          WHEN ipt.dchdate IS NOT NULL 
            AND ipt.dchdate <> '0000-00-00'
            AND ipt.dchtype NOT IN ('8', '9')
          THEN ipt.an END) AS total_cases,
        ROUND(
          (COUNT(DISTINCT CASE WHEN ipt.ipt_summary_status_id = 3 THEN ipt.an END) 
          / NULLIF(COUNT(DISTINCT CASE 
            WHEN ipt.dchdate IS NOT NULL 
              AND ipt.dchtype NOT IN ('8', '9') 
            THEN ipt.an END), 0)) * 100, 2
        ) AS percentage
      FROM ipt
      INNER JOIN doctor d ON d.code = ipt.admdoctor
      WHERE ipt.dchdate BETWEEN ? AND ?  
      GROUP BY d.code, d.name
      ORDER BY d.name
    `, [dateStart, dateEnd]);
    return rows;
  } catch (error) {
    console.error("Chart Detail Error:", error);
    return [];
  }
};


// 2. ดึงสถิติ 7 วันย้อนหลัง
export const getWeeklyStatsData = async () => {
  try {
    const opdResults: any[] = await prismaHOSxP.$queryRawUnsafe(`
      SELECT vstdate as date_label, COUNT(vn) as total
      FROM ovst WHERE vstdate BETWEEN DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND CURDATE()
      GROUP BY vstdate ORDER BY vstdate ASC
    `);

    const ipdResults: any[] = await prismaHOSxP.$queryRawUnsafe(`
      SELECT regdate as date_label, COUNT(an) as total
      FROM ipt WHERE regdate BETWEEN DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND CURDATE()
      GROUP BY regdate ORDER BY regdate ASC
    `);

    const weeklyData = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });

      const opdMatch = opdResults.find(r => new Date(r.date_label).toISOString().split('T')[0] === dateStr);
      const ipdMatch = ipdResults.find(r => new Date(r.date_label).toISOString().split('T')[0] === dateStr);

      return {
        label: label,
        opd: opdMatch ? Number(opdMatch.total) : 0,
        ipd: ipdMatch ? Number(ipdMatch.total) : 0
      };
    });

    return weeklyData;
  } catch (error: any) {
    throw new Error('HOSxP Weekly Error: ' + error.message);
  }
};

// เพิ่มใน hospital.service.ts

export const getKpiScorecard = async () => {
  try {
    const conn = await getHosxpConn();

    // 1. CMI เดือนที่แล้ว
    const cmiResult: any = await prismaHOSxP.$queryRawUnsafe(`
      SELECT ROUND(SUM(adjrw)/COUNT(an),2) as cmi
      FROM ipt_drg_result
      WHERE DATE_FORMAT(datedsc,'%Y-%m') = DATE_FORMAT(DATE_SUB(CURDATE(),INTERVAL 1 MONTH),'%Y-%m')
    `);
    const cmi = Number(cmiResult[0]?.cmi || 0);

    // 2. Occupancy Rate
    const [bedRows]: any = await conn.query(
      `SELECT COUNT(an) as census FROM ipt WHERE dchdate IS NULL`
    );
    const census = Number(bedRows[0]?.census || 0);
    const TOTAL_BEDS = 30;
    const occupancy = TOTAL_BEDS > 0 ? parseFloat(((census / TOTAL_BEDS) * 100).toFixed(1)) : 0;

    // 3. ALOS เดือนนี้
    const [alosRows]: any = await conn.query(`
      SELECT ROUND(AVG(DATEDIFF(IFNULL(dchdate,CURDATE()),regdate)),1) as alos
      FROM ipt WHERE MONTH(regdate)=MONTH(NOW()) AND YEAR(regdate)=YEAR(NOW())
    `);
    const alos = Number(alosRows[0]?.alos || 0);

    // 4. Bed Turnover
    const [turnoverRows]: any = await conn.query(`
      SELECT ROUND(COUNT(an)/${TOTAL_BEDS},1) as turnover
      FROM ipt WHERE MONTH(regdate)=MONTH(NOW()) AND YEAR(regdate)=YEAR(NOW())
    `);
    const turnover = Number(turnoverRows[0]?.turnover || 0);

    // 5. Readmission Rate 28 วัน
    const [readmitRows]: any = await conn.query(`
      SELECT COUNT(*) as readmit FROM ipt i2
      INNER JOIN ipt i1 ON i1.hn = i2.hn
        AND i2.regdate > i1.dchdate
        AND DATEDIFF(i2.regdate, i1.dchdate) BETWEEN 1 AND 28
        AND i2.an <> i1.an
      WHERE MONTH(i2.regdate)=MONTH(NOW()) AND YEAR(i2.regdate)=YEAR(NOW())
    `);
    const [totalAdmitRows]: any = await conn.query(`
      SELECT COUNT(an) as total FROM ipt
      WHERE MONTH(regdate)=MONTH(NOW()) AND YEAR(regdate)=YEAR(NOW())
    `);
    const readmit      = Number(readmitRows[0]?.readmit || 0);
    const totalAdmit   = Number(totalAdmitRows[0]?.total || 0);
    const readmitRate  = totalAdmit > 0 ? parseFloat(((readmit / totalAdmit) * 100).toFixed(1)) : 0;

    // 6. Chart Summary เดือนที่แล้ว
    const [chartRows]: any = await conn.query(`
      SELECT
        SUM(CASE WHEN ipt_summary_status_id=3 THEN 1 ELSE 0 END) as completed,
        COUNT(an) as total
      FROM ipt
      WHERE MONTH(dchdate)=MONTH(CURRENT_DATE - INTERVAL 1 MONTH)
        AND YEAR(dchdate)=YEAR(CURRENT_DATE - INTERVAL 1 MONTH)
    `);
    const chartCompleted = Number(chartRows[0]?.completed || 0);
    const chartTotal     = Number(chartRows[0]?.total || 0);
    const chartRate      = chartTotal > 0 ? parseFloat(((chartCompleted / chartTotal) * 100).toFixed(1)) : 0;

    // 7. OPD วันนี้
    const [opdRows]: any = await conn.query(
      `SELECT COUNT(vn) as cnt FROM ovst WHERE vstdate=CURDATE()`
    );
    const opd = Number(opdRows[0]?.cnt || 0);

    // 8. Refer Out เดือนนี้
    const [referRows]: any = await conn.query(`
      SELECT COUNT(*) as cnt FROM referout
      WHERE MONTH(refer_date)=MONTH(NOW()) AND YEAR(refer_date)=YEAR(NOW())
    `);
    const referOut = Number(referRows[0]?.cnt || 0);

    return {
      kpis: [
        {
          id: 'cmi',
          label: 'CMI',
          value: cmi,
          target: 0.6,
          unit: '',
          higherIsBetter: true,
          description: 'ค่าน้ำหนักสัมพัทธ์เฉลี่ย',
          category: 'quality',
        },
        {
          id: 'occupancy',
          label: 'Occupancy Rate',
          value: occupancy,
          target: 80,
          unit: '%',
          higherIsBetter: false,
          description: 'อัตราครองเตียง',
          category: 'efficiency',
        },
        {
          id: 'alos',
          label: 'ALOS',
          value: alos,
          target: 4,
          unit: 'วัน',
          higherIsBetter: false,
          description: 'ระยะเวลานอนเฉลี่ย',
          category: 'efficiency',
        },
        {
          id: 'turnover',
          label: 'Bed Turnover',
          value: turnover,
          target: 10,
          unit: 'รอบ',
          higherIsBetter: true,
          description: 'การหมุนเวียนเตียงต่อเดือน',
          category: 'efficiency',
        },
        {
          id: 'readmit',
          label: 'Readmission Rate',
          value: readmitRate,
          target: 5,
          unit: '%',
          higherIsBetter: false,
          description: 'อัตรา Readmit ภายใน 28 วัน',
          category: 'quality',
        },
        {
          id: 'chart',
          label: 'Chart Completion',
          value: chartRate,
          target: 95,
          unit: '%',
          higherIsBetter: true,
          description: 'อัตราการสรุปเวชระเบียน',
          category: 'quality',
        },
        {
          id: 'opd',
          label: 'OPD วันนี้',
          value: opd,
          target: 300,
          unit: 'ราย',
          higherIsBetter: true,
          description: 'ผู้ป่วยนอกวันปัจจุบัน',
          category: 'service',
        },
        {
          id: 'refer',
          label: 'Refer Out',
          value: referOut,
          target: 30,
          unit: 'ราย',
          higherIsBetter: false,
          description: 'การส่งต่อผู้ป่วยเดือนนี้',
          category: 'service',
        },
      ]
    };
  } catch (error) {
    console.error('KPI Scorecard Error:', error);
    return { kpis: [] };
  }
};

export const getWardCensus = async () => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT 
        ward,
        COUNT(an) as census,
        SUM(CASE WHEN DATEDIFF(CURDATE(), regdate) > 7 THEN 1 ELSE 0 END) as long_stay
      FROM ipt 
      WHERE dchdate IS NULL
      GROUP BY ward
      ORDER BY ward
    `);
 
    // เป้าจำนวนเตียงต่อ ward — ปรับตามจริงของโรงพยาบาล
    const WARD_BEDS: Record<string, number> = {
      '01': 10, '10': 5, '12': 30,
    };
 
    return rows.map((r: any) => {
      const beds = WARD_BEDS[r.ward] || 10;
      return {
        ward: r.ward,
        census: Number(r.census),
        beds,
        occupancy: beds > 0 ? parseFloat(((r.census / beds) * 100).toFixed(1)) : 0,
        long_stay: Number(r.long_stay),
      };
    });
  } catch (error) {
    console.error("Ward Census Error:", error);
    return [];
  }
};
 
export const getWardCensusDetail = async (ward: string) => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT 
        CONCAT(LEFT(i.hn, 2), '***', RIGHT(i.hn, 2)) as hn,
        CONCAT(p.pname, SUBSTRING(p.fname, 1, 2), '***', ' ', SUBSTRING(p.lname, 1, 2), '***') as fullname,
        p.sex,
        TIMESTAMPDIFF(YEAR, p.birthday, CURDATE()) as age,
        d.icd10,
        i.pttype,
        DATEDIFF(CURDATE(), i.regdate) as days_admitted,
        DATE_FORMAT(DATE_ADD(i.regdate, INTERVAL 543 YEAR), '%d/%m/%Y') as regdate
      FROM ipt i
      LEFT JOIN patient p ON i.hn = p.hn
      LEFT JOIN iptdiag d ON i.an = d.an AND d.diagtype = '1'
      WHERE i.dchdate IS NULL AND i.ward = ?
      ORDER BY i.regdate ASC
    `, [ward]);
    return rows;
  } catch (error) {
    console.error("Ward Census Detail Error:", error);
    return [];
  }
};

export const getVisitBySpclty = async () => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT
        SUM(CASE WHEN spclty = '01' THEN 1 ELSE 0 END) as opd,
        SUM(CASE WHEN spclty = '19' THEN 1 ELSE 0 END) as er,
        SUM(CASE WHEN spclty = '11' THEN 1 ELSE 0 END) as dent,
        SUM(CASE WHEN spclty = '17' THEN 1 ELSE 0 END) as thaimed,
        SUM(CASE WHEN spclty = '16' THEN 1 ELSE 0 END) as physio,
        SUM(CASE WHEN spclty = '09' THEN 1 ELSE 0 END) as psych,
        SUM(CASE WHEN spclty = '03' THEN 1 ELSE 0 END) as lr
      FROM ovst
      WHERE vstdate = CURDATE()
    `);
    return {
      opd:     Number(rows[0]?.opd     || 0),
      er:      Number(rows[0]?.er      || 0),
      dent:    Number(rows[0]?.dent    || 0),
      thaimed: Number(rows[0]?.thaimed || 0),
      physio:  Number(rows[0]?.physio  || 0),
      psych:   Number(rows[0]?.psych   || 0),
      lr:      Number(rows[0]?.lr      || 0)
    };
  } catch (error) {
    console.error("Visit By Spclty Error:", error);
    return { opd: 0, er: 0, dent: 0, thaimed: 0, physio: 0, psych: 0, lr: 0 };
  }
};

export const getDcPatientList = async () => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT 
        CONCAT(LEFT(i.hn, 2), '***', RIGHT(i.hn, 2)) as hn,
        CONCAT(p.pname,
          SUBSTRING(p.fname, 1, 2), '***',
          ' ',
          SUBSTRING(p.lname, 1, 2), '***'
        ) as fullname,
        p.sex,
        TIMESTAMPDIFF(YEAR, p.birthday, CURDATE()) as age,
        d.icd10,
        i.pttype,
        i.ward,
        DATE_FORMAT(DATE_ADD(i.regdate, INTERVAL 543 YEAR), '%d/%m/%Y') as regdate,
        DATE_FORMAT(DATE_ADD(i.dchdate, INTERVAL 543 YEAR), '%d/%m/%Y') as dchdate,
        DATEDIFF(i.dchdate, i.regdate) as los
      FROM ipt i
      LEFT JOIN patient p ON i.hn = p.hn
      LEFT JOIN iptdiag d ON i.an = d.an AND d.diagtype = '1'
      WHERE i.dchdate = CURDATE()
        AND i.dchtype NOT IN ('8', '9')
      ORDER BY i.dchdate DESC
    `);
    return rows;
  } catch (error) {
    console.error("DC List Error:", error);
    return [];
  }
};

export const getReferOutList = async () => {
  try {
    const conn = await getHosxpConn();
    const [rows]: any = await conn.query(`
      SELECT
        CONCAT(LEFT(r.hn, 2), '***', RIGHT(r.hn, 2)) as hn,
        CONCAT(p.pname, SUBSTRING(p.fname,1,2), '***', ' ', SUBSTRING(p.lname,1,2), '***') as fullname,
        DATE_FORMAT(DATE_ADD(r.refer_date, INTERVAL 543 YEAR), '%d/%m/%Y') as refer_date,
        r.refer_number,
        d.name as doctor_name,
        r.pdx,
        r.refer_point,
        r.department,
        r.accept_point,
        r.refer_hospcode,
        h.name as hosp_name,
        r.referout_type_id
      FROM referout r
      LEFT JOIN hospcode h ON r.refer_hospcode = h.hospcode
      LEFT JOIN patient p ON p.hn = r.hn
      LEFT JOIN doctor d ON d.code = r.doctor
      WHERE r.refer_date = CURDATE()
      ORDER BY r.refer_date DESC, r.refer_time DESC
    `);
    return rows;
  } catch (error) {
    console.error("ReferOut List Error:", error);
    return [];
  }
};
