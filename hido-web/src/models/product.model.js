
import pool from '../config/db.js';

// ==========================================
// 1. TÌM KIẾM VÀ LỌC SẢN PHẨM
// ==========================================

export async function getActiveProducts(filters = {}) {
  const {
    keyword = '',
    categoryId = null,
    brandId = null,
    size = '',
    color = '',
    minPrice = null,
    maxPrice = null,
    inStock = false,
    sort = 'newest',
    page = 1
  } = filters;

  const pageSize = 12;

  const priceSql = `
    COALESCE(v.gia_bien_the, p.gia_co_ban)
  `;

  const stockSql = `
    GREATEST(
      CAST(v.so_luong_ton AS SIGNED) -
      CAST(v.so_luong_giu AS SIGNED), 0
    )
  `;

  let fromSql = `
    FROM san_pham p

    JOIN danh_muc c
      ON p.id_danh_muc = c.id

    JOIN thuong_hieu b
      ON p.id_thuong_hieu = b.id

    LEFT JOIN bien_the_san_pham v
      ON p.id = v.id_san_pham
      AND v.dang_hoat_dong = 1

    WHERE p.dang_hoat_dong = 1
      AND c.dang_hoat_dong = 1
      AND b.dang_hoat_dong = 1
  `;

  const params = [];

  // Tìm kiếm theo tên hoặc mã sản phẩm
  if (keyword) {
    fromSql += `
      AND (
        p.ten LIKE ?
        OR p.ma_san_pham LIKE ?
      )
    `;

    params.push(`%${keyword}%`, `%${keyword}%`);
  }

  // Lọc danh mục
  if (categoryId !== null) {
    fromSql += ' AND p.id_danh_muc = ?';
    params.push(categoryId);
  }

  // Lọc thương hiệu
  if (brandId !== null) {
    fromSql += ' AND p.id_thuong_hieu = ?';
    params.push(brandId);
  }

  // Lọc kích thước
  if (size) {
    fromSql += ' AND v.kich_thuoc = ?';
    params.push(size);
  }

  // Lọc màu sắc
  if (color) {
    fromSql += ' AND v.mau_sac = ?';
    params.push(color);
  }

  // Lọc giá thấp nhất
  if (minPrice !== null) {
    fromSql += ` AND v.id IS NOT NULL
                 AND ${priceSql} >= ?`;
    params.push(minPrice);
  }

  // Lọc giá cao nhất
  if (maxPrice !== null) {
    fromSql += ` AND v.id IS NOT NULL
                 AND ${priceSql} <= ?`;
    params.push(maxPrice);
  }

  // Chỉ hiển thị hàng còn bán
  if (inStock) {
    fromSql += ` AND ${stockSql} > 0`;
  }

  // Đếm tổng số sản phẩm
  const [countRows] = await pool.execute(
    `SELECT COUNT(DISTINCT p.id) AS total ${fromSql}`,
    params
  );

  const total = Number(countRows[0].total);

  const totalPages = Math.max(
    1,
    Math.ceil(total / pageSize)
  );

  const currentPage = Math.min(
    Math.max(1, page),
    totalPages
  );

  const offset = (currentPage - 1) * pageSize;

  // Sắp xếp sản phẩm
  let orderBy = 'p.id DESC';

  if (sort === 'price_asc') {
    orderBy = 'price ASC, p.id DESC';
  }

  if (sort === 'price_desc') {
    orderBy = 'price DESC, p.id DESC';
  }

  if (sort === 'name_asc') {
    orderBy = 'p.ten ASC, p.id DESC';
  }

  // Lấy danh sách sản phẩm
  const sql = `
    SELECT
      p.id,
      p.ma_san_pham AS product_code,
      p.ten AS name,
      p.mo_ta AS description,
      p.gia_co_ban AS base_price,
      p.anh_chinh AS main_image,
      c.id AS category_id,
      c.ten AS category_name,
      b.ten AS brand_name,

      MIN(${priceSql}) AS price,

      COALESCE(
        SUM(${stockSql}), 0
      ) AS available_stock

    ${fromSql}

    GROUP BY
      p.id,
      p.ma_san_pham,
      p.ten,
      p.mo_ta,
      p.gia_co_ban,
      p.anh_chinh,
      c.id,
      c.ten,
      b.ten

    ORDER BY ${orderBy}

    LIMIT ? OFFSET ?
  `;

  const [products] = await pool.execute(
    sql,
    [...params, pageSize, offset]
  );

  return {
    products,
    total,
    totalPages,
    currentPage
  };
}


// ==========================================
// 2. LẤY DỮ LIỆU CHO BỘ LỌC
// ==========================================

export async function getProductFilterOptions() {

  const [brands] = await pool.execute(`
    SELECT id, ten AS name
    FROM thuong_hieu
    WHERE dang_hoat_dong = 1
    ORDER BY ten ASC
  `);

  const variantFrom = `
    FROM bien_the_san_pham v

    JOIN san_pham p
      ON v.id_san_pham = p.id

    JOIN danh_muc c
      ON p.id_danh_muc = c.id

    JOIN thuong_hieu b
      ON p.id_thuong_hieu = b.id

    WHERE v.dang_hoat_dong = 1
      AND p.dang_hoat_dong = 1
      AND c.dang_hoat_dong = 1
      AND b.dang_hoat_dong = 1
  `;

  const [sizes] = await pool.execute(`
    SELECT DISTINCT v.kich_thuoc AS size
    ${variantFrom}
    ORDER BY size ASC
  `);

  const [colors] = await pool.execute(`
    SELECT DISTINCT v.mau_sac AS color
    ${variantFrom}
    ORDER BY color ASC
  `);

  return { brands, sizes, colors };
}


// ==========================================
// 3. LẤY CHI TIẾT SẢN PHẨM
// ==========================================

export async function findProductById(productId) {

  const sql = `
    SELECT
      p.id,
      p.ma_san_pham AS product_code,
      p.ten AS name,
      p.mo_ta AS description,
      p.gia_co_ban AS base_price,
      p.anh_chinh AS main_image,
      c.id AS category_id,
      c.ten AS category_name,
      b.id AS brand_id,
      b.ten AS brand_name

    FROM san_pham p

    JOIN danh_muc c
      ON p.id_danh_muc = c.id

    JOIN thuong_hieu b
      ON p.id_thuong_hieu = b.id

    WHERE p.id = ?
      AND p.dang_hoat_dong = 1
      AND c.dang_hoat_dong = 1
      AND b.dang_hoat_dong = 1

    LIMIT 1
  `;

  const [rows] = await pool.execute(
    sql, [productId]
  );

  return rows[0] ?? null;
}


// ==========================================
// 4. CÂU TRUY VẤN BIẾN THỂ DÙNG CHUNG
// ==========================================

const variantSql = `
  SELECT
    v.id,
    v.id_san_pham AS product_id,
    v.ma_sku AS sku,
    v.kich_thuoc AS size,
    v.mau_sac AS color,
    p.ten AS product_name,
    p.anh_chinh AS main_image,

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

  JOIN danh_muc c
    ON p.id_danh_muc = c.id

  JOIN thuong_hieu b
    ON p.id_thuong_hieu = b.id

  WHERE v.dang_hoat_dong = 1
    AND p.dang_hoat_dong = 1
    AND c.dang_hoat_dong = 1
    AND b.dang_hoat_dong = 1
`;


// ==========================================
// 5. LẤY CÁC BIẾN THỂ CỦA SẢN PHẨM
// ==========================================

export async function getProductVariants(productId) {

  const sql = variantSql + `
    AND v.id_san_pham = ?
    ORDER BY v.id ASC
  `;

  const [rows] = await pool.execute(
    sql, [productId]
  );

  return rows;
}


// ==========================================
// 6. LẤY MỘT BIẾN THỂ THEO ID
// ==========================================

export async function findVariantById(variantId) {

  const sql = variantSql + `
    AND v.id = ?
    LIMIT 1
  `;

  const [rows] = await pool.execute(
    sql, [variantId]
  );

  return rows[0] ?? null;
}
