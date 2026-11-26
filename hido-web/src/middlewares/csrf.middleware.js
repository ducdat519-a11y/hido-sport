
import {
  randomBytes,
  timingSafeEqual
} from 'node:crypto';

// ==========================================
// 1. CẤP CSRF TOKEN CHO FORM
// ==========================================
export function attachCsrfToken(req, res, next) {

  // Những trang GET cần form hoặc nút đăng xuất
  const needsToken =
    req.method === 'GET' &&
    (
      req.path === '/dang-ky' ||
      req.path === '/dang-nhap' ||
      req.path === '/xac-minh-otp' ||
      req.path === '/quen-mat-khau' ||
      req.path === '/xac-minh-khoi-phuc' ||
      req.path === '/dat-lai-mat-khau' ||
      Boolean(req.session.user)
    );

  // Chỉ tạo token nếu phiên chưa có
  if (needsToken && !req.session.csrfToken) {
    req.session.csrfToken =
      randomBytes(32).toString('hex');
  }

  // Cung cấp token cho giao diện EJS
  res.locals.csrfToken =
    req.session.csrfToken ?? '';

  return next();
}

// ==========================================
// 2. KIỂM TRA CSRF TOKEN KHI NHẬN POST
// ==========================================
export function verifyCsrfToken(req, res, next) {

  const submittedToken = req.body?._csrf;
  const savedToken = req.session?.csrfToken;

  // Từ chối token thiếu hoặc sai định dạng
  if (
    typeof submittedToken !== 'string' ||
    typeof savedToken !== 'string' ||
    Buffer.byteLength(submittedToken, 'utf8') !== 64 ||
    Buffer.byteLength(savedToken, 'utf8') !== 64
  ) {
    return res.status(403).send(
      'Yêu cầu không hợp lệ. Vui lòng tải lại trang và thử lại.'
    );
  }

  const submittedBuffer =
    Buffer.from(submittedToken, 'utf8');

  const savedBuffer =
    Buffer.from(savedToken, 'utf8');

  // So sánh hai token
  if (!timingSafeEqual(submittedBuffer, savedBuffer)) {
    return res.status(403).send(
      'CSRF token không hợp lệ. Vui lòng tải lại trang.'
    );
  }

  return next();
}
