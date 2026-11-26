
import {
  getAllProducts,
  findAdminProductById,
  createProduct,
  updateProduct,
  updateProductStatus
} from '../models/admin-product.model.js';

import {
  getAllCategories
} from '../models/category.model.js';

import {
  getAllBrands
} from '../models/brand.model.js';

import {
  saveProductImage,
  discardProductImage
} from '../middlewares/upload.middleware.js';

// Kiểm tra ID
function isValidId(id) {
  return typeof id === 'string'
    && /^[1-9]\d*$/.test(id)
    && Number(id) <= 4294967295;
}

// Lấy dữ liệu từ form
function getFormData(body = {}) {
  const read = (key) =>
    typeof body[key] === 'string'
      ? body[key].trim()
      : '';

  return {
    product_code: read('product_code').toUpperCase(),
    name: read('name'),
    description: read('description'),
    base_price: read('base_price'),
    category_id: read('category_id'),
    brand_id: read('brand_id')
  };
}

// Lấy danh mục và thương hiệu
async function getOptions() {
  const [categories, brands] = await Promise.all([
    getAllCategories(),
    getAllBrands()
  ]);

  return { categories, brands };
}

// Kiểm tra dữ liệu
function validateProduct(data, options, oldProduct = null) {

  if (!data.product_code || data.product_code.length > 50) {
    return 'Mã sản phẩm phải từ 1 đến 50 ký tự.';
  }

  if (!/^[A-Z0-9_-]+$/.test(data.product_code)) {
    return 'Mã sản phẩm chỉ được chứa chữ, số, dấu gạch ngang hoặc gạch dưới.';
  }

  if (!data.name || data.name.length > 200) {
    return 'Tên sản phẩm phải từ 1 đến 200 ký tự.';
  }

  if (!/^\d{1,12}$/.test(data.base_price)) {
    return 'Giá cơ bản phải là số nguyên không âm, tối đa 12 chữ số.';
  }

  if (data.description.length > 5000) {
    return 'Mô tả không được quá 5000 ký tự.';
  }

  if (
    !isValidId(data.category_id) ||
    !isValidId(data.brand_id)
  ) {
    return 'Vui lòng chọn danh mục và thương hiệu.';
  }

  const category = options.categories.find(
    c => Number(c.id) === Number(data.category_id)
  );

  const brand = options.brands.find(
    b => Number(b.id) === Number(data.brand_id)
  );

  if (!category || !brand) {
    return 'Danh mục hoặc thương hiệu không tồn tại.';
  }

  // Không cho gán mới sản phẩm vào danh mục đã ẩn
  if (
    Number(category.is_active) !== 1 &&
    Number(oldProduct?.category_id) !== Number(category.id)
  ) {
    return 'Danh mục đã ngừng hiển thị.';
  }

  // Không cho gán mới vào thương hiệu đã ẩn
  if (
    Number(brand.is_active) !== 1 &&
    Number(oldProduct?.brand_id) !== Number(brand.id)
  ) {
    return 'Thương hiệu đã ngừng hiển thị.';
  }

  return '';
}

// Hiển thị form thêm hoặc sửa
function renderForm(
  res, mode, product, options,
  error = '', status = 200
) {
  return res.status(status).render(
    'admin/products/form',
    {
      title: mode === 'create'
        ? 'Thêm sản phẩm'
        : 'Sửa sản phẩm',

      activePage: 'products',
      mode,
      product,
      categories: options.categories,
      brands: options.brands,
      error
    }
  );
}

// ==========================================
// 1. HIỂN THỊ DANH SÁCH SẢN PHẨM
// ==========================================

export async function showAdminProductList(req, res, next) {
  try {
    const keyword = typeof req.query.tu_khoa === 'string'
      ? req.query.tu_khoa.trim().slice(0, 200)
      : '';

    const products = await getAllProducts(keyword);

    let message = '';

    if (req.query.success === 'created') {
      message = 'Thêm sản phẩm thành công.';
    }

    if (req.query.success === 'updated') {
      message = 'Cập nhật sản phẩm thành công.';
    }

    if (req.query.success === 'status') {
      message = 'Thay đổi trạng thái thành công.';
    }

    return res.render('admin/products/list', {
      title: 'Quản lý sản phẩm',
      activePage: 'products',
      products,
      keyword,
      message
    });

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 2. HIỂN THỊ TRANG THÊM SẢN PHẨM
// ==========================================

export async function showCreateProduct(req, res, next) {
  try {
    const options = await getOptions();

    return renderForm(res, 'create', {
      product_code: '',
      name: '',
      description: '',
      base_price: '',
      category_id: '',
      brand_id: '',
      main_image: null
    }, options);

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 3. HIỂN THỊ TRANG SỬA SẢN PHẨM
// ==========================================

export async function showEditProduct(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).send('ID không hợp lệ.');
    }

    const product = await findAdminProductById(
      Number(req.params.id)
    );

    if (!product) {
      return res.status(404).send(
        'Sản phẩm không tồn tại.'
      );
    }

    const options = await getOptions();

    return renderForm(
      res, 'edit', product, options
    );

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 4. XỬ LÝ LƯU SẢN PHẨM
// ==========================================

async function saveProduct(req, res, next, mode) {

  let newImage = null;

  try {
    let oldProduct = null;

    if (mode === 'edit') {

      if (!isValidId(req.params.id)) {
        return res.status(400).send('ID không hợp lệ.');
      }

      oldProduct = await findAdminProductById(
        Number(req.params.id)
      );

      if (!oldProduct) {
        return res.status(404).send(
          'Sản phẩm không tồn tại.'
        );
      }
    }

    const options = await getOptions();

    const data = {
      ...(oldProduct || {}),
      ...getFormData(req.body)
    };

    const validationError = validateProduct(
      data, options, oldProduct
    );

    if (validationError) {
      return renderForm(
        res, mode, data, options,
        validationError, 400
      );
    }

    // Chỉ lưu ảnh sau khi dữ liệu hợp lệ
    try {
      newImage = await saveProductImage(req.file);

      const payload = {
        ...data,
        category_id: Number(data.category_id),
        brand_id: Number(data.brand_id),
        main_image: newImage
      };

      if (mode === 'create') {
        await createProduct(payload);
      } else {
        await updateProduct(
          Number(req.params.id),
          payload
        );
      }

    } catch (error) {

      // Xóa ảnh mới nếu lưu thất bại
      await discardProductImage(newImage);

      if (error.code === 'ER_DUP_ENTRY') {
        return renderForm(
          res, mode, data, options,
          'Mã sản phẩm đã tồn tại.', 409
        );
      }

      if (error.code === 'INVALID_IMAGE') {
        return renderForm(
          res, mode, data, options,
          error.message, 400
        );
      }

      if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return renderForm(
          res, mode, data, await getOptions(),
          'Danh mục hoặc thương hiệu không còn tồn tại.',
          409
        );
      }

      throw error;
    }

    return res.redirect(
      '/admin/san-pham?success=' +
      (mode === 'create' ? 'created' : 'updated')
    );

  } catch (error) {
    return next(error);
  }
}

// Thêm sản phẩm
export function saveNewProduct(req, res, next) {
  return saveProduct(req, res, next, 'create');
}

// Sửa sản phẩm
export function saveEditedProduct(req, res, next) {
  return saveProduct(req, res, next, 'edit');
}

// ==========================================
// 5. ẨN HOẶC HIỂN THỊ SẢN PHẨM
// ==========================================

export async function changeProductStatus(req, res, next) {
  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send('ID không hợp lệ.');
    }

    const status = req.body?.status;

    if (!['0', '1'].includes(status)) {
      return res.status(400).send(
        'Trạng thái không hợp lệ.'
      );
    }

    const id = Number(req.params.id);

    const product = await findAdminProductById(id);

    if (!product) {
      return res.status(404).send(
        'Sản phẩm không tồn tại.'
      );
    }

    await updateProductStatus(id, Number(status));

    return res.redirect(
      '/admin/san-pham?success=status'
    );

  } catch (error) {
    return next(error);
  }
}
