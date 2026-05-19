const express = require('express');
const { body } = require('express-validator');
const productController = require('../controllers/product.controller');
const validate = require('../middlewares/validate.middleware');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', protect, productController.findAllProducts);
router.get('/:id', protect, productController.findProductById);

router.post('/', protect, authorize('ADMIN'), [
  body('name').notEmpty().withMessage('Name required'),
  body('brand').notEmpty().withMessage('Brand required'),
  // 🚀 FIXED: Removed the .isIn() check so dynamic categories work!
  body('category').notEmpty().withMessage('Category required'), 
  // Unit is still an Enum, so we keep it
  body('unit').isIn(['ml', 'gm', 'pcs', 'ltr', 'kg']).withMessage('Invalid unit'),
  body('purchasePrice').isNumeric().custom(v => v >= 0).withMessage('Invalid price')
], validate, productController.createProduct);
router.post('/', protect, authorize('ADMIN', 'OWNER', 'MANAGER', 'STAFF'), productController.createProduct);
router.patch('/:id', protect, authorize('ADMIN'), productController.updateProduct);
router.delete('/:id', protect, authorize('ADMIN'), productController.deactivateProduct);
// Add this to src/routes/product.routes.js
router.delete('/:id', protect, authorize('ADMIN', 'MANAGER'), productController.deleteProduct);
module.exports = router;