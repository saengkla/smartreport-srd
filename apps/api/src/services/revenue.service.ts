import { prismaHOSxP } from '../lib/prisma';
import { getHosxpConn } from '../lib/prisma';

export const getRevenueSummary = async () => {

  const conn = await getHosxpConn();

  const [rows]: any = await conn.query(`
    SELECT
      ROUND(SUM(income),2) as totalRevenue
    FROM vn_stat
    WHERE vstdate >= DATE_FORMAT(CURDATE(),'%Y-%m-01')
  `);

  return rows[0];
};


// ============================
// Revenue YTD
// ============================

export const getRevenueYTD = async () => {

  const conn = await getHosxpConn();

  const [rows]: any = await conn.query(`
    SELECT
      ROUND(SUM(income),2) as totalRevenueYTD
    FROM vn_stat
    WHERE YEAR(vstdate)=YEAR(CURDATE())
  `);

  return rows[0];
};


// ============================
// Revenue Trend
// ============================

export const getRevenueTrend = async () => {

  const conn = await getHosxpConn();

  const [rows]: any = await conn.query(`
    SELECT

      DATE_FORMAT(
        vstdate,
        '%Y-%m'
      ) as month,

      ROUND(
        SUM(income),
        2
      ) as revenue

    FROM vn_stat

    WHERE vstdate >=
      DATE_SUB(
        CURDATE(),
        INTERVAL 12 MONTH
      )

    GROUP BY
      DATE_FORMAT(vstdate,'%Y-%m')

    ORDER BY month
  `);

  return rows;
};


// ============================
// Revenue By PTTYPE
// ============================

export const getRevenueByPttype = async () => {

  const conn = await getHosxpConn();

  const [rows]: any = await conn.query(`
    SELECT

      p.name,

      ROUND(
        SUM(v.income),
        2
      ) as revenue

    FROM vn_stat v

    LEFT JOIN pttype p
      ON p.pttype=v.pttype

    GROUP BY p.name

    ORDER BY revenue DESC

    LIMIT 10
  `);

  return rows;
};

export const getRevenueByDepartment = async (dateStart?: string, dateEnd?: string) => {
  const conn = await getHosxpConn();
  
  const where = dateStart && dateEnd
    ? `v.vstdate BETWEEN '${dateStart}' AND '${dateEnd}'`
    : `v.vstdate >= DATE_FORMAT(CURDATE(),'%Y-%m-01')`;

  const [rows]: any = await conn.query(`
    SELECT
      s.name AS department,
      ROUND(SUM(v.income), 2) AS revenue
    FROM vn_stat v
    LEFT JOIN spclty s ON s.spclty = v.spclty
    WHERE ${where}
      AND s.name IS NOT NULL
      AND s.name <> ''
    GROUP BY v.spclty, s.name
    ORDER BY revenue DESC
    LIMIT 15
  `);
  return rows;
};