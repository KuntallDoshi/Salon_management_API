const express = require('express');
const catalogController = require('../controllers/catalog.controller');
const { protect } = require('../middlewares/auth.middleware'); // 🚀 Removed authorize

const router = express.Router();

// 🚀 EVERYONE CAN NOW ACCESS THESE ROUTES
// --- BRANDS ---
router.get('/brands', protect, catalogController.getBrands);
router.post('/brands', protect, catalogController.createBrand);
router.patch('/brands/:id', protect, catalogController.updateBrand);
router.delete('/brands/:id', protect, catalogController.deleteBrand);

// --- CATEGORIES ---
router.get('/categories', protect, catalogController.getCategories);
router.post('/categories', protect, catalogController.createCategory);
router.patch('/categories/:id', protect, catalogController.updateCategory);
router.delete('/categories/:id', protect, catalogController.deleteCategory);

module.exports = router;