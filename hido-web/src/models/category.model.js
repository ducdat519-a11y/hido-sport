
import pool from '../config/db.js';

// ==========================================
// 1. LẤY DANH MỤC CHO KHÁCH HÀNG
// ==========================================

export async function getActiveCategories() {

  const [rows] = await pool.execute(`
    SELECT
      id,
      ten AS name,
      mo_ta AS description
    FROM danh_muc
    WHERE dang_hoat_dong = 1
    ORDER BY id ASC
  `);

  return rows;
}

// ==========================================
// 2. LẤY TẤT CẢ DANH MỤC CHO ADMIN
// ==========================================

export async function getAllCategories() {

  const [rows] = await pool.execute(`
    SELECT
      c.id,
      c.ten AS name,
      c.mo_ta AS description,
      c.dang_hoat_dong AS is_active,

      (
        SELECT COUNT(*)
        FROM san_pham p
        WHERE p.id_danh_muc = c.id
      ) AS product_count

    FROM danh_muc c
    ORDER BY c.id DESC
  `);

  return rows;
}

// ==========================================
// 3. TÌM DANH MỤC THEO ID
// ==========================================

export async function findCategoryById(id) {

  const [rows] = await pool.execute(`
    SELECT
      id,
      ten AS name,
      mo_ta AS description,
      dang_hoat_dong AS is_active
    FROM danh_muc
    WHERE id = ?
    LIMIT 1
  `, [id]);

  return rows[0] ?? null;
}

// ==========================================
// 4. THÊM DANH MỤC
// ==========================================

export async function createCategory(name, description) {

  const [result] = await pool.execute(`
    INSERT INTO danh_muc (
      ten,
      mo_ta,
      dang_hoat_dong
    )
    VALUES (?, ?, 1)
  `, [
    name,
    description || null
  ]);

  return result.insertId;
}

// ==========================================
// 5. CHỈNH SỬA DANH MỤC
// ==========================================

export async function updateCategory(id, name, description) {

  const [result] = await pool.execute(`
    UPDATE danh_muc
    SET
      ten = ?,
      mo_ta = ?
    WHERE id = ?
  `, [
    name,
    description || null,
    id
  ]);

  return result.affectedRows;
}

// ==========================================
// 6. ẨN HOẶC HIỂN THỊ DANH MỤC
// ==========================================

export async function updateCategoryStatus(id, status) {

  const [result] = await pool.execute(`
    UPDATE danh_muc
    SET dang_hoat_dong = ?
    WHERE id = ?
  `, [
    status,
    id
  ]);

  return result.affectedRows;
}
