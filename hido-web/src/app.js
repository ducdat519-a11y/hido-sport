
import 'dotenv/config';

import express from 'express';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Kết nối MySQL đã tạo ở Bài 1
import pool from './config/db.js';

// Router đã tạo ở Bước 4
import homeRoutes from './routes/home.routes.js';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import adminRoutes from './routes/admin.routes.js';
import {
  attachCsrfToken
} from './middlewares/csrf.middleware.js';

// 1. Tạo ứng dụng Express
const app = express();

// 2. Xác định đường dẫn thư mục hiện tại
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 3. Cấu hình giao diện EJS
app.set('view engine', 'ejs');

app.set(
  'views',
  path.join(__dirname, '../views')
);
app.disable('x-powered-by');
// 4. Cho phép Express đọc dữ liệu gửi lên

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Cấu hình Session để phát triển trên localhost
app.use(session({
  name: 'hido.sid',

  secret: process.env.SESSION_SECRET,

  resave: false,

  saveUninitialized: false,

  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 2 * 60 * 60 * 1000
  }
}));
// 3. Cấp CSRF token cho các giao diện cần thiết
app.use(attachCsrfToken);

// Truyền thông tin đăng nhập đến các View EJS
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user ?? null;
  next();
});


// 5. Cấu hình thư mục CSS, hình ảnh, JavaScript
app.use(
  express.static(
    path.join(__dirname, '../public')
  )
);

// 6. Kiểm tra kết nối MySQL
app.get('/db-test', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT DATABASE() AS database_name'
    );

    res.json({
      success: true,
      message: 'Kết nối MySQL thành công',
      database: rows[0].database_name
    });

  } catch (error) {
    console.error('Lỗi MySQL:', error.code);

    res.status(500).json({
      success: false,
      message: 'Không thể kết nối MySQL'
    });
  }
});

// 7. Đăng ký Router trang chủ và danh mục
app.use('/', homeRoutes);
app.use('/', authRoutes);
app.use('/', productRoutes);
app.use('/admin', adminRoutes);
// 8. Xử lý khi người dùng truy cập sai URL
app.use((req, res) => {
  res.status(404).send('Không tìm thấy trang.');
});

// 9. Khởi động máy chủ
const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(
    `HIDO Sport đang chạy: http://localhost:${PORT}`
  );
});
