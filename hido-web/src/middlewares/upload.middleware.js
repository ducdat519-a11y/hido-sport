
import multer from 'multer';
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);

const uploadDir = path.resolve(
  __dirname,
  '../../public/images/products'
);

// Tiếp nhận ảnh vào bộ nhớ
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 10,
    fieldSize: 65536,
    parts: 11
  },

  fileFilter(req, file, callback) {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error('Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.')
      );
    }

    callback(null, true);
  }
});

// Đọc ảnh từ biểu mẫu
export function uploadProductImage(req, res, next) {
  upload.single('image')(req, res, (error) => {
    if (error) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Dung lượng ảnh không được vượt quá 5 MB.'
        : 'Tải ảnh không hợp lệ: ' + error.message;

      return res.status(400).send(message);
    }

    return next();
  });
}

// Kiểm tra và lưu ảnh thật vào thư mục public
export async function saveProductImage(file) {
  if (!file) return null;

  const image = sharp(file.buffer, {
    limitInputPixels: 20000000
  });

  let buffer;

  try {
    const metadata = await image.metadata();

    if (!['jpeg', 'png', 'webp'].includes(metadata.format)) {
      throw new Error('Định dạng ảnh không hợp lệ.');
    }

    buffer = await image
      .rotate()
      .resize({
        width: 1000,
        height: 1000,
        fit: 'inside',
        withoutEnlargement: true
      })
      .webp({ quality: 85 })
      .toBuffer();

  } catch {
    const error = new Error(
      'File không phải hình ảnh hợp lệ hoặc ảnh quá lớn.'
    );

    error.code = 'INVALID_IMAGE';
    throw error;
  }

  await mkdir(uploadDir, { recursive: true });

  // Tạo tên ngẫu nhiên để tránh trùng ảnh
  const fileName = randomUUID() + '.webp';

  await writeFile(
    path.join(uploadDir, fileName),
    buffer,
    { flag: 'wx' }
  );

  return '/images/products/' + fileName;
}

// Dọn ảnh mới nếu lưu sản phẩm thất bại
export async function discardProductImage(imagePath) {
  if (
    !imagePath ||
    !/^\/images\/products\/[a-f0-9-]{36}\.webp$/.test(imagePath)
  ) {
    return;
  }

  try {
    await unlink(
      path.join(uploadDir, path.basename(imagePath))
    );
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Lỗi dọn ảnh:', error);
    }
  }
}
