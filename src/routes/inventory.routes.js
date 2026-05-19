const express = require('express');
const { body } = require('express-validator'); 

const inventoryController = require('../controllers/inventory.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

const router = express.Router();
// ─── 1. GET ROUTES (To load the UI Tables) ─────────────────────────

// Get all stock currently sitting on the branch's shelf
router.get('/branches/:branchId/stock', protect, inventoryController.getBranchStock);

// Get the history of all transfers, stock-ins, and usage
router.get('/branches/:branchId/transactions', protect, inventoryController.getTransactionHistory);

// Get low stock alerts for the dashboard
router.get('/branches/:branchId/alerts/low-stock', protect, inventoryController.getLowStockAlerts);


// ─── 2. POST ROUTES (To move and use stock) ────────────────────────

// Add brand new stock from the Global Catalog to a Branch
router.post('/branches/:branchId/stock-in', protect, authorize('ADMIN', 'MANAGER'), inventoryController.stockIn);


router.post(
  '/branches/:branchId/transfer', 
  protect, 
  [
    body('productId').isMongoId().withMessage('Valid Product ID is required'),
    body('toBranchId').isMongoId().withMessage('Valid Destination Branch ID is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
  ], 
  validate, 
  inventoryController.transferStock
);
// Deduct stock for salon usage or a direct sale
router.post('/branches/:branchId/manual-use', protect, inventoryController.manualUse);

router.get('/products/:productId/stock', protect, inventoryController.getProductDistribution);

module.exports = router;