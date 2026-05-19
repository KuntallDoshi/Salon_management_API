const express = require('express');
const { body, param, query } = require('express-validator');
const attendanceController = require('../controllers/attendance.controller');
const validate = require('../middlewares/validate.middleware');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// ─── STAFF ROUTES ───────────────────────────
router.get('/today-status', protect, attendanceController.getTodayStatus);
router.get('/my-history', protect, attendanceController.myHistory);

router.post(
  '/clock-in',
  protect,
  [
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  ],
  validate,
  attendanceController.clockIn
);

router.post(
  '/clock-out',
  protect,
  [
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  ],
  validate,
  attendanceController.clockOut
);

// ─── ADMIN ROUTES ───────────────────────────
router.get('/admin', protect, authorize('admin', 'owner'), attendanceController.findAllAdmin);
// Get specific staff member's logs (For the profile dialog)
router.get(
  '/staff/:staffId/logs', 
  protect, 
  [param('staffId').isMongoId().withMessage('Valid Staff ID required')],
  validate,
  attendanceController.getStaffLogs
);
router.patch(
  '/admin/:id',
  protect,
  authorize('admin', 'owner'),
  [
    param('id').isMongoId().withMessage('Valid Record ID required'),
    body('status').isIn(['present', 'absent', 'half_day']).withMessage('Invalid status'),
    body('clockInTime').optional().matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Must be HH:MM'),
    body('clockOutTime').optional().matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Must be HH:MM'),
  ],
  validate,
  attendanceController.adminUpdate
);

module.exports = router;