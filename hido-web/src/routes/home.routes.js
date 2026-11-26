
import express from 'express';

// Lấy các hàm xử lý từ Controller
import {
  showHome,
  showCategories
} from '../controllers/home.controller.js';

// Tạo đối tượng Router
const router = express.Router();

// Route hiển thị trang chủ
router.get('/', showHome);

// Route hiển thị danh mục sản phẩm
router.get('/danh-muc', showCategories);

// Cho phép app.js sử dụng Router
export default router;
