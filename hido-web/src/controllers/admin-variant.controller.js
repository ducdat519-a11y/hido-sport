
import {
  getAllVariants,
  findAdminVariantById,
  createVariant,
  updateVariant,
  updateVariantStatus,
  isSkuExists,
  isVariantCombinationExists
} from '../models/admin-variant.model.js';

import {
  getAllProducts,
  findAdminProductById
} from '../models/admin-product.model.js';

// Kiểm tra ID
function isValidId(id) {
  return typeof id === 'string'
    && /^[1-9]\d*$/.test(id)
    && Number(id) <= 4294967295;
}

// Lấy dữ liệu từ biểu mẫu
function getFormData(body = {}) {

  const read = key =>
    typeof body[key] === 'string'
      ? body[key].trim()
      : '';

  return {
    product_id: read('product_id'),
    sku: read('sku').toUpperCase(),
    size: read('size').toUpperCase(),
    color: read('color'),
    variant_price: read('variant_price'),
    is_active: read('is_active')
  };
}

// Kiểm tra dữ liệu
async function validateVariant(data, excludeId = 0) {

  if (!isValidId(String(data.product_id))) {
    return 'Vui lòng chọn sản phẩm.';
  }

  const product = await findAdminProductById(
    Number(data.product_id)
  );

  if (!product) {
    return 'Sản phẩm không tồn tại.';
  }

  if (
    !data.sku ||
    data.sku.length > 80 ||
    !/^[A-Z0-9_-]+$/.test(data.sku)
  ) {
    return 'SKU phải từ 1 đến 80 ký tự, chỉ gồm chữ, số, gạch ngang hoặc gạch dưới.';
  }

  if (!data.size || data.size.length > 30) {
    return 'Kích thước không được để trống hoặc quá 30 ký tự.';
  }

  if (!data.color || data.color.length > 60) {
    return 'Màu sắc không được để trống hoặc quá 60 ký tự.';
  }

  if (
    data.variant_price !== '' &&
    !/^\d{1,12}$/.test(data.variant_price)
  ) {
    return 'Giá biến thể phải là số nguyên không âm, tối đa 12 chữ số.';
  }

  if (!['0', '1'].includes(data.is_active)) {
    return 'Trạng thái không hợp lệ.';
  }

  // Kiểm tra trùng SKU
  if (await isSkuExists(data.sku, excludeId)) {
    return 'Mã SKU đã tồn tại.';
  }

  // Kiểm tra trùng kích thước và màu sắc
  if (await isVariantCombinationExists(
    Number(data.product_id),
    data.size,
    data.color,
    excludeId
  )) {
    return 'Sản phẩm đã có biến thể cùng kích thước và màu sắc.';
  }

  return '';
}

// Hiển thị biểu mẫu
async function renderForm(
  res, mode, variant, error = '', status = 200
) {

  const products = await getAllProducts();

  return res.status(status).render(
    'admin/variants/form',
    {
      title: mode === 'create'
        ? 'Thêm biến thể'
        : 'Sửa biến thể',

      activePage: 'variants',
      mode,
      variant,
      products,
      error
    }
  );
}

// ==========================================
// 1. DANH SÁCH BIẾN THỂ
// ==========================================

export async function showVariantList(req, res, next) {

  try {

    const productId = req.query.san_pham;

    if (
      productId !== undefined &&
      productId !== '' &&
      !isValidId(productId)
    ) {
      return res.status(400).send(
        'ID sản phẩm không hợp lệ.'
      );
    }

    const selectedProductId = productId
      ? Number(productId)
      : null;

    const products = await getAllProducts();

    if (
      selectedProductId !== null &&
      !products.some(
        p => Number(p.id) === selectedProductId
      )
    ) {
      return res.status(404).send(
        'Sản phẩm không tồn tại.'
      );
    }

    const variants = await getAllVariants(
      selectedProductId
    );

    let message = '';

    if (req.query.success === 'created') {
      message = 'Thêm biến thể thành công.';
    }

    if (req.query.success === 'updated') {
      message = 'Cập nhật biến thể thành công.';
    }

    if (req.query.success === 'status') {
      message = 'Thay đổi trạng thái thành công.';
    }

    return res.render('admin/variants/list', {
      title: 'Quản lý biến thể',
      activePage: 'variants',
      products,
      variants,
      selectedProductId,
      message
    });

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 2. TRANG THÊM BIẾN THỂ
// ==========================================

export async function showCreateVariant(req, res, next) {

  try {

    const productId = req.query.san_pham;

    if (
      productId !== undefined &&
      productId !== '' &&
      !isValidId(productId)
    ) {
      return res.status(400).send(
        'ID sản phẩm không hợp lệ.'
      );
    }

    if (
      productId &&
      !await findAdminProductById(Number(productId))
    ) {
      return res.status(404).send(
        'Sản phẩm không tồn tại.'
      );
    }

    return await renderForm(res, 'create', {
      product_id: productId || '',
      sku: '',
      size: '',
      color: '',
      variant_price: '',
      is_active: '1'
    });

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 3. TRANG SỬA BIẾN THỂ
// ==========================================

export async function showEditVariant(req, res, next) {

  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID biến thể không hợp lệ.'
      );
    }

    const variant = await findAdminVariantById(
      Number(req.params.id)
    );

    if (!variant) {
      return res.status(404).send(
        'Biến thể không tồn tại.'
      );
    }

    return await renderForm(
      res, 'edit', variant
    );

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 4. HÀM LƯU DÙNG CHUNG
// ==========================================

async function saveVariant(req, res, next, mode) {

  try {

    let oldVariant = null;

    if (mode === 'edit') {

      if (!isValidId(req.params.id)) {
        return res.status(400).send(
          'ID biến thể không hợp lệ.'
        );
      }

      oldVariant = await findAdminVariantById(
        Number(req.params.id)
      );

      if (!oldVariant) {
        return res.status(404).send(
          'Biến thể không tồn tại.'
        );
      }
    }

    const data = {
      ...(oldVariant || {}),
      ...getFormData(req.body)
    };

    // Không cho chuyển biến thể sang sản phẩm khác
    if (oldVariant) {
      data.product_id = oldVariant.product_id;
    }

    const validationError = await validateVariant(
      data,
      oldVariant?.id || 0
    );

    if (validationError) {

      return await renderForm(
        res, mode, data, validationError, 400
      );
    }

    const payload = {
      ...data,
      product_id: Number(data.product_id),

      variant_price: data.variant_price === ''
        ? null
        : Number(data.variant_price),

      is_active: Number(data.is_active)
    };

    try {

      if (mode === 'create') {

        await createVariant(payload);

      } else {

        await updateVariant(
          oldVariant.id,
          payload
        );
      }

    } catch (error) {

      // DB tiếp tục bảo vệ khi có yêu cầu đồng thời
      if (error.code === 'ER_DUP_ENTRY') {

        return await renderForm(
          res,
          mode,
          data,
          'Trùng mã SKU hoặc tổ hợp kích thước và màu sắc.',
          409
        );
      }

      if (error.code === 'ER_NO_REFERENCED_ROW_2') {

        return await renderForm(
          res, mode, data,
          'Sản phẩm không còn tồn tại.', 409
        );
      }

      throw error;
    }

    return res.redirect(
      '/admin/bien-the?san_pham=' +
      payload.product_id +
      '&success=' +
      (mode === 'create' ? 'created' : 'updated')
    );

  } catch (error) {
    return next(error);
  }
}

// 5. Lưu biến thể mới
export function saveNewVariant(req, res, next) {
  return saveVariant(req, res, next, 'create');
}

// 6. Lưu biến thể chỉnh sửa
export function saveEditedVariant(req, res, next) {
  return saveVariant(req, res, next, 'edit');
}

// ==========================================
// 7. ẨN HOẶC HIỂN THỊ BIẾN THỂ
// ==========================================

export async function changeVariantStatus(req, res, next) {

  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID biến thể không hợp lệ.'
      );
    }

    const status = req.body?.status;

    if (!['0', '1'].includes(status)) {
      return res.status(400).send(
        'Trạng thái không hợp lệ.'
      );
    }

    const id = Number(req.params.id);

    const variant = await findAdminVariantById(id);

    if (!variant) {
      return res.status(404).send(
        'Biến thể không tồn tại.'
      );
    }

    await updateVariantStatus(
      id,
      Number(status)
    );

    return res.redirect(
      '/admin/bien-the?san_pham=' +
      variant.product_id +
      '&success=status'
    );

  } catch (error) {
    return next(error);
  }
}
