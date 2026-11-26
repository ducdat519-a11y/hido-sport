
import {
  findUserById
} from '../models/user.model.js';

// ==========================================
// 1. KIỂM TRA NGƯỜI DÙNG ĐÃ ĐĂNG NHẬP
// ==========================================
export async function requireAuth(req, res, next) {

  const userId = req.session?.user?.id;

  // 1. Chưa có thông tin đăng nhập
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.redirect('/dang-nhap');
  }

  try {
    // 2. Kiểm tra tài khoản còn tồn tại trong MySQL
    const user = await findUserById(userId);


    if (!user || Number(user.is_active) !== 1) {


      // Tài khoản không còn tồn tại
      return req.session.destroy((error) => {

        if (error) {
          return next(error);
        }

        res.clearCookie('hido.sid', {
          path: '/'
        });

        return res.redirect('/dang-nhap');
      });
    }

    // 3. Gắn thông tin xác thực vào request hiện tại
    req.authUser = {
      id: user.id,
      fullName: user.full_name,
      role: user.role
    };

    // 4. Cho phép xử lý tiếp
    return next();

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 2. KIỂM TRA VAI TRÒ NGƯỜI DÙNG
// ==========================================

export function requireRole(...allowedRoles) {
  return function (req, res, next) {

    if (!req.authUser) {
      return next(
        new Error('Chưa chạy middleware requireAuth.')
      );
    }

    if (!allowedRoles.includes(req.authUser.role)) {
      return res.status(403).send(
        'Bạn không có quyền truy cập chức năng này.'
      );
    }

    return next();
  };
}



// ==========================================
// KIỂM THỬ PHÂN QUYỀN
// Chỉ sử dụng trong giai đoạn phát triển
// ==========================================
export function checkRole(req, res) {

  return res.status(200).json({
    success: true,
    message: 'Truy cập được cho phép.',
    role: req.authUser.role
  });
}
