
import express from 'express';

import {
  showRegister,
  register,
  showVerifyOtp,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  showLogin,
  login,
  logout,
  checkLogin,
  checkRole,
  showForgotPassword,
  requestPasswordResetOtp,
   showPasswordResetOtp,
   verifyPasswordResetOtp,
   showResetPassword,
   submitResetPassword,
   showChangePassword,
   changePassword,
   showProfile,
   showEditProfile,
   saveProfileChanges
} from '../controllers/auth.controller.js';
// Middleware kiểm tra đăng nhập và phân quyền
import {
  requireAuth,
  requireRole
} from '../middlewares/auth.middleware.js';

// Middleware kiểm tra CSRF
import {
  verifyCsrfToken
} from '../middlewares/csrf.middleware.js';

// Middleware giới hạn yêu cầu
import {
  loginLimiter,
  registerLimiter
} from '../middlewares/rate-limit.middleware.js';

const router = express.Router();

// Hiển thị trang quên mật khẩu
router.get(
  '/quen-mat-khau',
  showForgotPassword
);


router.post(
  '/quen-mat-khau',
  registerLimiter,
  verifyCsrfToken,
  requestPasswordResetOtp
);

// GET: Hiển thị trang đặt mật khẩu mới
router.get(
  '/dat-lai-mat-khau',
  showResetPassword
);

// POST: Cập nhật mật khẩu mới
router.post(
  '/dat-lai-mat-khau',
  verifyCsrfToken,
  submitResetPassword
);


// GET: Hiển thị trang nhập OTP khôi phục
router.get(
  '/xac-minh-khoi-phuc',
  showPasswordResetOtp
);

// POST: Xác minh OTP khôi phục mật khẩu
router.post(
  '/xac-minh-khoi-phuc',
  verifyCsrfToken,
  verifyPasswordResetOtp
);

// ==========================================
// BÀI 3 - BƯỚC 7.1
// TRANG ĐỔI MẬT KHẨU
// ==========================================

router.get(
  '/doi-mat-khau',
  requireAuth,
  showChangePassword
);

// POST: Xử lý đổi mật khẩu
router.post(
  '/doi-mat-khau',
  requireAuth,
  loginLimiter,
  verifyCsrfToken,
  changePassword
);

// ==========================================
// BÀI 3 - BƯỚC 8.1
// THÔNG TIN TÀI KHOẢN
// ==========================================

router.get(
  '/tai-khoan',
  requireAuth,
  showProfile
);

// Hiển thị trang chỉnh sửa thông tin
router.get(
  '/chinh-sua-tai-khoan',
  requireAuth,
  showEditProfile
);

router.post(
  '/chinh-sua-tai-khoan',
  requireAuth,
  verifyCsrfToken,
  saveProfileChanges
);

// ===================================
// 1. CHỨC NĂNG ĐĂNG KÝ
// ===================================

// GET: Hiển thị trang đăng ký
router.get('/dang-ky', showRegister);

// Hiển thị trang xác minh OTP
router.get(
  '/xac-minh-otp',
  showVerifyOtp
);


router.post(
  '/xac-minh-otp',
  verifyCsrfToken,
  verifyRegistrationOtp
);

router.post(
  '/gui-lai-otp',
  verifyCsrfToken,
  resendRegistrationOtp
);


// POST: Xử lý đăng ký
router.post(
  '/dang-ky',
  registerLimiter,
  verifyCsrfToken,
  register
);

// ===================================
// 2. CHỨC NĂNG ĐĂNG NHẬP
// ===================================

// GET: Hiển thị trang đăng nhập
router.get('/dang-nhap', showLogin);

// POST: Xử lý đăng nhập
router.post(
  '/dang-nhap',
  loginLimiter,
  verifyCsrfToken,
  login
);

// ===================================
// 3. CHỨC NĂNG ĐĂNG XUẤT
// ===================================

router.post(
  '/dang-xuat',
  requireAuth,
  verifyCsrfToken,
  logout
);

// ===================================
// 4. KIỂM TRA SESSION
// ===================================

router.get(
  '/kiem-tra-dang-nhap',
  requireAuth,
  checkLogin
);

// ===================================
// 5. KIỂM TRA QUYỀN CUSTOMER
// ===================================

router.get(
  '/kiem-tra-customer',
  requireAuth,
  requireRole('CUSTOMER'),
  checkRole
);

// ===================================
// 6. KIỂM TRA QUYỀN ADMIN
// ===================================


// Kiểm tra quyền STAFF hoặc ADMIN
router.get(
  '/kiem-tra-staff',
  requireAuth,
  requireRole('STAFF', 'ADMIN'),
  checkRole
);


export default router;
