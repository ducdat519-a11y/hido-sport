
import pool from '../config/db.js';

// ==========================================
// 1. TÌM TÀI KHOẢN THEO EMAIL
// Dùng khi đăng nhập, đăng ký, quên mật khẩu
// ==========================================

export async function findUserByEmail(email) {

  const sql = `
    SELECT
      id,
      ho_ten AS full_name,
      email,
      mat_khau_bam AS password_hash,

      CASE vai_tro
        WHEN 'KHACH_HANG' THEN 'CUSTOMER'
        WHEN 'NHAN_VIEN' THEN 'STAFF'
        WHEN 'QUAN_TRI_VIEN' THEN 'ADMIN'
      END AS role,

      dang_hoat_dong AS is_active

    FROM nguoi_dung
    WHERE email = ?
    LIMIT 1
  `;

  const [rows] = await pool.execute(sql, [email]);

  return rows[0] ?? null;
}


// ==========================================
// 2. TẠO TÀI KHOẢN KHÁCH HÀNG
// Dùng khi đăng ký thành công
// ==========================================

export async function createCustomer({
  fullName,
  email,
  passwordHash
}) {

  const sql = `
    INSERT INTO nguoi_dung (
      ho_ten,
      email,
      mat_khau_bam,
      vai_tro,
      ngay_xac_thuc_email
    )
    VALUES (
      ?,
      ?,
      ?,
      'KHACH_HANG',
      CURRENT_TIMESTAMP
    )
  `;

  const [result] = await pool.execute(sql, [
    fullName,
    email,
    passwordHash
  ]);

  return result.insertId;
}


// ==========================================
// 3. TÌM TÀI KHOẢN THEO ID
// Dùng để kiểm tra đăng nhập và phân quyền
// ==========================================

export async function findUserById(id) {

  const sql = `
    SELECT
      id,
      ho_ten AS full_name,
      email,
      so_dien_thoai AS phone,
      dia_chi AS address,

      CASE vai_tro
        WHEN 'KHACH_HANG' THEN 'CUSTOMER'
        WHEN 'NHAN_VIEN' THEN 'STAFF'
        WHEN 'QUAN_TRI_VIEN' THEN 'ADMIN'
      END AS role,

      dang_hoat_dong AS is_active,
      ngay_tao AS created_at

    FROM nguoi_dung
    WHERE id = ?
    LIMIT 1
  `;

  const [rows] = await pool.execute(sql, [id]);

  return rows[0] ?? null;
}


// ==========================================
// 4. CẬP NHẬT MẬT KHẨU KHÁCH HÀNG
// Dùng khi đổi hoặc đặt lại mật khẩu
// ==========================================

export async function updateUserPassword({
  userId,
  email,
  passwordHash
}) {

  const sql = `
    UPDATE nguoi_dung

    SET mat_khau_bam = ?

    WHERE id = ?
      AND email = ?
      AND dang_hoat_dong = 1
  `;

  const [result] = await pool.execute(sql, [
    passwordHash,
    userId,
    email
  ]);

  return result.affectedRows;
}


// ==========================================
// 5. TÌM THÔNG TIN MẬT KHẨU THEO ID
// Dùng cho chức năng đổi mật khẩu
// ==========================================

export async function findUserPasswordById(userId) {

  const sql = `
    SELECT
      id,
      email,
      mat_khau_bam AS password_hash,
      dang_hoat_dong AS is_active

    FROM nguoi_dung
    WHERE id = ?
    LIMIT 1
  `;

  const [rows] = await pool.execute(sql, [
    userId
  ]);

  return rows[0] ?? null;
}


// ==========================================
// 6. LẤY THÔNG TIN CÁ NHÂN THEO ID
// Bài 3 - Bước 8.1
// ==========================================

export async function findUserProfileById(userId) {

  const sql = `
    SELECT
      id,
      ho_ten AS full_name,
      email,
      so_dien_thoai AS phone,
      dia_chi AS address,

      CASE vai_tro
        WHEN 'KHACH_HANG' THEN 'CUSTOMER'
        WHEN 'NHAN_VIEN' THEN 'STAFF'
        WHEN 'QUAN_TRI_VIEN' THEN 'ADMIN'
      END AS role,

      dang_hoat_dong AS is_active

    FROM nguoi_dung
    WHERE id = ?
    LIMIT 1
  `;

  const [rows] = await pool.execute(sql, [
    userId
  ]);

  return rows[0] ?? null;
}


// ==========================================
// 7. CẬP NHẬT THÔNG TIN CÁ NHÂN
// Bài 3 - Bước 8.2
// ==========================================

export async function updateUserProfile({
  userId,
  fullName,
  phone,
  address
}) {

  const sql = `
    UPDATE nguoi_dung

    SET
      ho_ten = ?,
      so_dien_thoai = ?,
      dia_chi = ?

    WHERE id = ?
      AND dang_hoat_dong = 1
  `;

  const [result] = await pool.execute(sql, [
    fullName,
    phone,
    address,
    userId
  ]);

  return result.affectedRows;
}
