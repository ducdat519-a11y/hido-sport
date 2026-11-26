
import {
  getAllBrands,
  findBrandById,
  createBrand,
  updateBrand,
  updateBrandStatus,
  deleteBrand
} from '../models/brand.model.js';

// Kiểm tra ID hợp lệ
function isValidId(id) {
  return typeof id === 'string'
    && /^[1-9]\d*$/.test(id)
    && Number(id) <= 4294967295;
}

// Lấy dữ liệu từ biểu mẫu
function getFormData(body = {}) {
  return {
    name: typeof body.name === 'string'
      ? body.name.trim()
      : '',

    description: typeof body.description === 'string'
      ? body.description.trim()
      : ''
  };
}

// Kiểm tra dữ liệu
function validateBrand(data) {
  if (!data.name) {
    return 'Vui lòng nhập tên thương hiệu.';
  }

  if (data.name.length > 100) {
    return 'Tên thương hiệu không được quá 100 ký tự.';
  }

  if (data.description.length > 2000) {
    return 'Mô tả không được quá 2000 ký tự.';
  }

  return '';
}

// Hiển thị biểu mẫu thêm hoặc sửa
function renderForm(
  res, mode, brand, error = '', status = 200
) {
  return res.status(status).render('admin/brands/form', {
    title: mode === 'create'
      ? 'Thêm thương hiệu'
      : 'Sửa thương hiệu',

    activePage: 'brands',
    mode,
    brand,
    error
  });
}

// ==========================================
// 1. HIỂN THỊ DANH SÁCH THƯƠNG HIỆU
// ==========================================


export async function showBrandList(req, res, next) {

  try {

    const brands = await getAllBrands();

    let message = '';
    let errorMessage = '';

    if (req.query.success === 'created') {
      message = 'Thêm thương hiệu thành công.';
    }

    if (req.query.success === 'updated') {
      message = 'Cập nhật thương hiệu thành công.';
    }

    if (req.query.success === 'status') {
      message = 'Thay đổi trạng thái thành công.';
    }

    if (req.query.success === 'deleted') {
      message = 'Xóa thương hiệu thành công.';
    }

    if (req.query.error === 'has_products') {
      errorMessage =
        'Không thể xóa thương hiệu đang có sản phẩm liên kết. Vui lòng sử dụng chức năng ẩn.';
    }

    return res.render('admin/brands/list', {
      title: 'Quản lý thương hiệu',
      activePage: 'brands',
      brands,
      message,
      errorMessage
    });

  } catch (error) {

    return next(error);

  }
}


// ==========================================
// 2. HIỂN THỊ TRANG THÊM THƯƠNG HIỆU
// ==========================================

export function showCreateBrand(req, res) {
  return renderForm(res, 'create', {
    name: '',
    description: ''
  });
}

// ==========================================
// 3. XỬ LÝ THÊM THƯƠNG HIỆU
// ==========================================

export async function saveNewBrand(req, res, next) {
  const data = getFormData(req.body);

  const validationError = validateBrand(data);

  if (validationError) {
    return renderForm(
      res, 'create', data, validationError, 400
    );
  }

  try {
    await createBrand(
      data.name,
      data.description
    );

    return res.redirect(
      '/admin/thuong-hieu?success=created'
    );

  } catch (error) {

    if (error.code === 'ER_DUP_ENTRY') {
      return renderForm(
        res,
        'create',
        data,
        'Tên thương hiệu đã tồn tại.',
        409
      );
    }

    return next(error);
  }
}

// ==========================================
// 4. HIỂN THỊ TRANG CHỈNH SỬA
// ==========================================

export async function showEditBrand(req, res, next) {
  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID thương hiệu không hợp lệ.'
      );
    }

    const brand = await findBrandById(
      Number(req.params.id)
    );

    if (!brand) {
      return res.status(404).send(
        'Thương hiệu không tồn tại.'
      );
    }

    return renderForm(res, 'edit', brand);

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 5. XỬ LÝ CHỈNH SỬA THƯƠNG HIỆU
// ==========================================

export async function saveEditedBrand(req, res, next) {
  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID thương hiệu không hợp lệ.'
      );
    }

    const id = Number(req.params.id);

    const oldBrand = await findBrandById(id);

    if (!oldBrand) {
      return res.status(404).send(
        'Thương hiệu không tồn tại.'
      );
    }

    const data = {
      ...oldBrand,
      ...getFormData(req.body)
    };

    const validationError = validateBrand(data);

    if (validationError) {
      return renderForm(
        res, 'edit', data, validationError, 400
      );
    }

    try {

      await updateBrand(
        id,
        data.name,
        data.description
      );

    } catch (error) {

      if (error.code === 'ER_DUP_ENTRY') {
        return renderForm(
          res,
          'edit',
          data,
          'Tên thương hiệu đã tồn tại.',
          409
        );
      }

      throw error;
    }

    return res.redirect(
      '/admin/thuong-hieu?success=updated'
    );

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 6. ẨN HOẶC HIỂN THỊ THƯƠNG HIỆU
// ==========================================

export async function changeBrandStatus(req, res, next) {
  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID thương hiệu không hợp lệ.'
      );
    }

    const status = req.body?.status;

    if (!['0', '1'].includes(status)) {
      return res.status(400).send(
        'Trạng thái không hợp lệ.'
      );
    }

    const id = Number(req.params.id);

    const brand = await findBrandById(id);

    if (!brand) {
      return res.status(404).send(
        'Thương hiệu không tồn tại.'
      );
    }

    await updateBrandStatus(
      id,
      Number(status)
    );

    return res.redirect(
      '/admin/thuong-hieu?success=status'
    );

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 7. XỬ LÝ XÓA THƯƠNG HIỆU
// ==========================================

export async function removeBrand(req, res, next) {

  try {

    // Kiểm tra ID
    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID thương hiệu không hợp lệ.'
      );
    }

    const id = Number(req.params.id);

    // Kiểm tra thương hiệu tồn tại
    const brand = await findBrandById(id);

    if (!brand) {
      return res.status(404).send(
        'Thương hiệu không tồn tại.'
      );
    }

    // Thực hiện xóa
    const affectedRows = await deleteBrand(id);

    // Kiểm tra kết quả
    if (affectedRows === 0) {

      return res.redirect(
        '/admin/thuong-hieu?error=has_products'
      );

    }

    return res.redirect(
      '/admin/thuong-hieu?success=deleted'
    );

  } catch (error) {

    // Bảo vệ dữ liệu có khóa ngoại
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {

      return res.redirect(
        '/admin/thuong-hieu?error=has_products'
      );

    }

    return next(error);

  }
}
