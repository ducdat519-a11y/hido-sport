
import {
  rateLimit
} from 'express-rate-limit';

// ==========================================
// 1. GIỚI HẠN ĐĂNG NHẬP
// ==========================================
export const loginLimiter = rateLimit({

  // Khoảng thời gian: 15 phút
  windowMs: 15 * 60 * 1000,

  // Tối đa 10 yêu cầu trong khoảng thời gian
  limit: 10,

  // Header thông tin giới hạn
  standardHeaders: 'draft-8',
  legacyHeaders: false,

  // Chỉ giữ số lượt thất bại trong bộ đếm
  skipSuccessfulRequests: true,

  // Khi vượt quá giới hạn
  handler: (req, res) => {
    return res.status(429).send(
      'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.'
    );
  }
});

// ==========================================
// 2. GIỚI HẠN ĐĂNG KÝ
// ==========================================
export const registerLimiter = rateLimit({

  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: 'draft-8',
  legacyHeaders: false,

  handler: (req, res) => {
    return res.status(429).send(
      'Bạn đã gửi quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau.'
    );
  }
});
