import bcrypt from 'bcrypt';

import {
  findUserByEmail,
  createCustomer,
  updateUserPassword,
  findUserPasswordById,
  findUserProfileById,
  updateUserProfile
} from '../models/user.model.js';

import transporter from '../config/mail.js';
import { createOtp, hashOtp, verifyOtp } from '../utils/otp.js';

// =============================================
// HIDO SPORT - AUTH CONTROLLER (BÀI 3)
// Đăng ký, OTP, đăng nhập, mật khẩu, hồ sơ cá nhân
// =============================================

const SALT_ROUNDS = 12;
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_SEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const MAX_OTP_RESENDS = 5;
const RESET_PASSWORD_WINDOW_MS = 10 * 60 * 1000;

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) return reject(error);
      resolve();
    });
  });
}

function renderRegisterPage(
  res,
  statusCode,
  { error = null, success = null, fullName = '', email = '' } = {}
) {
  return res.status(statusCode).render('auth/register', {
    title: 'Đăng ký tài khoản',
    error,
    success,
    old: { fullName, email }
  });
}

function renderOtpPage(res, statusCode, email, error = null, success = null) {
  return res.status(statusCode).render('auth/verify-otp', {
    title: 'Xác minh email',
    email,
    error,
    success
  });
}

function renderLoginPage(res, statusCode, { error = null, email = '' } = {}) {
  return res.status(statusCode).render('auth/login', {
    title: 'Đăng nhập',
    error,
    oldEmail: email
  });
}

function renderForgotPage(res, statusCode, email = '', error = null, success = null) {
  return res.status(statusCode).render('auth/forgot-password', {
    title: 'Quên mật khẩu',
    error,
    success,
    oldEmail: email
  });
}

function renderPasswordResetOtpPage(
  res,
  statusCode,
  error = null,
  success = null,
  verified = false
) {
  return res.status(statusCode).render('auth/reset-otp', {
    title: 'Xác minh OTP khôi phục',
    error,
    success,
    verified
  });
}

function renderChangePasswordPage(res, statusCode, error = null, success = null) {
  return res.status(statusCode).render('auth/change-password', {
    title: 'Đổi mật khẩu',
    error,
    success
  });
}

function renderEditProfilePage(res, statusCode, profile, error = null, success = null) {
  return res.status(statusCode).render('auth/edit-profile', {
    title: 'Chỉnh sửa thông tin cá nhân',
    profile,
    error,
    success
  });
}

// =============================================
// 1. ĐĂNG KÝ - GET /dang-ky
// =============================================
export function showRegister(req, res) {
  return renderRegisterPage(res, 200);
}

// =============================================
// 2. ĐĂNG KÝ - POST /dang-ky (gửi OTP)
// Chưa tạo tài khoản trong MySQL tại bước này.
// =============================================
export async function register(req, res) {
  const body = req.body || {};
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const email = typeof body.email === 'string'
    ? body.email.trim().toLowerCase()
    : '';
  const password = body.password;
  const confirmPassword = body.confirmPassword;
  const old = { fullName, email };

  if (
    typeof body.fullName !== 'string' ||
    typeof body.email !== 'string' ||
    typeof password !== 'string' ||
    typeof confirmPassword !== 'string'
  ) {
    return renderRegisterPage(res, 400, {
      error: 'Thông tin đăng ký không hợp lệ.',
      ...old
    });
  }

  if (fullName.length < 2 || fullName.length > 100) {
    return renderRegisterPage(res, 400, {
      error: 'Họ tên phải có từ 2 đến 100 ký tự.',
      ...old
    });
  }

  if (email.length > 191 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return renderRegisterPage(res, 400, {
      error: 'Email không hợp lệ.',
      ...old
    });
  }

  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return renderRegisterPage(res, 400, {
      error: 'Mật khẩu phải có ít nhất 8 ký tự và không vượt quá 72 byte UTF-8.',
      ...old
    });
  }

  if (password !== confirmPassword) {
    return renderRegisterPage(res, 400, {
      error: 'Xác nhận mật khẩu không khớp.',
      ...old
    });
  }

  if (!req.session) {
    return renderRegisterPage(res, 500, {
      error: 'Không thể tạo phiên đăng ký.',
      ...old
    });
  }

  const previous = req.session.pendingRegistration;
  const elapsed = Date.now() - Number(previous?.lastSentAt || 0);

  if (previous && elapsed < OTP_SEND_COOLDOWN_MS) {
    return renderRegisterPage(res, 429, {
      error: 'Bạn vừa yêu cầu mã OTP. Vui lòng đợi 60 giây rồi thử lại.',
      ...old
    });
  }

  try {
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return renderRegisterPage(res, 409, {
        error: 'Email đã được sử dụng.',
        ...old
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const otp = createOtp();
    const otpHash = hashOtp(otp);

    await transporter.sendMail({
      from: `"HIDO Sport" <${process.env.MAIL_USER}>`,
      to: email,
      subject: 'HIDO Sport - Xác minh đăng ký tài khoản',
      text: `Xin chào ${fullName}!\n\nMã OTP xác minh tài khoản HIDO Sport của bạn là: ${otp}\n\nMã có hiệu lực trong 5 phút.\nNếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.`
    });

    req.session.pendingRegistration = {
      fullName,
      email,
      passwordHash,
      otpHash,
      otpExpiresAt: Date.now() + OTP_EXPIRY_MS,
      otpAttempts: 0,
      lastSentAt: Date.now(),
      resendCount: 0
    };

    await saveSession(req);
    return res.redirect('/xac-minh-otp');
  } catch (error) {
    console.error('Lỗi đăng ký / gửi OTP:', error.code || error.message);
    return renderRegisterPage(res, 500, {
      error: 'Không thể gửi mã xác minh. Vui lòng thử lại.',
      ...old
    });
  }
}

// =============================================
// 3. HIỂN THỊ TRANG OTP ĐĂNG KÝ
// GET /xac-minh-otp
// =============================================
export function showVerifyOtp(req, res) {
  const pending = req.session?.pendingRegistration;
  if (!pending) return res.redirect('/dang-ky');

  return renderOtpPage(res, 200, pending.email);
}

// =============================================
// 4. XÁC MINH OTP VÀ TẠO TÀI KHOẢN
// POST /xac-minh-otp
// =============================================
export async function verifyRegistrationOtp(req, res) {
  const pending = req.session?.pendingRegistration;
  if (!pending) return res.redirect('/dang-ky');

  if (!pending.otpVerifiedAt) {
    if (!Number.isFinite(Number(pending.otpExpiresAt)) || Date.now() >= Number(pending.otpExpiresAt)) {
      return renderOtpPage(
        res, 410, pending.email,
        'Mã OTP đã hết hạn. Vui lòng gửi lại mã mới.'
      );
    }

    const attempts = Number(pending.otpAttempts) || 0;
    if (attempts >= MAX_OTP_ATTEMPTS) {
      return renderOtpPage(
        res, 429, pending.email,
        'Bạn đã nhập sai 5 lần. Hãy gửi lại OTP.'
      );
    }

    if (!verifyOtp(req.body?.otp, pending.otpHash)) {
      pending.otpAttempts = attempts + 1;
      try {
        await saveSession(req);
      } catch (error) {
        console.error('Lỗi lưu Session đăng ký:', error.message);
        return res.status(500).send('Không thể lưu kết quả xác minh.');
      }

      const remaining = MAX_OTP_ATTEMPTS - pending.otpAttempts;
      return renderOtpPage(
        res,
        remaining === 0 ? 429 : 400,
        pending.email,
        remaining === 0
          ? 'Bạn đã nhập sai 5 lần. Hãy gửi lại OTP.'
          : `Mã OTP không đúng. Còn ${remaining} lần thử.`
      );
    }

    pending.otpVerifiedAt = Date.now();
    delete pending.otpHash;

    try {
      await saveSession(req);
    } catch (error) {
      console.error('Lỗi lưu Session xác minh:', error.message);
      return res.status(500).send('Không thể lưu trạng thái xác minh.');
    }
  }

  // Chỉ tạo tài khoản sau khi OTP được xác minh.
  try {
    await createCustomer({
      fullName: pending.fullName,
      email: pending.email,
      passwordHash: pending.passwordHash
    });

    delete req.session.pendingRegistration;
    try {
      await saveSession(req);
    } catch (error) {
      console.error('Đã tạo tài khoản nhưng lỗi xóa Session:', error.message);
    }

    return res.status(200).render('auth/register-success', {
      title: 'Đăng ký thành công'
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      delete req.session.pendingRegistration;
      try {
        await saveSession(req);
      } catch (saveError) {
        console.error('Lỗi lưu Session:', saveError.message);
      }
      return res.redirect('/dang-nhap');
    }

    console.error('Lỗi tạo tài khoản:', error.code || error.message);
    return renderOtpPage(
      res, 500, pending.email,
      'OTP đã xác minh nhưng chưa tạo được tài khoản. Vui lòng thử lại.'
    );
  }
}

// =============================================
// 5. GỬI LẠI OTP ĐĂNG KÝ - POST /gui-lai-otp
// =============================================
export async function resendRegistrationOtp(req, res) {
  const pending = req.session?.pendingRegistration;
  if (!pending) return res.redirect('/dang-ky');

  if (pending.otpVerifiedAt) {
    return renderOtpPage(
      res, 400, pending.email,
      'Email đã được xác minh, không cần gửi thêm OTP.'
    );
  }

  const elapsed = Date.now() - Number(pending.lastSentAt || 0);
  if (elapsed < OTP_SEND_COOLDOWN_MS) {
    const seconds = Math.ceil((OTP_SEND_COOLDOWN_MS - elapsed) / 1000);
    return renderOtpPage(
      res, 429, pending.email,
      `Vui lòng đợi ${seconds} giây trước khi gửi lại OTP.`
    );
  }

  if (Number(pending.resendCount || 0) >= MAX_OTP_RESENDS) {
    return renderOtpPage(
      res, 429, pending.email,
      'Bạn đã gửi lại quá nhiều lần. Vui lòng đăng ký lại sau.'
    );
  }

  try {
    const otp = createOtp();
    const otpHash = hashOtp(otp);

    await transporter.sendMail({
      from: `"HIDO Sport" <${process.env.MAIL_USER}>`,
      to: pending.email,
      subject: 'HIDO Sport - Mã xác minh mới',
      text: `Mã OTP mới của bạn là: ${otp}\nMã có hiệu lực trong 5 phút.`
    });

    pending.otpHash = otpHash;
    pending.otpExpiresAt = Date.now() + OTP_EXPIRY_MS;
    pending.otpAttempts = 0;
    pending.lastSentAt = Date.now();
    pending.resendCount = Number(pending.resendCount || 0) + 1;

    await saveSession(req);
    return renderOtpPage(
      res, 200, pending.email,
      null, 'Đã gửi OTP mới. Vui lòng kiểm tra email.'
    );
  } catch (error) {
    console.error('Lỗi gửi lại OTP:', error.code || error.message);
    return renderOtpPage(
      res, 500, pending.email,
      'Không thể gửi lại OTP. Vui lòng thử lại.'
    );
  }
}

// =============================================
// 6. ĐĂNG NHẬP / ĐĂNG XUẤT
// =============================================
export function showLogin(req, res) {
  if (req.session?.user) return res.redirect('/');
  return renderLoginPage(res, 200);
}

export async function login(req, res) {
  const email = typeof req.body?.email === 'string'
    ? req.body.email.trim().toLowerCase()
    : '';
  const password = req.body?.password;

  if (!email || email.length > 191 || typeof password !== 'string' || !password) {
    return renderLoginPage(res, 400, {
      error: 'Vui lòng nhập email và mật khẩu hợp lệ.',
      email
    });
  }

  try {
    const user = await findUserByEmail(email);
    const passwordCorrect = Boolean(
      user &&
      typeof user.password_hash === 'string' &&
      await bcrypt.compare(password, user.password_hash)
    );

    if (!passwordCorrect) {
      return renderLoginPage(res, 401, {
        error: 'Email hoặc mật khẩu không chính xác.', email
      });
    }

    if (Number(user.is_active) !== 1) {
      return renderLoginPage(res, 403, {
        error: 'Tài khoản đã bị khóa. Vui lòng liên hệ cửa hàng.', email
      });
    }

    return req.session.regenerate((error) => {
      if (error) {
        console.error('Lỗi tạo Session:', error.message);
        return renderLoginPage(res, 500, {
          error: 'Không thể tạo phiên đăng nhập.', email
        });
      }

      req.session.user = {
        id: user.id,
        fullName: user.full_name,
        role: user.role
      };


      return req.session.save((saveError) => {

        if (saveError) {

          console.error(
            'Lỗi lưu Session:',
            saveError.message
          );

          return renderLoginPage(res, 500, {
            error: 'Không thể lưu phiên đăng nhập.',
            email
          });

        }

        // Quản trị viên
        if (user.role === 'ADMIN') {
          return res.redirect('/admin');
        }

        // Khách hàng và nhân viên
        return res.redirect('/');

      });
    });
  } catch (error) {
    console.error('Lỗi đăng nhập:', error.code || error.message);
    return renderLoginPage(res, 500, {
      error: 'Có lỗi hệ thống khi đăng nhập.', email
    });
  }
}

export function logout(req, res) {
  if (!req.session) return res.redirect('/dang-nhap');

  return req.session.destroy((error) => {
    if (error) {
      console.error('Lỗi đăng xuất:', error.message);
      return res.status(500).send('Không thể đăng xuất. Vui lòng thử lại.');
    }
    res.clearCookie('hido.sid', { path: '/' });
    res.locals.currentUser = null;
    return res.redirect('/dang-nhap');
  });
}

// Các route kiểm thử phải được bảo vệ bằng requireAuth.
export function checkLogin(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Người dùng đã đăng nhập.',
    user: {
      id: req.session.user.id,
      fullName: req.session.user.fullName
    }
  });
}

export function checkRole(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Truy cập được cho phép.',
    role: req.authUser.role
  });
}

// =============================================
// 7. QUÊN MẬT KHẨU - GET/POST /quen-mat-khau
// =============================================
export function showForgotPassword(req, res) {
  return renderForgotPage(res, 200);
}

export async function requestPasswordResetOtp(req, res) {
  const email = typeof req.body?.email === 'string'
    ? req.body.email.trim().toLowerCase()
    : '';

  if (email.length > 191 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return renderForgotPage(res, 400, email, 'Vui lòng nhập email hợp lệ.');
  }

  if (!req.session) {
    return renderForgotPage(res, 500, email, 'Không thể tạo phiên xác minh.');
  }

  const elapsed = Date.now() - Number(req.session.passwordResetLastRequestAt || 0);
  if (elapsed < OTP_SEND_COOLDOWN_MS) {
    const seconds = Math.ceil((OTP_SEND_COOLDOWN_MS - elapsed) / 1000);
    return renderForgotPage(
      res, 429, email,
      `Vui lòng đợi ${seconds} giây trước khi yêu cầu mã mới.`
    );
  }

  try {
    const user = await findUserByEmail(email);
    req.session.passwordResetLastRequestAt = Date.now();
    delete req.session.pendingPasswordReset;

    // Không tiết lộ email có tồn tại hay không.
    if (user && Number(user.is_active) === 1) {
      const otp = createOtp();
      const otpHash = hashOtp(otp);

      try {
        await transporter.sendMail({
          from: `"HIDO Sport" <${process.env.MAIL_USER}>`,
          to: email,
          subject: 'HIDO Sport - Khôi phục mật khẩu',
          text: `Xin chào!\n\nBạn đã yêu cầu đặt lại mật khẩu HIDO Sport.\n\nMã OTP của bạn là: ${otp}\n\nMã có hiệu lực trong 5 phút.\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`
        });

        req.session.pendingPasswordReset = {
          userId: user.id,
          email,
          otpHash,
          otpExpiresAt: Date.now() + OTP_EXPIRY_MS,
          otpAttempts: 0,
          lastSentAt: Date.now(),
          otpVerifiedAt: null
        };
      } catch (error) {
        console.error('Lỗi gửi OTP khôi phục:', error.code || error.message);
      }
    }

    await saveSession(req);
    return renderForgotPage(
      res, 200, email, null,
      'Nếu email đã đăng ký tài khoản HIDO Sport, mã OTP sẽ được gửi đến hộp thư của bạn. Vui lòng kiểm tra cả thư rác.'
    );
  } catch (error) {
    console.error('Lỗi yêu cầu khôi phục:', error.code || error.message);
    return renderForgotPage(
      res, 500, email,
      'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại.'
    );
  }
}

// =============================================
// 8. OTP KHÔI PHỤC - GET/POST /xac-minh-khoi-phuc
// =============================================
export function showPasswordResetOtp(req, res) {
  const pending = req.session?.pendingPasswordReset;
  if (!pending) return res.redirect('/quen-mat-khau');

  const verified = Boolean(
    pending.otpVerifiedAt &&
    Number(pending.resetAllowedUntil) > Date.now()
  );

  if (pending.otpVerifiedAt && !verified) {
    delete req.session.pendingPasswordReset;
    return res.redirect('/quen-mat-khau');
  }

  return renderPasswordResetOtpPage(
    res, 200, null,
    verified ? 'Xác minh OTP thành công!' : null,
    verified
  );
}

export async function verifyPasswordResetOtp(req, res) {
  const pending = req.session?.pendingPasswordReset;
  if (!pending) return res.redirect('/quen-mat-khau');

  if (pending.otpVerifiedAt) {
    if (Number(pending.resetAllowedUntil) > Date.now()) {
      return res.redirect('/xac-minh-khoi-phuc');
    }
    delete req.session.pendingPasswordReset;
    return res.redirect('/quen-mat-khau');
  }

  if (!Number.isFinite(Number(pending.otpExpiresAt)) || Date.now() >= Number(pending.otpExpiresAt)) {
    return renderPasswordResetOtpPage(
      res, 410, 'Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.'
    );
  }

  const attempts = Number(pending.otpAttempts) || 0;
  if (attempts >= MAX_OTP_ATTEMPTS) {
    return renderPasswordResetOtpPage(
      res, 429, 'Bạn đã nhập sai 5 lần. Vui lòng yêu cầu OTP mới.'
    );
  }

  if (!verifyOtp(req.body?.otp, pending.otpHash)) {
    pending.otpAttempts = attempts + 1;
    try {
      await saveSession(req);
    } catch (error) {
      console.error('Lỗi lưu Session OTP khôi phục:', error.message);
      return res.status(500).send('Không thể xử lý xác minh OTP.');
    }

    const remaining = MAX_OTP_ATTEMPTS - pending.otpAttempts;
    return renderPasswordResetOtpPage(
      res,
      remaining === 0 ? 429 : 400,
      remaining === 0
        ? 'Bạn đã nhập sai 5 lần. Vui lòng yêu cầu OTP mới.'
        : `Mã OTP không chính xác. Còn ${remaining} lần thử.`
    );
  }

  pending.otpVerifiedAt = Date.now();
  pending.resetAllowedUntil = Date.now() + RESET_PASSWORD_WINDOW_MS;
  delete pending.otpHash;

  try {
    await saveSession(req);
  } catch (error) {
    console.error('Lỗi lưu xác minh OTP khôi phục:', error.message);
    return res.status(500).send('Không thể lưu kết quả xác minh.');
  }

  return res.redirect('/xac-minh-khoi-phuc');
}

// =============================================
// 9. ĐẶT LẠI MẬT KHẨU - GET/POST /dat-lai-mat-khau
// =============================================
export function showResetPassword(req, res) {
  const pending = req.session?.pendingPasswordReset;
  if (!pending) return res.redirect('/quen-mat-khau');
  if (!pending.otpVerifiedAt) return res.redirect('/xac-minh-khoi-phuc');

  if (!Number.isFinite(Number(pending.resetAllowedUntil)) || Date.now() >= Number(pending.resetAllowedUntil)) {
    delete req.session.pendingPasswordReset;
    return res.redirect('/quen-mat-khau');
  }

  return res.status(200).render('auth/reset-password', {
    title: 'Đặt lại mật khẩu',
    error: null
  });
}

export async function submitResetPassword(req, res) {
  const pending = req.session?.pendingPasswordReset;
  if (!pending) return res.redirect('/quen-mat-khau');
  if (!pending.otpVerifiedAt) return res.redirect('/xac-minh-khoi-phuc');

  if (!Number.isFinite(Number(pending.resetAllowedUntil)) || Date.now() >= Number(pending.resetAllowedUntil)) {
    delete req.session.pendingPasswordReset;
    return res.redirect('/quen-mat-khau');
  }

  const showError = (status, error) => res.status(status).render(
    'auth/reset-password', { title: 'Đặt lại mật khẩu', error }
  );

  const password = req.body?.password;
  const confirmPassword = req.body?.confirmPassword;

  if (typeof password !== 'string' || typeof confirmPassword !== 'string') {
    return showError(400, 'Thông tin mật khẩu không hợp lệ.');
  }

  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return showError(
      400, 'Mật khẩu phải có ít nhất 8 ký tự và không vượt quá 72 byte UTF-8.'
    );
  }

  if (password !== confirmPassword) {
    return showError(400, 'Xác nhận mật khẩu không khớp.');
  }

  try {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const affectedRows = await updateUserPassword({
      userId: pending.userId,
      email: pending.email,
      passwordHash
    });

    if (affectedRows !== 1) {
      delete req.session.pendingPasswordReset;
      await saveSession(req);
      return res.redirect('/quen-mat-khau');
    }

    delete req.session.pendingPasswordReset;
    try {
      await saveSession(req);
    } catch (error) {
      console.error('Đã đổi mật khẩu nhưng lỗi lưu Session:', error.message);
    }

    return res.status(200).render('auth/reset-password-success', {
      title: 'Đổi mật khẩu thành công'
    });
  } catch (error) {
    console.error('Lỗi đặt lại mật khẩu:', error.code || error.message);
    return showError(500, 'Không thể cập nhật mật khẩu. Vui lòng thử lại.');
  }
}

// =============================================
// 10. ĐỔI MẬT KHẨU KHI ĐÃ ĐĂNG NHẬP
// GET/POST /doi-mat-khau
// =============================================
export function showChangePassword(req, res) {
  return renderChangePasswordPage(res, 200);
}

export async function changePassword(req, res) {
  const userId = Number(req.authUser?.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.redirect('/dang-nhap');
  }

  const currentPassword = req.body?.currentPassword;
  const newPassword = req.body?.newPassword;
  const confirmNewPassword = req.body?.confirmNewPassword;

  if (
    typeof currentPassword !== 'string' || !currentPassword ||
    typeof newPassword !== 'string' ||
    typeof confirmNewPassword !== 'string'
  ) {
    return renderChangePasswordPage(
      res, 400, 'Vui lòng nhập đầy đủ thông tin mật khẩu.'
    );
  }

  if (newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) {
    return renderChangePasswordPage(
      res, 400, 'Mật khẩu mới phải có ít nhất 8 ký tự và không vượt quá 72 byte UTF-8.'
    );
  }

  if (newPassword !== confirmNewPassword) {
    return renderChangePasswordPage(res, 400, 'Xác nhận mật khẩu mới không khớp.');
  }

  try {
    const user = await findUserPasswordById(userId);
    if (!user || Number(user.is_active) !== 1) {
      return renderChangePasswordPage(
        res, 403, 'Tài khoản không tồn tại hoặc đã bị khóa.'
      );
    }

    if (typeof user.password_hash !== 'string') {
      return renderChangePasswordPage(
        res, 400,
        'Tài khoản chưa có mật khẩu. Vui lòng sử dụng chức năng quên mật khẩu.'
      );
    }

    const passwordCorrect = await bcrypt.compare(currentPassword, user.password_hash);
    if (!passwordCorrect) {
      return renderChangePasswordPage(res, 401, 'Mật khẩu hiện tại không chính xác.');
    }

    const samePassword = await bcrypt.compare(newPassword, user.password_hash);
    if (samePassword) {
      return renderChangePasswordPage(
        res, 400, 'Mật khẩu mới phải khác mật khẩu hiện tại.'
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    const affectedRows = await updateUserPassword({
      userId: user.id,
      email: user.email,
      passwordHash
    });

    if (affectedRows !== 1) {
      return renderChangePasswordPage(
        res, 500, 'Không thể cập nhật mật khẩu. Vui lòng thử lại.'
      );
    }

    return req.session.destroy((error) => {
      if (error) {
        console.error('Lỗi hủy Session sau đổi mật khẩu:', error.message);
        return res.status(500).send(
          'Mật khẩu đã đổi thành công nhưng không thể kết thúc phiên đăng nhập. Vui lòng đăng xuất thủ công.'
        );
      }

      res.clearCookie('hido.sid', { path: '/' });
      res.locals.currentUser = null;
      return res.status(200).render('auth/change-password-success', {
        title: 'Đổi mật khẩu thành công'
      });
    });
  } catch (error) {
    console.error('Lỗi đổi mật khẩu:', error.code || error.message);
    return renderChangePasswordPage(res, 500, 'Có lỗi hệ thống khi đổi mật khẩu.');
  }
}

// =============================================
// 11. THÔNG TIN CÁ NHÂN - GET /tai-khoan
// =============================================
export async function showProfile(req, res) {
  const userId = Number(req.authUser?.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.redirect('/dang-nhap');
  }

  try {
    const profile = await findUserProfileById(userId);
    if (!profile || Number(profile.is_active) !== 1) {
      return res.status(403).send('Tài khoản không tồn tại hoặc đã bị khóa.');
    }

    return res.status(200).render('auth/profile', {
      title: 'Tài khoản của tôi',
      profile
    });
  } catch (error) {
    console.error('Lỗi lấy thông tin tài khoản:', error.code || error.message);
    return res.status(500).send('Không thể tải thông tin tài khoản.');
  }
}

// =============================================
// 12. TRANG CHỈNH SỬA THÔNG TIN CÁ NHÂN
// GET /chinh-sua-tai-khoan
// =============================================
export async function showEditProfile(req, res) {
  const userId = Number(req.authUser?.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.redirect('/dang-nhap');
  }

  try {
    const profile = await findUserProfileById(userId);
    if (!profile || Number(profile.is_active) !== 1) {
      return res.status(403).send('Tài khoản không tồn tại hoặc đã bị khóa.');
    }

    // Phải truyền cả error và success cho file edit-profile.ejs.
    return renderEditProfilePage(res, 200, profile);
  } catch (error) {
    console.error('Lỗi tải trang chỉnh sửa:', error.code || error.message);
    return res.status(500).send('Không thể tải thông tin cá nhân.');
  }
}

// =============================================
// 13. LƯU THÔNG TIN CÁ NHÂN
// POST /chinh-sua-tai-khoan
// =============================================
export async function saveProfileChanges(req, res) {
  const userId = Number(req.authUser?.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.redirect('/dang-nhap');
  }

  const fullName = typeof req.body?.fullName === 'string'
    ? req.body.fullName.trim()
    : '';
  const phone = typeof req.body?.phone === 'string'
    ? req.body.phone.trim()
    : '';
  const address = typeof req.body?.address === 'string'
    ? req.body.address.trim()
    : '';

  try {
    const profile = await findUserProfileById(userId);
    if (!profile || Number(profile.is_active) !== 1) {
      return res.status(403).send('Tài khoản không tồn tại hoặc đã bị khóa.');
    }

    // Khi có lỗi, giữ lại những nội dung người dùng vừa nhập.
    const enteredProfile = {
      ...profile,
      full_name: fullName,
      phone,
      address
    };

    if (fullName.length < 2 || fullName.length > 100) {
      return renderEditProfilePage(
        res, 400, enteredProfile, 'Họ tên phải có từ 2 đến 100 ký tự.'
      );
    }

    // Số điện thoại Việt Nam hoặc để trống.
    if (phone && !/^(0\d{9}|\+84\d{9})$/.test(phone)) {
      return renderEditProfilePage(res, 400, enteredProfile, 'Số điện thoại không hợp lệ.');
    }

    if (address.length > 255) {
      return renderEditProfilePage(
        res, 400, enteredProfile, 'Địa chỉ không được vượt quá 255 ký tự.'
      );
    }

    const affectedRows = await updateUserProfile({
      userId,
      fullName,
      phone,
      address
    });

    if (affectedRows !== 1) {
      return renderEditProfilePage(
        res, 500, enteredProfile, 'Không thể cập nhật thông tin tài khoản.'
      );
    }

    // Cập nhật tên trên thanh menu ngay sau khi lưu vào MySQL.
    if (req.session?.user) {
      req.session.user.fullName = fullName;
      res.locals.currentUser = req.session.user;

      try {
        await saveSession(req);
      } catch (error) {
        // MySQL đã cập nhật, không báo sai là lưu thất bại.
        console.error('Đã cập nhật thông tin nhưng lỗi lưu Session:', error.message);
      }
    }

    return renderEditProfilePage(
      res,
      200,
      enteredProfile,
      null,
      'Cập nhật thông tin thành công!'
    );
  } catch (error) {
    console.error('Lỗi cập nhật tài khoản:', error.code || error.message);
    return res.status(500).send('Có lỗi hệ thống khi cập nhật thông tin.');
  }
}
