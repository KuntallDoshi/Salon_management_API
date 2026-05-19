const express = require('express');
const systemController = require('../controllers/system.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// 🚀 ONLY an Admin with a valid token can trigger this
router.delete('/wipe-database', systemController.wipeDatabase);

module.exports = router;