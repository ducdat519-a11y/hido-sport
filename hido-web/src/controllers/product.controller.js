
import {
  getActiveProducts,
  getProductFilterOptions,
  findProductById,
  getProductVariants
} from '../models/product.model.js';

import {
  getActiveCategories
} from '../models/category.model.js';


// Kiểm tra ID hợp lệ
function isValidId(value) {
  return typeof value === 'string'
    && /^[1-9]\d*$/.test(value)
    && Number(value) <= 4294967295;
}


// ==========================================
// 1. DANH SÁCH VÀ BỘ LỌC SẢN PHẨM
// ==========================================

export async function showProducts(req, res) {

  try {

    const query = req.query;

    const fields = [
      'tu_khoa',
      'danh_muc',
      'thuong_hieu',
      'kich_thuoc',
      'mau_sac',
      'gia_tu',
      'gia_den',
      'con_hang',
      'sap_xep',
      'trang'
    ];

    // Kiểm tra dữ liệu gửi lên
    for (const field of fields) {
      if (
        query[field] !== undefined &&
        typeof query[field] !== 'string'
      ) {
        return res.status(400).send(
          'Dữ liệu bộ lọc không hợp lệ.'
        );
      }
    }

    // Kiểm tra ID và số trang
    for (const key of [
      'danh_muc', 'thuong_hieu', 'trang'
    ]) {
      if (query[key] && !isValidId(query[key])) {
        return res.status(400).send(
          'Thông tin bộ lọc không hợp lệ.'
        );
      }
    }

    // Kiểm tra giá
    for (const key of ['gia_tu', 'gia_den']) {
      if (
        query[key] &&
        !/^\d{1,12}$/.test(query[key])
      ) {
        return res.status(400).send(
          'Giá sản phẩm không hợp lệ.'
        );
      }
    }

    const minPrice = query.gia_tu
      ? Number(query.gia_tu)
      : null;

    const maxPrice = query.gia_den
      ? Number(query.gia_den)
      : null;

    if (
      minPrice !== null &&
      maxPrice !== null &&
      minPrice > maxPrice
    ) {
      return res.status(400).send(
        'Giá thấp nhất không được lớn hơn giá cao nhất.'
      );
    }

    // Tạo đối tượng bộ lọc
    const filters = {
      keyword: (query.tu_khoa || '').trim().slice(0, 200),

      categoryId: query.danh_muc
        ? Number(query.danh_muc)
        : null,

      brandId: query.thuong_hieu
        ? Number(query.thuong_hieu)
        : null,

      size: (query.kich_thuoc || '').trim().slice(0, 30),

      color: (query.mau_sac || '').trim().slice(0, 60),

      minPrice,

      maxPrice,

      inStock: query.con_hang === '1',

      sort: [
        'newest',
        'price_asc',
        'price_desc',
        'name_asc'
      ].includes(query.sap_xep)
        ? query.sap_xep
        : 'newest',

      page: Number(query.trang || 1)
    };

    // Lấy dữ liệu từ MySQL
    const categories = await getActiveCategories();

    const options = await getProductFilterOptions();

    const result = await getActiveProducts(filters);

    // Giữ bộ lọc khi chuyển trang
    const pageUrl = (page) => {
      const params = new URLSearchParams();

      for (const key of fields) {
        if (key !== 'trang' && query[key]) {
          params.set(key, query[key]);
        }
      }

      params.set('trang', String(page));

      return '/san-pham?' + params.toString();
    };

    // Hiển thị danh sách sản phẩm
    return res.render('products/list', {
      title: 'Danh sách sản phẩm',
      products: result.products,
      total: result.total,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
      categories,
      brands: options.brands,
      sizes: options.sizes,
      colors: options.colors,
      filters,
      pageUrl
    });

  } catch (error) {

    console.error('Lỗi danh sách sản phẩm:', error);

    return res.status(500).send(
      'Không thể tải danh sách sản phẩm.'
    );
  }
}


// ==========================================
// 2. HIỂN THỊ CHI TIẾT SẢN PHẨM
// ==========================================

export async function showProductDetail(req, res) {

  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID sản phẩm không hợp lệ.'
      );
    }

    const productId = Number(req.params.id);

    const product = await findProductById(productId);

    if (!product) {
      return res.status(404).send(
        'Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.'
      );
    }

    const variants = await getProductVariants(productId);

    return res.render('products/detail', {
      title: product.name,
      product,
      variants
    });

  } catch (error) {

    console.error('Lỗi chi tiết sản phẩm:', error);

    return res.status(500).send(
      'Không thể tải chi tiết sản phẩm.'
    );
  }
}
