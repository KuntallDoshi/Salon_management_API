const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');

// 🚀 FIXED: Added "authorize" to the import list here!
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// The exact regex from your NestJS DTOs
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])(?!.*\s)[A-Za-z\d@$!%*?&]{8,}$/;
const passwordErrorMessage = 'Password must be at least 8 characters long, include uppercase, lowercase, number, special character, and must not contain spaces';

router.post(
  '/register',
  protect, 
  authorize('ADMIN', 'MANAGER'), // Now Node knows what this is!
  [
    body('name').notEmpty().withMessage('Name is required').trim(),
    body('branchId').isMongoId().withMessage('Branch ID must be a valid MongoDB ObjectId'),
    body('email').isEmail().withMessage('Invalid email format').normalizeEmail(),
    body('phone').notEmpty().withMessage('Phone number is required').trim(),
    body('address').notEmpty().withMessage('Address is required').trim(),
    body('password').matches(passwordRegex).withMessage(passwordErrorMessage),
    body('role').isIn(['ADMIN', 'MANAGER', 'STAFF']).withMessage('Role must be one of: ADMIN, MANAGER, STAFF'),
  ],
  validate,
  authController.register
);
router.post('/login', [
  body('email').isEmail().withMessage('Please provide a valid email address.').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.')
], validate, authController.login);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required')],
  validate,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Token is required'),
    body('newPassword').matches(passwordRegex).withMessage(passwordErrorMessage),
  ],
  validate,
  authController.resetPassword
);

router.post(
  '/update-password',
  protect, 
  [
    body('oldPassword').notEmpty().withMessage('Old password is required'),
    body('newPassword').matches(passwordRegex).withMessage(passwordErrorMessage),
  ],
  validate,
  authController.updatePassword
);

module.exports = router;