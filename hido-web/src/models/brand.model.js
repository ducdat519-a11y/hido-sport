
import pool from '../config/db.js';

// 1. Lấy thương hiệu đang hoạt động
export async function getActiveBrands() {
  const [rows] = await pool.execute(`
    SELECT
      id,
      ten AS name,
      mo_ta AS description
    FROM thuong_hieu
    WHERE dang_hoat_dong = 1
    ORDER BY ten ASC
  `);

  return rows;
}

// 2. Lấy tất cả thương hiệu cho ADMIN
export async function getAllBrands() {
  const [rows] = await pool.execute(`
    SELECT
      b.id,
      b.ten AS name,
      b.mo_ta AS description,
      b.dang_hoat_dong AS is_active,

      (
        SELECT COUNT(*)
        FROM san_pham p
        WHERE p.id_thuong_hieu = b.id
      ) AS product_count

    FROM thuong_hieu b
    ORDER BY b.id DESC
  `);

  return rows;
}

// 3. Tìm thương hiệu theo ID
export async function findBrandById(id) {
  const [rows] = await pool.execute(`
    SELECT
      id,
      ten AS name,
      mo_ta AS description,
      dang_hoat_dong AS is_active
    FROM thuong_hieu
    WHERE id = ?
    LIMIT 1
  `, [id]);

  return rows[0] ?? null;
}

// 4. Thêm thương hiệu mới
export async function createBrand(name, description) {
  const [result] = await pool.execute(`
    INSERT INTO thuong_hieu (
      ten,
      mo_ta,
      dang_hoat_dong
    )
    VALUES (?, ?, 1)
  `, [name, description || null]);

  return result.insertId;
}

// 5. Cập nhật thương hiệu
export async function updateBrand(id, name, description) {
  const [result] = await pool.execute(`
    UPDATE thuong_hieu
    SET
      ten = ?,
      mo_ta = ?
    WHERE id = ?
  `, [name, description || null, id]);

  return result.affectedRows;
}

// 6. Ẩn hoặc hiển thị thương hiệu
export async function updateBrandStatus(id, status) {
  const [result] = await pool.execute(`
    UPDATE thuong_hieu
    SET dang_hoat_dong = ?
    WHERE id = ?
  `, [status, id]);

  return result.affectedRows;
}
// 7. Xóa thương hiệu chưa có sản phẩm liên kết
export async function deleteBrand(id) {

  const [result] = await pool.execute(`
    DELETE FROM thuong_hieu
    WHERE id = ?
      AND NOT EXISTS (
        SELECT 1
        FROM san_pham
        WHERE id_thuong_hieu = ?
      )
  `, [id, id]);

  return result.affectedRows;
}