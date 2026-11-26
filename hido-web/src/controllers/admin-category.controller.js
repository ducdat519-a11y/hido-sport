
import {
  getAllCategories,
  findCategoryById,
  createCategory,
  updateCategory,
  updateCategoryStatus
} from '../models/category.model.js';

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

// Kiểm tra thông tin danh mục
function validateCategory(data) {

  if (!data.name) {
    return 'Vui lòng nhập tên danh mục.';
  }

  if (data.name.length > 100) {
    return 'Tên danh mục không được quá 100 ký tự.';
  }

  if (data.description.length > 2000) {
    return 'Mô tả không được quá 2000 ký tự.';
  }

  return '';
}

// Hiển thị biểu mẫu thêm hoặc sửa
function renderForm(
  res,
  mode,
  category,
  error = '',
  status = 200
) {

  return res.status(status).render(
    'admin/categories/form',
    {
      title: mode === 'create'
        ? 'Thêm danh mục'
        : 'Sửa danh mục',

      activePage: 'categories',
      mode,
      category,
      error
    }
  );
}

// ==========================================
// 1. HIỂN THỊ DANH SÁCH DANH MỤC
// ==========================================

export async function showCategoryList(req, res, next) {

  try {

    const categories = await getAllCategories();

    let message = '';

    if (req.query.success === 'created') {
      message = 'Thêm danh mục thành công.';
    }

    if (req.query.success === 'updated') {
      message = 'Cập nhật danh mục thành công.';
    }

    if (req.query.success === 'status') {
      message = 'Thay đổi trạng thái thành công.';
    }

    return res.render('admin/categories/list', {
      title: 'Quản lý danh mục',
      activePage: 'categories',
      categories,
      message
    });

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 2. HIỂN THỊ TRANG THÊM DANH MỤC
// ==========================================

export function showCreateCategory(req, res) {

  return renderForm(res, 'create', {
    name: '',
    description: ''
  });
}

// ==========================================
// 3. XỬ LÝ THÊM DANH MỤC
// ==========================================

export async function saveNewCategory(req, res, next) {

  const data = getFormData(req.body);

  const validationError = validateCategory(data);

  if (validationError) {

    return renderForm(
      res,
      'create',
      data,
      validationError,
      400
    );
  }

  try {

    await createCategory(
      data.name,
      data.description
    );

    return res.redirect(
      '/admin/danh-muc?success=created'
    );

  } catch (error) {

    if (error.code === 'ER_DUP_ENTRY') {

      return renderForm(
        res,
        'create',
        data,
        'Tên danh mục đã tồn tại.',
        409
      );
    }

    return next(error);
  }
}

// ==========================================
// 4. HIỂN THỊ TRANG CHỈNH SỬA
// ==========================================

export async function showEditCategory(req, res, next) {

  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID danh mục không hợp lệ.'
      );
    }

    const category = await findCategoryById(
      Number(req.params.id)
    );

    if (!category) {
      return res.status(404).send(
        'Danh mục không tồn tại.'
      );
    }

    return renderForm(
      res,
      'edit',
      category
    );

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 5. XỬ LÝ CHỈNH SỬA DANH MỤC
// ==========================================

export async function saveEditedCategory(req, res, next) {

  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID danh mục không hợp lệ.'
      );
    }

    const id = Number(req.params.id);

    const oldCategory = await findCategoryById(id);

    if (!oldCategory) {
      return res.status(404).send(
        'Danh mục không tồn tại.'
      );
    }

    const data = {
      ...oldCategory,
      ...getFormData(req.body)
    };

    const validationError = validateCategory(data);

    if (validationError) {

      return renderForm(
        res,
        'edit',
        data,
        validationError,
        400
      );
    }

    try {

      await updateCategory(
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
          'Tên danh mục đã tồn tại.',
          409
        );
      }

      throw error;
    }

    return res.redirect(
      '/admin/danh-muc?success=updated'
    );

  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 6. XỬ LÝ ẨN HOẶC HIỂN THỊ DANH MỤC
// ==========================================

export async function changeCategoryStatus(req, res, next) {

  try {

    if (!isValidId(req.params.id)) {
      return res.status(400).send(
        'ID danh mục không hợp lệ.'
      );
    }

    const status = req.body?.status;

    if (!['0', '1'].includes(status)) {
      return res.status(400).send(
        'Trạng thái không hợp lệ.'
      );
    }

    const id = Number(req.params.id);

    const category = await findCategoryById(id);

    if (!category) {
      return res.status(404).send(
        'Danh mục không tồn tại.'
      );
    }

    await updateCategoryStatus(
      id,
      Number(status)
    );

    return res.redirect(
      '/admin/danh-muc?success=status'
    );

  } catch (error) {
    return next(error);
  }
}
