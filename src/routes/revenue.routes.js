const express = require('express');
const revenueController = require('../controllers/revenue.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// 🚀 Clean, RESTful route path
router.get('/branches/:branchId', protect, revenueController.getBranchRevenue);

module.exports = router;