
import pool from '../config/db.js';

// 1. Lấy danh sách sản phẩm cho ADMIN
export async function getAllProducts(keyword = '') {

  const search = `%${keyword}%`;

  const [rows] = await pool.execute(`
    SELECT
      p.id,
      p.ma_san_pham AS product_code,
      p.ten AS name,
      p.mo_ta AS description,
      p.gia_co_ban AS base_price,
      p.anh_chinh AS main_image,
      p.dang_hoat_dong AS is_active,

      c.ten AS category_name,
      c.dang_hoat_dong AS category_active,

      b.ten AS brand_name,
      b.dang_hoat_dong AS brand_active,

      (
        SELECT COUNT(*)
        FROM bien_the_san_pham v
        WHERE v.id_san_pham = p.id
      ) AS variant_count

    FROM san_pham p

    JOIN danh_muc c
      ON p.id_danh_muc = c.id

    JOIN thuong_hieu b
      ON p.id_thuong_hieu = b.id

    WHERE p.ten LIKE ?
       OR p.ma_san_pham LIKE ?
       OR c.ten LIKE ?
       OR b.ten LIKE ?

    ORDER BY p.id DESC
  `, [search, search, search, search]);

  return rows;
}

// 2. Tìm sản phẩm theo ID
export async function findAdminProductById(id) {

  const [rows] = await pool.execute(`
    SELECT
      id,
      ma_san_pham AS product_code,
      ten AS name,
      mo_ta AS description,
      gia_co_ban AS base_price,
      id_danh_muc AS category_id,
      id_thuong_hieu AS brand_id,
      anh_chinh AS main_image,
      dang_hoat_dong AS is_active
    FROM san_pham
    WHERE id = ?
    LIMIT 1
  `, [id]);

  return rows[0] ?? null;
}

// 3. Thêm sản phẩm
export async function createProduct(data) {

  const [result] = await pool.execute(`
    INSERT INTO san_pham (
      ma_san_pham,
      ten,
      mo_ta,
      gia_co_ban,
      id_danh_muc,
      id_thuong_hieu,
      anh_chinh,
      dang_hoat_dong
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `, [
    data.product_code,
    data.name,
    data.description || null,
    data.base_price,
    data.category_id,
    data.brand_id,
    data.main_image
  ]);

  return result.insertId;
}

// 4. Cập nhật sản phẩm
export async function updateProduct(id, data) {

  const [result] = await pool.execute(`
    UPDATE san_pham
    SET
      ma_san_pham = ?,
      ten = ?,
      mo_ta = ?,
      gia_co_ban = ?,
      id_danh_muc = ?,
      id_thuong_hieu = ?,
      anh_chinh = COALESCE(?, anh_chinh)
    WHERE id = ?
  `, [
    data.product_code,
    data.name,
    data.description || null,
    data.base_price,
    data.category_id,
    data.brand_id,
    data.main_image,
    id
  ]);

  return result.affectedRows;
}

// 5. Ẩn hoặc hiển thị sản phẩm
export async function updateProductStatus(id, status) {

  const [result] = await pool.execute(`
    UPDATE san_pham
    SET dang_hoat_dong = ?
    WHERE id = ?
  `, [status, id]);

  return result.affectedRows;
}
