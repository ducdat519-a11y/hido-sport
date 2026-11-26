
import { getActiveCategories } from '../models/category.model.js';

// ======================================
// Hiển thị trang chủ HIDO Sport
// ======================================
export async function showHome(req, res) {
  try {
    // Bước 1: Lấy danh mục từ Model
    const categories = await getActiveCategories();

    // Bước 2: Chuyển dữ liệu sang giao diện EJS
    res.render('index', {
      title: 'Trang chủ',
      categories: categories
    });

  } catch (error) {
    console.error('Lỗi trang chủ:', error);

    res.status(500).send(
      'Có lỗi khi tải trang chủ HIDO Sport.'
    );
  }
}

// ======================================
// Hiển thị trang danh mục sản phẩm
// ======================================
export async function showCategories(req, res) {
  try {
    // Bước 1: Lấy danh mục từ Model
    const categories = await getActiveCategories();

    // Bước 2: Chuyển dữ liệu sang giao diện EJS
    res.render('categories', {
      title: 'Danh mục sản phẩm',
      categories: categories
    });

  } catch (error) {
    console.error('Lỗi danh mục:', error);

    res.status(500).send(
      'Không thể tải danh sách danh mục.'
    );
  }
}
