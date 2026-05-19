const express = require('express');
const { body } = require('express-validator');
const serviceController = require('../controllers/service.controller');
const validate = require('../middlewares/validate.middleware');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Public / Staff routes
router.get('/', protect, serviceController.getServices);


// Admin Routes
router.post('/', protect, authorize('ADMIN', 'MANAGER'), [
  body('name').notEmpty().withMessage('Name is required'),
  // 🚀 FIXED: Removed the .isIn([...]) check so ANY dynamic category is accepted!
  body('category').notEmpty().withMessage('Category is required'), 
  body('genderCategory').isIn(['Male', 'Female', 'Unisex']),
  body('price').isNumeric().custom(v => v >= 0),
], validate, serviceController.createService);

router.patch('/:id', protect, authorize('ADMIN', 'MANAGER'), serviceController.updateService);
router.patch('/:id/toggle', protect, authorize('ADMIN', 'MANAGER'), serviceController.toggleServiceStatus);

module.exports = router;