
import pool from '../config/db.js';

// Lấy số liệu tổng quan quản trị
export async function getDashboardStats() {

  const sql = `
    SELECT
      (SELECT COUNT(*)
       FROM danh_muc) AS categories,

      (SELECT COUNT(*)
       FROM thuong_hieu) AS brands,

      (SELECT COUNT(*)
       FROM san_pham) AS products,

      (SELECT COUNT(*)
       FROM bien_the_san_pham) AS variants,

      (SELECT COUNT(*)
       FROM don_hang) AS orders,

      (SELECT COUNT(*)
       FROM nguoi_dung
       WHERE vai_tro = 'KHACH_HANG') AS customers
  `;

  const [rows] = await pool.execute(sql);

  return rows[0];
}
