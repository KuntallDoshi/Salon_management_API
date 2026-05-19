const express = require('express');
const { body, param } = require('express-validator');
const branchController = require('../controllers/branch.controller');
const validate = require('../middlewares/validate.middleware');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Validation Rules based on your CreateBranchDto
const branchValidationRules = [
  body('name').notEmpty().withMessage('Branch name is required').trim(),
  body('address').optional().isString().trim(),
  body('city').optional().isString().trim(),
  body('latitude').optional().isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
  body('longitude').optional().isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
];

// Any logged-in user can view branches
router.get('/', protect, branchController.findAll);
router.get('/:id', protect, branchController.findById);

// Only ADMINs can modify branches
router.post(
  '/', 
  protect, 
  authorize('ADMIN'), // Matches RoleEnum.ADMIN
  branchValidationRules, 
  validate, 
  branchController.create
);

router.patch(
  '/:id', 
  protect, 
  authorize('ADMIN'), 
  [
    param('id').isMongoId().withMessage('Invalid branch ID'),
    ...branchValidationRules.map(rule => rule.optional()), // Makes all fields optional for updates
  ], 
  validate, 
  branchController.update
);

router.patch('/:id/deactivate', protect, authorize('ADMIN'), branchController.deactivate);
router.patch('/:id/activate', protect, authorize('ADMIN'), branchController.activate);
router.delete('/:id', protect, authorize('ADMIN'), branchController.remove);

module.exports = router;