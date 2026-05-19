const Brand = require('../models/Brand');
const Category = require('../models/Category');

// ==========================================
// BRAND CRUD
// ==========================================
exports.getBrands = async (req, res) => {
  try {
    // 🚀 Fetch all brands
    const brands = await Brand.find({ isActive: true }).sort({ name: 1 }).lean();
    res.status(200).json({ success: true, data: brands });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createBrand = async (req, res) => {
  try {
    // 🚀 Check if it exists (case-insensitive)
    let existing = await Brand.findOne({ name: { $regex: new RegExp(`^${req.body.name}$`, 'i') } });
    
    if (existing) {
      return res.status(400).json({ success: false, message: 'This Brand already exists.' });
    }

    const brand = await Brand.create(req.body);
    res.status(201).json({ success: true, data: brand });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateBrand = async (req, res) => {
  try {
    const brand = await Brand.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!brand) return res.status(404).json({ success: false, message: 'Brand not found' });
    res.status(200).json({ success: true, data: brand });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteBrand = async (req, res) => {
  try {
    // 🚀 THE FIX: Hard Delete - Permanently erases from MongoDB!
    const brand = await Brand.findByIdAndDelete(req.params.id);
    
    if (!brand) return res.status(404).json({ success: false, message: 'Brand not found' });
    res.status(200).json({ success: true, message: 'Brand permanently deleted from database' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// CATEGORY CRUD
// ==========================================
exports.getCategories = async (req, res) => {
  try {
    // 🚀 Fetch all categories
    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCategory = async (req, res) => {
  try {
    // 🚀 Check if it exists (case-insensitive)
    let existing = await Category.findOne({ name: { $regex: new RegExp(`^${req.body.name}$`, 'i') } });
    
    if (existing) {
      return res.status(400).json({ success: false, message: 'This Category already exists.' });
    }

    const category = await Category.create(req.body);
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    res.status(200).json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    // 🚀 THE FIX: Hard Delete - Permanently erases from MongoDB!
    const category = await Category.findByIdAndDelete(req.params.id);
    
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    res.status(200).json({ success: true, message: 'Category permanently deleted from database' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};