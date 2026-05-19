const mongoose = require('mongoose');
const Product = require('../models/Product');
const BranchInventory = require('../models/BranchInventory');
const StockTransaction = require('../models/StockTransaction');

// ─── STOCK MOVEMENTS (TRANSACTIONS) ───────────────────────────────────────

exports.stockIn = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { productId, quantity, purchasePrice, expiryDate, note } = req.body;
    const branchId = req.params.branchId;
    const performedBy = req.user._id;

    const product = await Product.findById(productId).lean();
    if (!product) throw new Error('Product not found');

    const inventory = await BranchInventory.findOneAndUpdate(
      { branchId, productId },
      { 
        $inc: { currentStock: quantity },
        $set: { isAvailable: true, ...(expiryDate && { expiryDate: new Date(expiryDate) }) },
        $setOnInsert: { branchId, productId }
      },
      { upsert: true, new: true, session }
    );

    await StockTransaction.create([{
      branchId, productId, performedBy,
      type: 'stock_in', quantity, stockAfter: inventory.currentStock,
      purchasePrice: purchasePrice ?? product.purchasePrice,
      expiryDate: expiryDate ? new Date(expiryDate) : null, note
    }], { session });

    await session.commitTransaction();
    res.status(200).json({ success: true, message: 'Stock received successfully', data: inventory });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};
// ─── GET CURRENT STOCK FOR A BRANCH ───────────────────────────────────────
// ─── GET CURRENT STOCK FOR A BRANCH (WITH FILTERS) ───
exports.getBranchStock = async (req, res) => {
  try {
    const branchId = req.params.branchId;
    const { category, brand, minPrice, maxPrice } = req.query; // 🚀 Accept filters

    // 1. Build the dynamic Product filter
    let productMatch = {};
    if (category) productMatch.category = category;
    if (brand) productMatch.brand = brand;
    if (minPrice || maxPrice) {
      productMatch.purchasePrice = {};
      if (minPrice) productMatch.purchasePrice.$gte = Number(minPrice);
      if (maxPrice) productMatch.purchasePrice.$lte = Number(maxPrice);
    }

    // 2. Fetch inventory and populate ONLY products that match the filter
    const stock = await BranchInventory.find({ branchId })
      .populate({
        path: 'productId',
        select: 'name brand category purchasePrice lowStockThreshold unit',
        match: Object.keys(productMatch).length > 0 ? productMatch : undefined
      })
      .lean();

    // 3. Filter out nulls (items whose products didn't match the filter)
    const filteredStock = stock.filter(item => item.productId != null);

    res.status(200).json({ success: true, data: filteredStock });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
exports.manualUse = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { productId, quantity, note } = req.body;
    const branchId = req.params.branchId;

    const inventory = await BranchInventory.findOne({ branchId, productId }).session(session);
    if (!inventory) throw new Error('Product not found in this branch inventory');
    if (inventory.currentStock < quantity) throw new Error(`Insufficient stock. Available: ${inventory.currentStock}`);
    if (inventory.expiryDate && inventory.expiryDate < new Date()) throw new Error('Product batch has expired.');

    inventory.currentStock -= quantity;
    await inventory.save({ session });

    await StockTransaction.create([{
      branchId, productId, performedBy: req.user._id,
      type: 'manual_use', quantity: -quantity, stockAfter: inventory.currentStock, note
    }], { session });

    await session.commitTransaction();
    res.status(200).json({ success: true, message: 'Product usage recorded successfully', data: inventory });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};


exports.transferStock = async (req, res) => {
  try {
    const { branchId } = req.params; 
    const { productId, toBranchId, quantity } = req.body; 
    
    // 🚀 Grab the User ID from the JWT token (Auth Middleware)
    const performedBy = req.user._id; 

    // 1. Basic Validation
    if (!productId || !toBranchId || !quantity) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }
    if (branchId === toBranchId) {
      return res.status(400).json({ success: false, message: 'Cannot transfer stock to the same branch.' });
    }

    // 2. Check if the Source Branch has enough stock
    const sourceInventory = await BranchInventory.findOne({ branchId, productId });
    if (!sourceInventory || sourceInventory.currentStock < quantity) {
      return res.status(400).json({ success: false, message: 'Not enough stock in the source branch to transfer.' });
    }

    // 3. Deduct from Source Branch (🚀 CAPTURE THE RESULT to get stockAfter)
    const updatedSourceInventory = await BranchInventory.findOneAndUpdate(
      { branchId, productId },
      { $inc: { currentStock: -quantity } },
      { returnDocument: 'after' } 
    );

    // 4. Add to Target Branch (🚀 CAPTURE THE RESULT to get stockAfter)
    const updatedTargetInventory = await BranchInventory.findOneAndUpdate(
      { branchId: toBranchId, productId },
      { $inc: { currentStock: quantity } },
      { upsert: true, returnDocument: 'after' } 
    );

    // 5. Log the Transactions WITH the missing required fields!
    
    // Log Transfer Out (For the Source Branch)
    await StockTransaction.create({
      branchId: branchId,
      productId: productId,
      type: 'transfer_out',
      quantity: -quantity,
      stockAfter: updatedSourceInventory.currentStock, // 🚀 FIXED!
      performedBy: performedBy, // 🚀 FIXED!
      note: `Transferred to branch ${toBranchId}`
    });

    // Log Transfer In (For the Target Branch)
    await StockTransaction.create({
      branchId: toBranchId,
      productId: productId,
      type: 'transfer_in',
      quantity: quantity,
      stockAfter: updatedTargetInventory.currentStock, // 🚀 FIXED!
      performedBy: performedBy, // 🚀 FIXED!
      note: `Received from branch ${branchId}`
    });

    res.status(200).json({ success: true, message: 'Stock transferred successfully!' });

  } catch (error) {
    console.error("Transfer Error:", error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};
// ─── ALERTS & VIEWS ───────────────────────────────────────────────────────

exports.getLowStockAlerts = async (req, res) => {
  try {
    const alerts = await BranchInventory.aggregate([
      { $match: { branchId: new mongoose.Types.ObjectId(req.params.branchId) } },
      { $lookup: { from: 'products', localField: 'productId', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $match: { 'product.isActive': true } },
      { $match: { $expr: { $lte: ['$currentStock', '$product.lowStockThreshold'] } } },
      { $sort: { currentStock: 1 } }
    ]);
    res.status(200).json({ success: true, data: alerts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTransactionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, productId, type, dateFrom, dateTo } = req.query;
    const filter = { branchId: req.params.branchId };
    
    if (productId) filter.productId = productId;
    if (type) filter.type = type;
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo + 'T23:59:59.999Z');
    }

    const data = await StockTransaction.find(filter)
      .populate('productId', 'name brand unit')
      .populate('performedBy', 'name email')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(parseInt(limit)).lean();
      
    const total = await StockTransaction.countDocuments(filter);
    res.status(200).json({ success: true, data, total, page, limit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
exports.getProductDistribution = async (req, res) => {
  try {
    const { productId } = req.params;

    // Find all inventory records for this specific product
    const distribution = await BranchInventory.find({ productId: productId }) // or 'product: productId' depending on your schema
      .populate('branchId', 'name city') // Get the branch name
      .lean();

    // Map it so the frontend gets a clean array
    const formattedData = distribution.map(item => ({
      branchName: item.branchId?.name || 'Unknown Branch',
      currentStock: item.currentStock || 0,
    }));

    res.status(200).json({ success: true, data: formattedData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};