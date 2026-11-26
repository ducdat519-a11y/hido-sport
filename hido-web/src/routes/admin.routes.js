
import express from 'express';

import {
  showAdminDashboard
} from '../controllers/admin.controller.js';

import {
  showCategoryList,
  showCreateCategory,
  saveNewCategory,
  showEditCategory,
  saveEditedCategory,
  changeCategoryStatus
} from '../controllers/admin-category.controller.js';

import {
  requireAuth,
  requireRole
} from '../middlewares/auth.middleware.js';

import {
  verifyCsrfToken
} from '../middlewares/csrf.middleware.js';

import {
  showVariantList,
  showCreateVariant,
  saveNewVariant,
  showEditVariant,
  saveEditedVariant,
  changeVariantStatus
} from '../controllers/admin-variant.controller.js';

const router = express.Router();

import {
  showAdminProductList,
  showCreateProduct,
  saveNewProduct,
  showEditProduct,
  saveEditedProduct,
  changeProductStatus
} from '../controllers/admin-product.controller.js';

import {
  uploadProductImage
} from '../middlewares/upload.middleware.js';


import {
  showBrandList,
  showCreateBrand,
  saveNewBrand,
  showEditBrand,
  saveEditedBrand,
  changeBrandStatus,
  removeBrand
} from '../controllers/admin-brand.controller.js';

// ==========================================
// KIỂM TRA ĐĂNG NHẬP VÀ QUYỀN ADMIN
// ==========================================

router.use(
  requireAuth,
  requireRole('ADMIN')
);

// Cập nhật thông tin đăng nhập cho giao diện
router.use((req, res, next) => {

  res.locals.currentUser = req.authUser;

  next();
});

// ==========================================
// BÀI 8 - TRANG TỔNG QUAN
// ==========================================

router.get('/', showAdminDashboard);

// ==========================================
// BÀI 9 - QUẢN LÝ DANH MỤC
// ==========================================

// 1. Danh sách danh mục
router.get(
  '/danh-muc',
  showCategoryList
);

// 2. Hiển thị trang thêm mới
router.get(
  '/danh-muc/them',
  showCreateCategory
);

// 3. Lưu danh mục mới
router.post(
  '/danh-muc/them',
  verifyCsrfToken,
  saveNewCategory
);

// 4. Hiển thị trang chỉnh sửa
router.get(
  '/danh-muc/:id/sua',
  showEditCategory
);

// 5. Lưu thông tin chỉnh sửa
router.post(
  '/danh-muc/:id/sua',
  verifyCsrfToken,
  saveEditedCategory
);

// 6. Ẩn hoặc hiển thị danh mục
router.post(
  '/danh-muc/:id/trang-thai',
  verifyCsrfToken,
  changeCategoryStatus
);

// ==========================================
// BÀI 11 - QT03, QT04 QUẢN LÝ SẢN PHẨM
// ==========================================

// 1. Danh sách sản phẩm
router.get(
  '/san-pham',
  showAdminProductList
);

// 2. Trang thêm sản phẩm
router.get(
  '/san-pham/them',
  showCreateProduct
);

// 3. Lưu sản phẩm mới
router.post(
  '/san-pham/them',
  uploadProductImage,
  verifyCsrfToken,
  saveNewProduct
);

// 4. Trang chỉnh sửa sản phẩm
router.get(
  '/san-pham/:id/sua',
  showEditProduct
);

// 5. Lưu sản phẩm chỉnh sửa
router.post(
  '/san-pham/:id/sua',
  uploadProductImage,
  verifyCsrfToken,
  saveEditedProduct
);

// 6. Ẩn hoặc hiển thị sản phẩm
router.post(
  '/san-pham/:id/trang-thai',
  verifyCsrfToken,
  changeProductStatus
);

// ==========================================
// BÀI 12 - QT05 QUẢN LÝ BIẾN THỂ
// ==========================================

// 1. Danh sách biến thể
router.get(
  '/bien-the',
  showVariantList
);

// 2. Trang thêm biến thể
router.get(
  '/bien-the/them',
  showCreateVariant
);

// 3. Lưu biến thể mới
router.post(
  '/bien-the/them',
  verifyCsrfToken,
  saveNewVariant
);

// 4. Trang sửa biến thể
router.get(
  '/bien-the/:id/sua',
  showEditVariant
);

// 5. Lưu biến thể chỉnh sửa
router.post(
  '/bien-the/:id/sua',
  verifyCsrfToken,
  saveEditedVariant
);

// 6. Ẩn hoặc hiển thị biến thể
router.post(
  '/bien-the/:id/trang-thai',
  verifyCsrfToken,
  changeVariantStatus
);


export default router;
// 7. Xóa thương hiệu
router.post(
  '/thuong-hieu/:id/xoa',
  verifyCsrfToken,
  removeBrand
);
// ==========================================
// BÀI 10 - QT02 QUẢN LÝ THƯƠNG HIỆU
// ==========================================

// 1. Danh sách thương hiệu
router.get(
  '/thuong-hieu',
  showBrandList
);

// 2. Trang thêm thương hiệu
router.get(
  '/thuong-hieu/them',
  showCreateBrand
);

// 3. Lưu thương hiệu mới
router.post(
  '/thuong-hieu/them',
  verifyCsrfToken,
  saveNewBrand
);

// 4. Trang chỉnh sửa thương hiệu
router.get(
  '/thuong-hieu/:id/sua',
  showEditBrand
);

// 5. Lưu thông tin chỉnh sửa
router.post(
  '/thuong-hieu/:id/sua',
  verifyCsrfToken,
  saveEditedBrand
);

// 6. Ẩn hoặc hiển thị thương hiệu
router.post(
  '/thuong-hieu/:id/trang-thai',
  verifyCsrfToken,
  changeBrandStatus
);
