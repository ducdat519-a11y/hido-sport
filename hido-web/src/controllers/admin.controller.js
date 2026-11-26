
import {
  getDashboardStats
} from '../models/admin.model.js';

// Hiển thị trang tổng quan quản trị
export async function showAdminDashboard(req, res) {

  try {

    const stats = await getDashboardStats();

    // Sử dụng thông tin xác thực mới nhất
    res.locals.currentUser = req.authUser;

    return res.render('admin/dashboard', {
      title: 'Trang quản trị',
      admin: req.authUser,
      activePage: 'dashboard',
      stats
    });

  } catch (error) {

    console.error('Lỗi trang quản trị:', error);

    return res.status(500).send(
      'Không thể tải trang quản trị.'
    );

  }

}
