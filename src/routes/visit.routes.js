const express = require('express');
const { body } = require('express-validator');
const visitController = require('../controllers/visit.controller');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// Get the live queue for a branch
router.get('/branches/:branchId/queue', protect, visitController.getLiveQueue);

// Create a new walk-in
router.post('/walk-in', protect, [
  body('visitorName').notEmpty().withMessage('Visitor name required').trim(),
  body('phone').notEmpty().withMessage('Phone number required').trim(),
  body('gender').isIn(['Male', 'Female', 'Unisex']),
  // 🚀 FIXED: Requires an array of service IDs
  body('serviceIds').isArray({ min: 1 }).withMessage('At least one service is required'),
  body('assignedStaffId').isMongoId().withMessage('Valid Staff ID required'),
], validate, visitController.createWalkIn);
router.get('/staff/:staffId/performance', protect, visitController.getStaffPerformance);
// Complete a service and bill the client
router.patch('/:id/complete', protect, [
  body('discountPercent').optional().isNumeric().custom(v => v >= 0 && v <= 100),
  body('paymentMethod').optional().isString(), // 🚀 Added Validator
], validate, visitController.completeService);
router.get('/visitor/:phone', protect, visitController.getVisitorByPhone);
router.get('/visitors/search', protect, visitController.searchVisitors);
// Get the live queue for a branch (Now supports ?serviceId=...&staffId=... filters)
router.get('/branches/:branchId/queue', protect, visitController.getLiveQueue);
// Get all customers with analytics (Add this near your other routes)
router.get('/customers/all', protect, visitController.getAllCustomers);
// Edit an existing visit
router.patch('/:id/edit', protect, [
  body('visitorName').notEmpty().withMessage('Visitor name required').trim(),
  body('phone').notEmpty().withMessage('Phone number required').trim(),
  body('serviceIds').isArray({ min: 1 }).withMessage('At least one service is required'),
  body('assignedStaffId').isMongoId().withMessage('Valid Staff ID required'),
  body('paymentMethod').optional().isString(), 
  body('discountPercent').optional().isNumeric(), // 🚀 NEW
], validate, visitController.editVisit);

// 🚀 NEW: Delete/Cancel a visit (Soft Delete Audit)
router.delete('/:id', protect, visitController.deleteVisit);
module.exports = router;