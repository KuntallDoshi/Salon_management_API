const Product = require('../models/Product');

exports.createProduct = async (req, res) => {
  try {
    // 🚀 ENHANCEMENT: Case-insensitive check so "L'Oreal" and "l'oreal" are treated as the same brand
    const existing = await Product.findOne({ 
      name: { $regex: new RegExp(`^${req.body.name}$`, 'i') }, 
      brand: { $regex: new RegExp(`^${req.body.brand}$`, 'i') } 
    }).lean();

    if (existing) {
      return res.status(400).json({ success: false, message: 'Product with this exact name and brand already exists.' });
    }

    const product = await Product.create(req.body);
    res.status(201).json({ success: true, message: 'Product created successfully', data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.findAllProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, unit } = req.query;
    const skip = (page - 1) * limit;

    const filter = { isActive: true };
    if (category) filter.category = category;
    if (unit) filter.unit = unit;
    if (search?.trim()) filter.$text = { $search: search.trim() }; // Uses the text index

    const data = await Product.find(filter).sort({ name: 1 }).skip(skip).limit(parseInt(limit)).lean();
    const total = await Product.countDocuments(filter);

    res.status(200).json({ success: true, data, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.findProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(200).json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    // Rule: unit is immutable after creation
    if (req.body.unit) {
      const existing = await Product.findById(req.params.id).lean();
      if (existing && existing.unit !== req.body.unit) {
        return res.status(400).json({ success: false, message: `Cannot change product unit from "${existing.unit}" to "${req.body.unit}". Unit is immutable.` });
      }
    }

    const { unit, ...safeUpdateData } = req.body; // Strip out unit just in case
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: safeUpdateData }, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    res.status(200).json({ success: true, message: 'Product updated successfully', data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deactivateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(200).json({ success: true, message: 'Product deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(200).json({ success: true, message: 'Product permanently deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};