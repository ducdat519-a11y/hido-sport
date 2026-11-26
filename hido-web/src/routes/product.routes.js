
import express from 'express';

import {
  showProducts,
  showProductDetail
} from '../controllers/product.controller.js';

const router = express.Router();

// Danh sách sản phẩm
router.get('/san-pham', showProducts);

// Chi tiết sản phẩm
router.get('/san-pham/:id', showProductDetail);

export default router;
