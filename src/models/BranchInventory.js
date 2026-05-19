const mongoose = require('mongoose');

const branchInventorySchema = new mongoose.Schema({
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  currentStock: { type: Number, default: 0 },
  expiryDate: { type: Date, default: null },
  isAvailable: { type: Boolean, default: true },
}, { timestamps: true });

// Ensure a product is only listed once per branch
branchInventorySchema.index({ branchId: 1, productId: 1 }, { unique: true });

module.exports = mongoose.model('BranchInventory', branchInventorySchema);