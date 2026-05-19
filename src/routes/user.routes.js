const express = require('express');
const { body, param } = require('express-validator');
const userController = require('../controllers/user.controller');
const validate = require('../middlewares/validate.middleware');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// 🚀 NEW: Get My Profile (Needed for Flutter startup)
router.get('/me', protect, userController.getMe);
router.patch('/me', protect, userController.updateMe);

router.get('/', protect, authorize('ADMIN', 'MANAGER'), userController.getAllUsers);

router.get('/:id', protect, authorize('ADMIN', 'MANAGER'), [param('id').isMongoId().withMessage('Invalid User ID')], validate, userController.getUserById);

router.get('/branches/:branchId/staff', protect, userController.getStaffByBranch);

router.patch('/:id', protect, authorize('ADMIN', 'MANAGER'), [
    param('id').isMongoId().withMessage('Invalid User ID'),
    body('name').optional().isString().trim(),
    body('phone').optional().isString().trim(),
    body('address').optional().isString().trim(),
    body('role').optional().isIn(['ADMIN', 'MANAGER', 'STAFF']),
    body('isActive').optional().isBoolean(),
    body('accessibleRoutes').optional().isArray(),
  ], validate, userController.updateUser);

router.patch('/:id/toggle-status', protect, authorize('ADMIN', 'OWNER'), userController.toggleStaffStatus);
router.get('/dashboard/staff/stats', protect, userController.getStaffDashboardStats);
router.patch('/:id/transfer', protect, authorize('ADMIN', 'MANAGER', 'OWNER'), userController.updateStaff);
router.get('/dashboard/admin/stats', protect, authorize('ADMIN', 'MANAGER', 'OWNER'), userController.getAdminDashboardStats);

// 🚀 FIXED: Changed 'admin' to 'ADMIN' so you are authorized!
router.patch('/:id/financials', protect, authorize('ADMIN', 'OWNER'), userController.updateFinancials);
router.post('/:id/repay-loan', protect, authorize('ADMIN', 'OWNER'), userController.repayLoan);
// Delete/Undo a repayment
router.delete(
  '/:id/repay-loan/:repaymentId', 
  protect, 
  authorize('ADMIN', 'OWNER'), 
  userController.deleteRepayment
);
module.exports = router;