
import pool from '../config/db.js';

// 1. Lấy danh sách biến thể
export async function getAllVariants(productId = null) {

  let sql = `
    SELECT
      v.id,
      v.id_san_pham AS product_id,
      v.ma_sku AS sku,
      v.kich_thuoc AS size,
      v.mau_sac AS color,
      v.gia_bien_the AS variant_price,
      v.so_luong_ton AS stock,
      v.so_luong_giu AS reserved_stock,
      v.dang_hoat_dong AS is_active,

      p.ten AS product_name,
      p.ma_san_pham AS product_code,
      p.gia_co_ban AS base_price,

      COALESCE(
        v.gia_bien_the,
        p.gia_co_ban
      ) AS price,

      GREATEST(
        CAST(v.so_luong_ton AS SIGNED) -
        CAST(v.so_luong_giu AS SIGNED), 0
      ) AS available_stock

    FROM bien_the_san_pham v

    JOIN san_pham p
      ON v.id_san_pham = p.id

    WHERE 1 = 1
  `;

  const params = [];

  if (productId !== null) {
    sql += ' AND v.id_san_pham = ?';
    params.push(productId);
  }

  sql += ' ORDER BY v.id DESC';

  const [rows] = await pool.execute(sql, params);

  return rows;
}

// 2. Tìm biến thể theo ID
export async function findAdminVariantById(id) {

  const [rows] = await pool.execute(`
    SELECT
      id,
      id_san_pham AS product_id,
      ma_sku AS sku,
      kich_thuoc AS size,
      mau_sac AS color,
      gia_bien_the AS variant_price,
      dang_hoat_dong AS is_active
    FROM bien_the_san_pham
    WHERE id = ?
    LIMIT 1
  `, [id]);

  return rows[0] ?? null;
}

// 3. Thêm biến thể mới
export async function createVariant(data) {

  const [result] = await pool.execute(`
    INSERT INTO bien_the_san_pham (
      id_san_pham,
      ma_sku,
      kich_thuoc,
      mau_sac,
      gia_bien_the,
      so_luong_ton,
      so_luong_giu,
      dang_hoat_dong
    )
    VALUES (?, ?, ?, ?, ?, 0, 0, ?)
  `, [
    data.product_id,
    data.sku,
    data.size,
    data.color,
    data.variant_price,
    data.is_active
  ]);

  return result.insertId;
}

// 4. Cập nhật biến thể
export async function updateVariant(id, data) {

  const [result] = await pool.execute(`
    UPDATE bien_the_san_pham
    SET
      ma_sku = ?,
      kich_thuoc = ?,
      mau_sac = ?,
      gia_bien_the = ?,
      dang_hoat_dong = ?
    WHERE id = ?
  `, [
    data.sku,
    data.size,
    data.color,
    data.variant_price,
    data.is_active,
    id
  ]);

  return result.affectedRows;
}

// 5. Ẩn hoặc hiển thị biến thể
export async function updateVariantStatus(id, status) {

  const [result] = await pool.execute(`
    UPDATE bien_the_san_pham
    SET dang_hoat_dong = ?
    WHERE id = ?
  `, [status, id]);

  return result.affectedRows;
}

// 6. Kiểm tra trùng SKU
export async function isSkuExists(sku, excludeId = 0) {

  const [rows] = await pool.execute(`
    SELECT id
    FROM bien_the_san_pham
    WHERE ma_sku = ?
      AND id <> ?
    LIMIT 1
  `, [sku, excludeId]);

  return rows.length > 0;
}

// 7. Kiểm tra trùng kích thước và màu sắc
export async function isVariantCombinationExists(
  productId, size, color, excludeId = 0
) {

  const [rows] = await pool.execute(`
    SELECT id
    FROM bien_the_san_pham
    WHERE id_san_pham = ?
      AND kich_thuoc = ?
      AND mau_sac = ?
      AND id <> ?
    LIMIT 1
  `, [productId, size, color, excludeId]);

  return rows.length > 0;
}
